export type MascotName = 'tison' | 'mousse' | 'bzou' | 'octave' | 'piou';

export type MascotMood = 'happy' | 'cheer' | 'nudge' | 'love' | 'sleep';

export type Gaze = { x: number; y: number };

export type CharacterProps = { mood: MascotMood; gaze: Gaze };
