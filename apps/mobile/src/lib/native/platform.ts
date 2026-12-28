import { Capacitor } from '@capacitor/core';

export type Platform = 'ios' | 'android' | 'desktop';

export const isNative = Capacitor.isNativePlatform();

export function readPlatform(): Platform {
	if (/iPhone|iPad|iPod/.test(navigator.userAgent)) return 'ios';
	return navigator.userAgent.includes('Android') ? 'android' : 'desktop';
}
