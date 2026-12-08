/** Add the Fotógaléria json field and retire the photo_gallery block type on production. */

import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const URL_BASE = process.env.EMDASH_URL || 'https://www.bastyaalapitvany.hu';

function getToken() {
	if (process.env.EMDASH_TOKEN) return process.env.EMDASH_TOKEN;
	const auth = JSON.parse(readFileSync(join(homedir(), '.config/emdash/auth.json'), 'utf8'));
	const entry = auth[URL_BASE];
	if (!entry?.accessToken) throw new Error(`No stored token for ${URL_BASE}`);
	return entry.accessToken;
}

async function api(method, path, body) {
	const response = await fetch(`${URL_BASE}${path}`, {
		method,
		headers: {
			Authorization: `Bearer ${getToken()}`,
			'Content-Type': 'application/json',
			Accept: 'application/json',
		},
		body: body ? JSON.stringify(body) : undefined,
	});
	const text = await response.text();
	let json;
	try {
		json = text ? JSON.parse(text) : null;
	} catch {
		json = { raw: text };
	}
	if (!response.ok) {
		throw new Error(`${method} ${path} -> ${response.status}: ${text.slice(0, 800)}`);
	}
	return json;
}

function emdashAddField() {
	const result = spawnSync(
		'npx',
		[
			'emdash',
			'schema',
			'add-field',
			'events',
			'photo_gallery',
			'--type',
			'json',
			'--label',
			'Fotógaléria',
			'--url',
			URL_BASE,
			'--json',
		],
		{ encoding: 'utf8', maxBuffer: 5 * 1024 * 1024 },
	);
	if (result.status !== 0) {
		const combined = `${result.stderr || ''}\n${result.stdout || ''}`;
		if (/already exists|duplicate|conflict/i.test(combined)) {
			console.log('photo_gallery field already exists');
			return null;
		}
		throw new Error(combined || 'schema add-field failed');
	}
	return result.stdout;
}

async function main() {
	console.log('Adding photo_gallery field via CLI…');
	const created = emdashAddField();
	if (created) console.log(created.slice(0, 400));

	console.log('Setting widget + options…');
	const updated = await api('PUT', '/_emdash/api/schema/collections/events/fields/photo_gallery', {
		label: 'Fotógaléria',
		widget: 'media-gallery:gallery',
		options: {
			maxItems: 100,
			minItems: 0,
			allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'],
			perItemFields: ['caption'],
		},
	});
	console.log('field widget set', updated?.slug || updated?.data?.slug || 'ok');

	console.log('Retiring photo_gallery from sections allowedTypes…');
	const sections = await api('PUT', '/_emdash/api/schema/collections/events/fields/sections', {
		label: 'Blokkok',
		validation: {
			allowedTypes: ['youtube_gallery'],
			retiredTypes: ['photo_gallery'],
			minItems: 0,
			maxItems: 20,
		},
	});
	console.log('sections validation updated', sections?.slug || 'ok');
}

main().catch((error) => {
	console.error(error);
	process.exit(1);
});
