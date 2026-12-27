import type { Cookies } from '@sveltejs/kit';
import { DEFAULT_MASCOT, isMascotName, type MascotName } from '#lib/brand/mascots/types.ts';
import type { Member } from './db/schema';

const VISITOR_LOOK_COOKIE = 'hq_mascot';
const VISITOR_LOOK_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

export function readLook(cookies: Cookies, member: Member | null): MascotName {
	if (member) return member.mascot;
	const chosen = cookies.get(VISITOR_LOOK_COOKIE);
	return isMascotName(chosen) ? chosen : DEFAULT_MASCOT;
}

export function writeVisitorLook(cookies: Cookies, mascot: MascotName) {
	cookies.set(VISITOR_LOOK_COOKIE, mascot, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		maxAge: VISITOR_LOOK_MAX_AGE_SECONDS
	});
}

export type Platform = 'ios' | 'android' | 'desktop';

export function readPlatform(request: Request): Platform {
	const userAgent = request.headers.get('user-agent') ?? '';
	if (/iPhone|iPad|iPod/.test(userAgent)) return 'ios';
	return userAgent.includes('Android') ? 'android' : 'desktop';
}
