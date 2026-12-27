import { isMascotName } from '#lib/brand/mascots/types.ts';
import { readPlatform, writeLook } from '#lib/server/look.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ url, cookies, locals, request }) => {
	const chosen = url.searchParams.get('mascot');
	if (isMascotName(chosen)) writeLook({ cookies, locals }, chosen);
	return { mascot: locals.mascot, platform: readPlatform(request) };
};
