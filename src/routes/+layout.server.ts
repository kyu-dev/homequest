import { readPlatform } from '#lib/server/look.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ locals, request }) => ({ mascot: locals.mascot, platform: readPlatform(request) });
