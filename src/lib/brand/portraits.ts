import type { MascotName } from './mascots/types.ts';

export const portraits: Record<MascotName, { from: string; to: string; frame: string }> = {
	tison: { from: '#DDD4FF', to: '#B5A2FF', frame: '58 -6 284 284' },
	mousse: { from: '#FFCBE2', to: '#FF9AC5', frame: '46 8 308 308' },
	bzou: { from: '#C5EAFF', to: '#86CCFF', frame: '46 -8 308 308' },
	octave: { from: '#FFD6C8', to: '#FFA48E', frame: '-10 6 420 420' },
	piou: { from: '#C5F6EF', to: '#86E3DC', frame: '66 -2 268 268' }
};

export const canvasColors: Record<MascotName, { light: string; dark: string }> = {
	mousse: { light: '#f7f6fe', dark: '#13101e' },
	tison: { light: '#f0f9f6', dark: '#041712' },
	bzou: { light: '#fbf4fa', dark: '#1a0e19' },
	octave: { light: '#f2f7fe', dark: '#0a131f' },
	piou: { light: '#fef4f4', dark: '#1e0d0e' }
};
