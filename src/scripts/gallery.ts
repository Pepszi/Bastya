/** Load the site gallery from the single EmDash gallery entry. */

import { getEmDashEntry } from 'emdash';

export type GalleryImageModel = {
	src: string;
	alt: string;
	width?: number;
	height?: number;
};

const GALLERY_SLUG = 'galeria';

function readMediaGalleryImages(images: unknown): GalleryImageModel[] {
	if (!Array.isArray(images)) return [];

	return images
		.map((row, index) => {
			if (!row || typeof row !== 'object') return null;
			const record = row as Record<string, unknown>;
			const mediaId = typeof record.mediaId === 'string' ? record.mediaId : null;
			if (!mediaId) return null;

			const storageKey = typeof record.storageKey === 'string' ? record.storageKey : null;
			const src = storageKey
				? `/_emdash/api/media/file/${storageKey}`
				: `/_emdash/api/media/file/${encodeURIComponent(mediaId)}`;

			const meta =
				record.meta && typeof record.meta === 'object' && !Array.isArray(record.meta)
					? (record.meta as Record<string, unknown>)
					: {};
			const caption = typeof meta.caption === 'string' ? meta.caption.trim() : '';
			const sortOrder =
				typeof record.sortOrder === 'number' ? record.sortOrder : Number.MAX_SAFE_INTEGER;

			return {
				src,
				alt: caption || `Galéria kép ${index + 1}`,
				width: typeof record.width === 'number' ? record.width : undefined,
				height: typeof record.height === 'number' ? record.height : undefined,
				sortOrder,
			};
		})
		.filter((item): item is GalleryImageModel & { sortOrder: number } => item !== null)
		.sort((a, b) => a.sortOrder - b.sortOrder)
		.map(({ src, alt, width, height }) => ({ src, alt, width, height }));
}

export async function loadGalleryImages(): Promise<GalleryImageModel[]> {
	const { entry, error } = await getEmDashEntry('gallery', GALLERY_SLUG);
	if (error) throw error;
	if (!entry) return [];

	const data = entry.data as { images?: unknown };
	return readMediaGalleryImages(data.images);
}
