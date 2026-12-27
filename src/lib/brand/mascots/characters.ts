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
