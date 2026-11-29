// @ts-check
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import cloudflare from '@astrojs/cloudflare';
import { d1, r2 } from '@emdash-cms/cloudflare';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import emdash from 'emdash/astro';

function galleryImageUrls() {
	const directory = fileURLToPath(new URL('./public/galeria', import.meta.url));
	return readdirSync(directory)
		.filter((file) => /\.webp$/i.test(file))
		.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
		.map((file) => `/galeria/${file}`);
}

function galleryImagesModuleSource() {
	const images = galleryImageUrls();
	return `/** Public gallery image URLs. Regenerated from public/galeria when Astro starts. */\n\nexport const images = ${JSON.stringify(images, null, '\t')} as const;\n`;
}

const galleryImagesModule = fileURLToPath(new URL('./src/scripts/gallery-images.ts', import.meta.url));

function writeGalleryImagesModule() {
	const source = galleryImagesModuleSource();
	try {
		if (readFileSync(galleryImagesModule, 'utf8') === source) return;
	} catch {
		// The module is created on first run.
	}
	writeFileSync(galleryImagesModule, source);
}

writeGalleryImagesModule();

function galleryImagesPlugin() {
	const directory = fileURLToPath(new URL('./public/galeria', import.meta.url));
	return {
		name: 'gallery-images',
		buildStart() {
			this.addWatchFile(directory);
			writeGalleryImagesModule();
		},
	};
}

function bodyButtonPlugin() {
	return {
		id: 'body-button',
		version: '1.0.0',
		entrypoint: fileURLToPath(new URL('./src/plugins/body-button/plugin.ts', import.meta.url)),
		componentsEntry: fileURLToPath(new URL('./src/plugins/body-button/components.ts', import.meta.url)),
	};
}

// https://astro.build/config
export default defineConfig({
  site: 'https://www.bastyaalapitvany.hu',
  output: 'server',
  adapter: cloudflare(),
  i18n: {
    defaultLocale: 'hu',
    locales: ['hu'],
  },
  // ClientRouter enables prefetchAll by default; keep it off until we opt in explicitly.
  prefetch: false,
  vite: {
    plugins: [tailwindcss(), galleryImagesPlugin()],
  },
  integrations: [
    react(),
    emdash({
      database: d1({ binding: 'DB' }),
      storage: r2({ binding: 'MEDIA' }),
      plugins: [bodyButtonPlugin()],
    }),
  ],
});
