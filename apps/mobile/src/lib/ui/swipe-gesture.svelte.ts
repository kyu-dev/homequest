import { decideAxis, LONG_PRESS_MS, pull, settle, type Axis } from './swipe.ts';

export const CLICK_GUARD_MS = 400;

export type SwipeRowState = {
	disabled: boolean;
	canSwipeRight: boolean;
	canSwipeLeft: boolean;
	onleading?: (() => void) | undefined;
	ontrailing?: (() => void) | undefined;
	onmenu?: (() => void) | undefined;
};

type Press = Pick<PointerEvent, 'clientX' | 'clientY' | 'pointerType' | 'button'>;
type Move = Pick<PointerEvent, 'clientX' | 'clientY' | 'pointerId'> & {
	currentTarget: Pick<Element, 'setPointerCapture'>;
};

export function createSwipeGesture(row: () => SwipeRowState) {
	let offset = $state(0);
	let axis = $state<Axis>('undecided');
	let origin: { x: number; y: number } | null = null;
	let swipedAt = -Infinity;
	let longPressed = false;
	let longPressTimer: ReturnType<typeof setTimeout> | undefined;
	let clickGuardTimer: ReturnType<typeof setTimeout> | undefined;

	function rest() {
		clearTimeout(longPressTimer);
		origin = null;
		axis = 'undecided';
		offset = 0;
	}

	function armLongPress() {
		longPressTimer = setTimeout(() => {
			rest();
			longPressed = true;
			row().onmenu?.();
		}, LONG_PRESS_MS);
	}

	function expireLongPress() {
		clearTimeout(clickGuardTimer);
		clickGuardTimer = setTimeout(() => (longPressed = false), CLICK_GUARD_MS);
	}

	return {
		get offset() {
			return offset;
		},
		get dragging() {
			return axis === 'horizontal';
		},
		start({ clientX, clientY, pointerType, button }: Press) {
			if (row().disabled || (pointerType === 'mouse' && button !== 0)) return;
			rest();
			clearTimeout(clickGuardTimer);
			longPressed = false;
			origin = { x: clientX, y: clientY };
			if (row().onmenu) armLongPress();
		},
		move({ clientX, clientY, pointerId, currentTarget }: Move) {
			if (!origin) return;
			const dx = clientX - origin.x;
			if (axis === 'undecided') {
				axis = decideAxis(dx, clientY - origin.y);
				if (axis === 'undecided') return;
				if (axis === 'vertical') return rest();
				clearTimeout(longPressTimer);
				currentTarget.setPointerCapture(pointerId);
			}
			offset = pull(dx, row().canSwipeRight, row().canSwipeLeft);
		},
		end() {
			const action = settle(offset);
			if (axis === 'horizontal') swipedAt = performance.now();
			rest();
			expireLongPress();
			if (action === 'leading') row().onleading?.();
			if (action === 'trailing') row().ontrailing?.();
		},
		cancel() {
			rest();
			expireLongPress();
		},
		swallowClick(event: Pick<MouseEvent, 'preventDefault' | 'stopPropagation'>) {
			const justSwiped = performance.now() - swipedAt <= CLICK_GUARD_MS;
			if (!justSwiped && !longPressed) return;
			longPressed = false;
			event.preventDefault();
			event.stopPropagation();
		},
		openMenu(event: Pick<Event, 'preventDefault'>) {
			const { onmenu } = row();
			if (!onmenu) return;
			event.preventDefault();
			onmenu();
		}
	};
}
