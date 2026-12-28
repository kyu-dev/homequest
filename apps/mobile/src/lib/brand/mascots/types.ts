import type { MascotName } from '@homequest/domain';

export { mascotNames } from '@homequest/domain';
export type { MascotName };

export type MascotMood = 'happy' | 'cheer' | 'nudge' | 'love' | 'sleep';

export type Gaze = { x: number; y: number };

export type CharacterProps = { mood: MascotMood; gaze: Gaze };
