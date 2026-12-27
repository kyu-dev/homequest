import { portraits } from '#lib/brand/portraits.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ locals }) => {
	const { mascot } = locals;
	const icon = (size: number, purpose: 'any' | 'maskable') => ({
		src: `/icons/${mascot}-${purpose}-${size}.png`,
		sizes: `${size}x${size}`,
		type: 'image/png',
		purpose
	});

	return Response.json(
		{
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
		},
		{ headers: { 'content-type': 'application/manifest+json', 'cache-control': 'private, no-cache', vary: 'Cookie' } }
	);
};
