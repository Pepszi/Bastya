/** Point emdash-plugin-media-gallery previews at EmDash 1.x media file URLs. */

import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const files = [
	'node_modules/emdash-plugin-media-gallery/dist/admin.mjs',
	'node_modules/emdash-plugin-media-gallery/dist/chunk-SVRWTZOL.mjs',
];

const from = '"/api/media/"';
const to = '"/_emdash/api/media/file/"';

for (const relative of files) {
	const path = join(root, relative);
	const before = readFileSync(path, 'utf8');
	if (!before.includes(from)) {
		if (before.includes(to)) {
			console.log(`already patched: ${relative}`);
			continue;
		}
		throw new Error(`Expected ${from} in ${relative}`);
	}
	writeFileSync(path, before.replaceAll(from, to));
	console.log(`patched: ${relative}`);
}
