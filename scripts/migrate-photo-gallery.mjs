/** Migrate event photo_gallery blocks into the media-gallery json field. */

import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const URL_BASE = process.env.EMDASH_URL || 'https://www.bastyaalapitvany.hu';
const INVENTORY = join(ROOT, 'backups/gallery-migration-inventory-20261208-193520.json');
const REPORT = join(ROOT, 'backups/gallery-migration-report.json');

const inventory = JSON.parse(readFileSync(INVENTORY, 'utf8'));

function dedupeImages(images) {
	const seen = new Set();
	const unique = [];
	let skipped = 0;
	for (const image of images) {
		if (!image?.id || seen.has(image.id)) {
			skipped += 1;
			continue;
		}
		seen.add(image.id);
		unique.push(image);
	}
	return { images: unique, skipped };
}

function toGalleryItems(images) {
	return images.map((image, index) => {
		const item = {
			mediaId: image.id,
			sortOrder: index,
			isPrimary: index === 0,
			meta: {},
		};
		if (image.caption) item.meta.caption = image.caption;
		if (image.storageKey) item.storageKey = image.storageKey;
		if (typeof image.width === 'number') item.width = image.width;
		if (typeof image.height === 'number') item.height = image.height;
		return item;
	});
}

function parseJsonOutput(stdout) {
	const text = (stdout || '').trim();
	const objectStart = text.lastIndexOf('\n{');
	const arrayStart = text.lastIndexOf('\n[');
	let start = -1;
	if (text.startsWith('{') || text.startsWith('[')) start = 0;
	else if (objectStart >= 0 || arrayStart >= 0) start = Math.max(objectStart, arrayStart) + 1;
	if (start < 0) throw new Error(`No JSON in output: ${text.slice(0, 400)}`);
	return JSON.parse(text.slice(start));
}

function emdash(args) {
	const result = spawnSync('npx', ['emdash', ...args, '--url', URL_BASE, '--json'], {
		encoding: 'utf8',
		maxBuffer: 20 * 1024 * 1024,
	});
	if (result.status !== 0) {
		throw new Error(result.stderr || result.stdout || `emdash ${args.join(' ')} failed`);
	}
	return parseJsonOutput(result.stdout);
}

function main() {
	mkdirSync(dirname(REPORT), { recursive: true });
	const report = [];

	for (const event of inventory) {
		const { images, skipped } = dedupeImages(event.images);
		const fresh = emdash(['content', 'get', 'events', event.id, '--raw']);
		const rev = fresh._rev;
		if (!rev) throw new Error(`Missing _rev for ${event.slug}`);

		const sections = Array.isArray(fresh.data?.sections) ? fresh.data.sections : [];
		const remainingSections = sections.filter((block) => block?._type !== 'photo_gallery');
		const gallery = toGalleryItems(images);

		const updated = emdash([
			'content',
			'update',
			'events',
			event.id,
			'--rev',
			rev,
			'--data',
			JSON.stringify({
				photo_gallery: gallery,
				sections: remainingSections,
			}),
		]);

		report.push({
			id: event.id,
			slug: event.slug,
			imageCount: gallery.length,
			duplicatesSkipped: skipped,
			remainingSectionTypes: remainingSections.map((block) => block?._type).filter(Boolean),
			ok: Boolean(updated?.id || updated?.data || updated?._rev),
		});
		console.log(
			`migrated ${event.slug}: ${gallery.length} images` +
				(skipped ? ` (skipped ${skipped} duplicates)` : ''),
		);
	}

	writeFileSync(REPORT, JSON.stringify(report, null, 2));
	console.log(`wrote ${REPORT}`);
}

try {
	main();
} catch (error) {
	console.error(error);
	process.exit(1);
}
