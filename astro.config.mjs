// @ts-check
import { fileURLToPath } from 'node:url';
import cloudflare from '@astrojs/cloudflare';
import { d1, r2 } from '@emdash-cms/cloudflare';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import emdash from 'emdash/astro';
import { mediaGalleryPlugin } from 'emdash-plugin-media-gallery';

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
    plugins: [tailwindcss()],
  },
  integrations: [
    react(),
    emdash({
      database: d1({ binding: 'DB' }),
      storage: r2({ binding: 'MEDIA' }),
      plugins: [bodyButtonPlugin(), mediaGalleryPlugin()],
    }),
  ],
});
