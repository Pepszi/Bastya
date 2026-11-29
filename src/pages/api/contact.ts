/** Forwards the Kapcsolat form to FormSubmit so the browser only talks to this site. */

import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';

import { FORM_SUBMIT_INBOX, SITE_URL } from '../../scripts/site';

export const prerender = false;

const FIELD_HONEY = '_honey';

export const POST: APIRoute = async ({ request }) => {
	let formData: FormData;
	try {
		formData = await request.formData();
	} catch {
		return json({ success: false, message: 'invalid body' }, 400);
	}

	const honey = formData.get(FIELD_HONEY);
	if (typeof honey === 'string' && honey.trim() !== '') {
		return json({ success: true });
	}

	const alias = env.FORM_SUBMIT_ALIAS;
	const recipient =
		typeof alias === 'string' && alias.trim() !== '' ? alias.trim() : FORM_SUBMIT_INBOX;

	const endpoint = `https://formsubmit.co/ajax/${recipient}`;

	let upstream: Response;
	try {
		upstream = await fetch(endpoint, {
			method: 'POST',
			headers: {
				Accept: 'application/json',
				Origin: SITE_URL,
				Referer: `${SITE_URL}/kapcsolat`,
			},
			body: formData,
		});
	} catch (err) {
		console.error('[contact] FormSubmit request failed:', err);
		return json({ success: false, message: 'upstream failed' }, 502);
	}

	const raw = await upstream.text();
	let payload: { success?: string | boolean; message?: string };
	try {
		payload = JSON.parse(raw) as typeof payload;
	} catch {
		payload = { success: false, message: 'invalid upstream response' };
	}

	return new Response(JSON.stringify(payload), {
		status: upstream.status,
		headers: {
			'Content-Type': 'application/json',
			'Cache-Control': 'no-store',
		},
	});
};

function json(body: { success: boolean; message?: string }, status: number): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: {
			'Content-Type': 'application/json',
			'Cache-Control': 'no-store',
		},
	});
}