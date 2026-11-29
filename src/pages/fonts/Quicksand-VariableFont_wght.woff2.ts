/** Serves the site font from R2 on this origin so browsers allow it in CSS. */

import type { APIRoute } from 'astro';
import { staticUrl } from '../../scripts/site';

export const prerender = false;

export const GET: APIRoute = async () => {
	const upstream = await fetch(staticUrl('/fonts/Quicksand-VariableFont_wght.woff2'));
	if (!upstream.ok || !upstream.body) {
		return new Response(null, { status: upstream.status || 502 });
	}
	return new Response(upstream.body, {
		headers: {
			'Content-Type': 'font/woff2',
			'Cache-Control': 'public, max-age=31536000, immutable',
		},
	});
};
