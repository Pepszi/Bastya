/** Public site identity used for SEO tags, sitemaps, and structured data. */

export const SITE_URL = 'https://www.bastyaalapitvany.hu';

/** Public R2 origin for site images that are not stored in EmDash. */
export const STATIC_ASSET_ORIGIN = 'https://pub-e55d8764c0ba4505baeda87af4ac9896.r2.dev';
export const SITE_NAME = 'Bástya Terápiás Közösségi Alapítvány';
export const SITE_BRAND = 'Bástya Alapítvány';
export const SITE_TAGLINE =
	'Közösségi alapítvány Szigetszentmiklóson: támogatás, remény és segítség nehéz élethelyzetekben.';

export const SITE_CONTACT = {
	email: 'info@bastyaalapitvany.hu',
	telephone: '+36202862300',
	streetAddress: 'Kálvin tér 3.',
	addressLocality: 'Szigetszentmiklós',
	postalCode: '2310',
	addressCountry: 'HU',
} as const;

export const STATIC_SITEMAP_PATHS = [
	'/',
	'/rolunk/bemutatkozas',
	'/rolunk/beszamolok-palyazatok',
	'/esemenyek/jovobeli',
	'/esemenyek/lezajlott',
	'/galeria',
	'/kapcsolat',
	'/adomanyozas',
	'/afsz',
	'/adatkezelesi-tajekoztato',
	'/impresszum',
] as const;

export function absoluteUrl(path: string): string {
	if (/^https?:\/\//i.test(path)) return path;
	const normalized = path.startsWith('/') ? path : `/${path}`;
	return `${SITE_URL}${normalized}`;
}

export function staticUrl(path: string): string {
	if (/^https?:\/\//i.test(path)) return path;
	const normalized = path.startsWith('/') ? path : `/${path}`;
	return `${STATIC_ASSET_ORIGIN}${normalized}`;
}

/** Default share image for pages without a dedicated Open Graph asset. */
export const DEFAULT_OG_IMAGE = staticUrl('/home/hero.webp');
export const DEFAULT_OG_IMAGE_WIDTH = 1536;
export const DEFAULT_OG_IMAGE_HEIGHT = 1024;
export const DEFAULT_OG_IMAGE_ALT = SITE_BRAND;

export function pageTitle(title: string, branded = true): string {
	if (!branded) return title;
	return `${title} | ${SITE_BRAND}`;
}
