/** Pushes "Legacy: Drupal" redirects from seed/seed.json to a live EmDash instance via the API. */

import { readFileSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const SITE_URL = 'https://www.bastyaalapitvany.hu';
const GROUP = 'Legacy: Drupal';

type SeedRedirect = {
	source: string;
	destination: string;
	type?: number;
	enabled?: boolean;
	groupName?: string | null;
};

type StoredCredential = {
	accessToken: string;
	customHeaders?: Record<string, string>;
};

function loadAccessToken(origin: string): string {
	const authPath = join(homedir(), '.config', 'emdash', 'auth.json');
	if (!existsSync(authPath)) {
		throw new Error(`Not logged in. Run: npx emdash login --url ${SITE_URL}`);
	}
	const store = JSON.parse(readFileSync(authPath, 'utf8')) as Record<string, StoredCredential>;
	const cred = store[origin];
	if (!cred?.accessToken) {
		throw new Error(`No credentials for ${origin}. Run: npx emdash login --url ${SITE_URL}`);
	}
	return cred.accessToken;
}

function loadLegacyRedirects(): SeedRedirect[] {
	const seedPath = join(process.cwd(), 'seed', 'seed.json');
	const seed = JSON.parse(readFileSync(seedPath, 'utf8')) as { redirects?: SeedRedirect[] };
	return (seed.redirects ?? []).filter((r) => r.groupName === GROUP);
}

async function main() {
	const redirects = loadLegacyRedirects();
	const token = loadAccessToken(new URL(SITE_URL).origin);

	let created = 0;
	let skipped = 0;
	let failed = 0;

	for (const rule of redirects) {
		const res = await fetch(`${SITE_URL}/_emdash/api/redirects`, {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${token}`,
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({
				source: rule.source,
				destination: rule.destination,
				type: rule.type ?? 301,
				enabled: rule.enabled ?? true,
				groupName: rule.groupName,
			}),
		});

		if (res.status === 201) {
			created++;
			console.log(`+ ${rule.source}`);
			continue;
		}

		const body = (await res.json().catch(() => null)) as {
			error?: { code?: string; message?: string };
		} | null;

		if (res.status === 409 || body?.error?.code === 'CONFLICT') {
			skipped++;
			console.log(`= ${rule.source} (already exists)`);
			continue;
		}

		failed++;
		console.error(`! ${rule.source}: ${body?.error?.message ?? res.statusText}`);
	}

	console.log(`Done: ${created} created, ${skipped} skipped, ${failed} failed`);
	process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});