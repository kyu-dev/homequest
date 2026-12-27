import type { Cookies } from '@sveltejs/kit';
import { DEFAULT_MASCOT, isMascotName, type MascotName } from '#lib/brand/mascots/types.ts';
import type { Member } from './db/schema';

const LOOK_COOKIE = 'hq_mascot';
const LOOK_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

export function readLook(cookies: Cookies, member: Member | null): MascotName {
	const chosen = cookies.get(LOOK_COOKIE);
	return isMascotName(chosen) ? chosen : (member?.mascot ?? DEFAULT_MASCOT);
}

export function writeLook({ cookies, locals }: { cookies: Cookies; locals: App.Locals }, mascot: MascotName) {
	locals.mascot = mascot;
	cookies.set(LOOK_COOKIE, mascot, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		maxAge: LOOK_MAX_AGE_SECONDS
	});
}

export function hasLook(cookies: Cookies): boolean {
	return isMascotName(cookies.get(LOOK_COOKIE));
}

export function clearLook(cookies: Cookies) {
	cookies.delete(LOOK_COOKIE, { path: '/' });
}

export type Platform = 'ios' | 'android' | 'desktop';

export function readPlatform(request: Request): Platform {
	const userAgent = request.headers.get('user-agent') ?? '';
	if (/iPhone|iPad|iPod/.test(userAgent)) return 'ios';
	return userAgent.includes('Android') ? 'android' : 'desktop';
}
