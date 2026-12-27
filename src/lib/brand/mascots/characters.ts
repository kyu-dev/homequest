import type { Component } from 'svelte';
import Bzou from './Bzou.svelte';
import Mousse from './Mousse.svelte';
import Octave from './Octave.svelte';
import Piou from './Piou.svelte';
import Tison from './Tison.svelte';
import type { CharacterProps, MascotName } from './types.ts';

export const characters: Record<MascotName, Component<CharacterProps>> = {
	tison: Tison,
	mousse: Mousse,
	bzou: Bzou,
	octave: Octave,
	piou: Piou
};

export const portraits: Record<MascotName, { from: string; to: string; frame: string }> = {
	tison: { from: '#DDD4FF', to: '#B5A2FF', frame: '58 -6 284 284' },
	mousse: { from: '#FFCBE2', to: '#FF9AC5', frame: '46 8 308 308' },
	bzou: { from: '#C5EAFF', to: '#86CCFF', frame: '46 -8 308 308' },
	octave: { from: '#FFD6C8', to: '#FFA48E', frame: '22 26 356 356' },
	piou: { from: '#C5F6EF', to: '#86E3DC', frame: '66 -2 268 268' }
};
