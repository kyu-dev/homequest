import { isMascotName, mascotNames } from '@homequest/domain';
import { error } from '@sveltejs/kit';
import { portraits } from '#lib/brand/portraits.ts';
import type { EntryGenerator, RequestHandler } from './$types';

export const prerender = true;

export const entries: EntryGenerator = () => mascotNames.map((mascot) => ({ mascot }));

export const GET: RequestHandler = ({ params: { mascot } }) => {
	if (!isMascotName(mascot)) error(404, 'Introuvable');
	const icon = (size: number, purpose: 'any' | 'maskable') => ({
		src: `/icons/${mascot}-${purpose}-${size}.png`,
		sizes: `${size}x${size}`,
		type: 'image/png',
		purpose
	});

	return Response.json({
		name: 'HomeQuest',
		short_name: 'HomeQuest',
		description: 'Les tâches de la maison, en équipe.',
		id: '/',
		start_url: '/',
		scope: '/',
		display: 'standalone',
		orientation: 'portrait',
		background_color: portraits[mascot].from,
		theme_color: portraits[mascot].from,
		lang: 'fr',
		icons: [icon(192, 'any'), icon(512, 'any'), icon(192, 'maskable'), icon(512, 'maskable')]
	});
};
