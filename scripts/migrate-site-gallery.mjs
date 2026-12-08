/** Migrate gallery_images entries into one gallery entry with a media-gallery field. */

import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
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
		body: body !== undefined ? JSON.stringify(body) : undefined,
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

function emdash(args) {
	const result = spawnSync('npx', ['emdash', ...args, '--url', URL_BASE, '--json'], {
		encoding: 'utf8',
		maxBuffer: 10 * 1024 * 1024,
	});
	if (result.status !== 0) {
		throw new Error(result.stderr || result.stdout || `emdash ${args.join(' ')} failed`);
	}
	const stdout = result.stdout.trim();
	const start = stdout.indexOf('{');
	const arrStart = stdout.indexOf('[');
	const cut =
		start === -1
			? arrStart
			: arrStart === -1
				? start
				: Math.min(start, arrStart);
	return JSON.parse(cut >= 0 ? stdout.slice(cut) : stdout);
}

async function main() {
	console.log('Configure gallery collection…');
	await api('PUT', '/_emdash/api/schema/collections/gallery', {
		titleField: 'title',
		icon: 'images',
		routable: false,
		label: 'Galéria',
		labelSingular: 'Galéria',
		description: 'A /galeria oldal képei — egy bejegyzésben, átrendezhető multi-image mezővel.',
	});
	await api('PUT', '/_emdash/api/schema/collections/gallery/fields/images', {
		label: 'Képek',
		widget: 'media-gallery:gallery',
		options: {
			maxItems: 100,
			minItems: 0,
			allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'],
			perItemFields: ['caption'],
		},
	});

	const existing = await api('GET', '/_emdash/api/content/gallery?limit=10');
	const existingItems = existing.items ?? existing.data?.items ?? [];
	if (existingItems.some((item) => item.slug === 'galeria')) {
		console.log('gallery/galeria already exists — aborting to avoid overwrite');
		return;
	}

	console.log('Load gallery_images…');
	const list = await api('GET', '/_emdash/api/content/gallery_images?limit=100&status=published');
	const items = list.items ?? list.data?.items ?? [];
	console.log(`found ${items.length} published gallery_images`);

	const detailed = [];
	for (const item of items) {
		const full = await api('GET', `/_emdash/api/content/gallery_images/${item.id}`);
		const entry = full.item ?? full.data?.item ?? full;
		const data = entry.data ?? {};
		detailed.push({
			id: entry.id,
			slug: entry.slug,
			sort_order: typeof data.sort_order === 'number' ? data.sort_order : Number.MAX_SAFE_INTEGER,
			image: data.image,
		});
	}
	detailed.sort((a, b) => a.sort_order - b.sort_order || a.slug.localeCompare(b.slug));

	const images = detailed.flatMap((row, index) => {
		const image = row.image;
		if (!image || typeof image !== 'object') return [];
		const mediaId = typeof image.id === 'string' ? image.id : null;
		if (!mediaId) return [];
		const storageKey =
			image.meta && typeof image.meta.storageKey === 'string' ? image.meta.storageKey : undefined;
		return [
			{
				mediaId,
				sortOrder: index,
				isPrimary: index === 0,
				meta: {},
				...(storageKey ? { storageKey } : {}),
				...(typeof image.width === 'number' ? { width: image.width } : {}),
				...(typeof image.height === 'number' ? { height: image.height } : {}),
				...(typeof image.blurhash === 'string' ? { blurhash: image.blurhash } : {}),
				...(typeof image.dominantColor === 'string'
					? { dominantColor: image.dominantColor }
					: {}),
				...(typeof image.mimeType === 'string' ? { mimeType: image.mimeType } : {}),
				...(typeof image.filename === 'string' ? { filename: image.filename } : {}),
			},
		];
	});

	console.log(`built ${images.length} media-gallery items`);
	writeFileSync('/tmp/gallery-migrate-payload.json', JSON.stringify(images, null, 2));

	console.log('Create gallery/galeria…');
	const created = await api('POST', '/_emdash/api/content/gallery', {
		slug: 'galeria',
		locale: 'hu',
		data: {
			title: 'Galéria',
			images,
		},
	});
	const createdItem = created.item ?? created.data?.item ?? created;
	console.log('created', createdItem.id, createdItem.status);

	if (createdItem.status !== 'published') {
		await api('POST', `/_emdash/api/content/gallery/${createdItem.id}/publish`, {});
		console.log('published gallery/galeria');
	}

	console.log('Delete old gallery_images entries…');
	let deleted = 0;
	for (const row of detailed) {
		await api('DELETE', `/_emdash/api/content/gallery_images/${row.id}`);
		deleted++;
		if (deleted % 10 === 0) console.log(`deleted ${deleted}/${detailed.length}`);
	}
	console.log(`deleted ${deleted} gallery_images entries`);

	console.log('Delete gallery_images collection…');
	try {
		emdash(['schema', 'delete', 'gallery_images', '--force']);
		console.log('gallery_images collection deleted');
	} catch (error) {
		console.warn('Could not delete collection via CLI, trying API…');
		await api('DELETE', '/_emdash/api/schema/collections/gallery_images?force=true');
		console.log('gallery_images collection deleted via API');
	}
}

main().catch((error) => {
	console.error(error);
	process.exit(1);
});
