import type { ItemIconName } from '#lib/brand/icons/objects.ts';
import { successFeedback } from '#lib/native/haptics.ts';

export type Win = { kind: 'reward' | 'quest'; icon: ItemIconName; title: string; points: number };

export function createCelebration() {
	let win = $state<Win | null>(null);

	return {
		get win() {
			return win;
		},
		start(earned: Win) {
			win = earned;
			void successFeedback();
		},
		dismiss() {
			win = null;
		}
	};
}

export type Celebration = ReturnType<typeof createCelebration>;
