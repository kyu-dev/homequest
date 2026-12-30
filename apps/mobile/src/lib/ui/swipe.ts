export type Axis = 'undecided' | 'horizontal' | 'vertical';
export type SwipeAction = 'leading' | 'trailing';

export const LOCK_DISTANCE = 10;
export const COMMIT_DISTANCE = 88;
export const MAX_PULL = 128;
export const LONG_PRESS_MS = 550;
const HORIZONTAL_RATIO = 1.5;

export function decideAxis(dx: number, dy: number): Axis {
	const [across, down] = [Math.abs(dx), Math.abs(dy)];
	if (Math.max(across, down) < LOCK_DISTANCE) return 'undecided';
	return across >= down * HORIZONTAL_RATIO ? 'horizontal' : 'vertical';
}

export function pull(dx: number, canSwipeRight: boolean, canSwipeLeft: boolean): number {
	if ((dx > 0 && !canSwipeRight) || (dx < 0 && !canSwipeLeft)) return 0;
	const distance = Math.abs(dx);
	const eased = distance <= COMMIT_DISTANCE ? distance : COMMIT_DISTANCE + (distance - COMMIT_DISTANCE) * 0.25;
	return Math.sign(dx) * Math.min(eased, MAX_PULL);
}

export function settle(offset: number): SwipeAction | null {
	if (offset >= COMMIT_DISTANCE) return 'leading';
	if (offset <= -COMMIT_DISTANCE) return 'trailing';
	return null;
}
