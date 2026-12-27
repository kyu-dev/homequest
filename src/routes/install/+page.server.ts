import { isMascotName } from '#lib/brand/mascots/types.ts';
import { readPlatform, writeVisitorLook } from '#lib/server/look.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ url, cookies, locals, request }) => {
	const chosen = url.searchParams.get('mascot');
	if (!locals.member && isMascotName(chosen)) {
		locals.mascot = chosen;
		writeVisitorLook(cookies, chosen);
	}
	return { mascot: locals.mascot, memberName: locals.member?.name ?? null, platform: readPlatform(request) };
};
