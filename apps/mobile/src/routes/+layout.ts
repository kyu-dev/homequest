import { readLook } from '#lib/look.ts';

export const ssr = false;

export const load = () => ({ mascot: readLook() });
