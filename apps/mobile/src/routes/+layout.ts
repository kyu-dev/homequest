import { readPlatform } from '#lib/native/platform.ts';
import { readLook } from '#lib/look.ts';

export const ssr = false;

export const load = () => ({ mascot: readLook(), platform: readPlatform() });
