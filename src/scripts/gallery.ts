/** Load published gallery images from EmDash for the /galeria page. */

import { getEmDashCollection } from 'emdash';
import type { ImageValue } from 'emdash';

export type GalleryImageModel = {
	src: string;
	alt: string;
	width?: number;
	height?: number;
};

function resolveMediaSrc(image: ImageValue): string | undefined {
	const record = image as ImageValue & {
		src?: string;
		url?: string;
		meta?: { storageKey?: string | null };
	};
	if (typeof record.src === 'string' && record.src) return record.src;
	if (typeof record.url === 'string' && record.url) return record.url;
	const storageKey = record.meta?.storageKey;
	if (typeof storageKey === 'string' && storageKey) {
		return `/_emdash/api/media/file/${storageKey}`;
	}
	if (typeof image.id === 'string' && image.id) {
		return `/_emdash/api/media/file/${encodeURIComponent(image.id)}`;
	}
	return undefined;
}

export async function loadGalleryImages(): Promise<GalleryImageModel[]> {
	const { entries, error } = await getEmDashCollection('gallery_images', {
		orderBy: { sort_order: 'asc' },
		limit: 100,
	});
	if (error) throw error;

	return entries.flatMap((entry) => {
		const data = entry.data as {
			title?: unknown;
			image?: unknown;
		};
		const image = data.image;
		if (!image || typeof image !== 'object' || Array.isArray(image)) return [];

		const imageValue = image as ImageValue;
		const src = resolveMediaSrc(imageValue);
		if (!src) return [];

		const title = typeof data.title === 'string' ? data.title.trim() : '';
		return [
			{
				src,
				alt: imageValue.alt || title || 'Galéria kép',
				width: imageValue.width,
				height: imageValue.height,
			},
		];
	});
}
