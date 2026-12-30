import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { COMMIT_DISTANCE, LONG_PRESS_MS } from './ui/swipe.ts';
import { CLICK_GUARD_MS, createSwipeGesture, type SwipeRowState } from './ui/swipe-gesture.svelte.ts';

const press = (x: number, y: number, pointerType = 'touch', button = 0) => ({
	clientX: x,
	clientY: y,
	pointerType,
	button
});
const click = () => ({ preventDefault: vi.fn<() => void>(), stopPropagation: vi.fn<() => void>() });

const setup = (overrides: Partial<SwipeRowState> = {}) => {
	const leading = vi.fn<() => void>();
	const trailing = vi.fn<() => void>();
	const menu = vi.fn<() => void>();
	const capture = vi.fn<(pointerId: number) => void>();
	const row = {
		disabled: false,
		canSwipeRight: true,
		canSwipeLeft: true,
		onleading: leading,
		ontrailing: trailing,
		onmenu: menu,
		...overrides
	};
	const gesture = createSwipeGesture(() => row);
	const moveTo = (x: number, y: number, pointerId = 1) =>
		gesture.move({ clientX: x, clientY: y, pointerId, currentTarget: { setPointerCapture: capture } });
	return { gesture, moveTo, leading, trailing, menu, capture };
};

beforeEach(() => {
	vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date', 'performance'] });
});

afterEach(() => {
	vi.useRealTimers();
});

describe('a horizontal swipe', () => {
	it('follows the finger once the move is clearly horizontal', () => {
		const { gesture, moveTo } = setup();

		gesture.start(press(0, 0));
		moveTo(40, 2);

		expect(gesture.offset).toBe(40);
		expect(gesture.dragging).toBe(true);
	});

	it('captures the pointer when the swipe locks horizontal', () => {
		const { gesture, moveTo, capture } = setup();

		gesture.start(press(0, 0));
		moveTo(40, 2, 7);

		expect(capture).toHaveBeenCalledWith(7);
	});

	it('triggers the leading action when released past the commit distance', () => {
		const { gesture, moveTo, leading, trailing } = setup();

		gesture.start(press(0, 0));
		moveTo(COMMIT_DISTANCE, 0);
		gesture.end();

		expect(leading).toHaveBeenCalled();
		expect(trailing).not.toHaveBeenCalled();
	});

	it('triggers the trailing action when released past the commit distance to the left', () => {
		const { gesture, moveTo, leading, trailing } = setup();

		gesture.start(press(0, 0));
		moveTo(-COMMIT_DISTANCE, 0);
		gesture.end();

		expect(trailing).toHaveBeenCalled();
		expect(leading).not.toHaveBeenCalled();
	});

	it('does nothing when released before the commit distance', () => {
		const { gesture, moveTo, leading, trailing } = setup();

		gesture.start(press(0, 0));
		moveTo(40, 0);
		gesture.end();

		expect(leading).not.toHaveBeenCalled();
		expect(trailing).not.toHaveBeenCalled();
	});

	it('returns to rest after the finger lifts', () => {
		const { gesture, moveTo } = setup();

		gesture.start(press(0, 0));
		moveTo(60, 0);
		gesture.end();

		expect(gesture.offset).toBe(0);
		expect(gesture.dragging).toBe(false);
	});

	it('does not move towards a side that has no action', () => {
		const { gesture, moveTo } = setup({ canSwipeRight: false });

		gesture.start(press(0, 0));
		moveTo(60, 0);

		expect(gesture.offset).toBe(0);
	});
});

describe('a vertical scroll', () => {
	it('lets the scroll go and returns to rest', () => {
		const { gesture, moveTo, capture } = setup();

		gesture.start(press(0, 0));
		moveTo(2, 40);

		expect(gesture.offset).toBe(0);
		expect(gesture.dragging).toBe(false);
		expect(capture).not.toHaveBeenCalled();
	});

	it('triggers no action when the finger lifts after a scroll', () => {
		const { gesture, moveTo, leading, trailing } = setup();

		gesture.start(press(0, 0));
		moveTo(2, 40);
		gesture.end();

		expect(leading).not.toHaveBeenCalled();
		expect(trailing).not.toHaveBeenCalled();
	});
});

describe('starting a gesture', () => {
	it('ignores a press while the row is disabled', () => {
		const { gesture, moveTo } = setup({ disabled: true });

		gesture.start(press(0, 0));
		moveTo(60, 0);

		expect(gesture.offset).toBe(0);
	});

	it('ignores a non-primary mouse button', () => {
		const { gesture, moveTo } = setup();

		gesture.start(press(0, 0, 'mouse', 2));
		moveTo(60, 0);

		expect(gesture.offset).toBe(0);
	});

	it('accepts the primary mouse button', () => {
		const { gesture, moveTo } = setup();

		gesture.start(press(0, 0, 'mouse', 0));
		moveTo(40, 0);

		expect(gesture.offset).toBe(40);
	});
});

describe('the long press', () => {
	it('opens the menu after holding still long enough', () => {
		const { gesture, menu } = setup();

		gesture.start(press(0, 0));
		vi.advanceTimersByTime(LONG_PRESS_MS);

		expect(menu).toHaveBeenCalled();
	});

	it('does not arm a long press when there is no menu', () => {
		const { gesture, menu } = setup({ onmenu: undefined });

		gesture.start(press(0, 0));
		vi.advanceTimersByTime(LONG_PRESS_MS);

		expect(menu).not.toHaveBeenCalled();
	});

	it('cancels the long press once the swipe locks horizontal', () => {
		const { gesture, moveTo, menu } = setup();

		gesture.start(press(0, 0));
		moveTo(40, 0);
		vi.advanceTimersByTime(LONG_PRESS_MS);

		expect(menu).not.toHaveBeenCalled();
	});

	it('cancels the long press when the finger scrolls vertically', () => {
		const { gesture, moveTo, menu } = setup();

		gesture.start(press(0, 0));
		moveTo(2, 40);
		vi.advanceTimersByTime(LONG_PRESS_MS);

		expect(menu).not.toHaveBeenCalled();
	});

	it('swallows the click that follows a long press', () => {
		const { gesture } = setup();
		gesture.start(press(0, 0));
		vi.advanceTimersByTime(LONG_PRESS_MS);

		const event = click();
		gesture.swallowClick(event);

		expect(event.preventDefault).toHaveBeenCalled();
		expect(event.stopPropagation).toHaveBeenCalled();
	});
});

describe('the click after a long press', () => {
	const holdThenLift = () => {
		const { gesture } = setup();
		gesture.start(press(0, 0));
		vi.advanceTimersByTime(LONG_PRESS_MS);
		gesture.end();
		return gesture;
	};

	it('is swallowed right after the finger lifts', () => {
		const gesture = holdThenLift();

		const event = click();
		gesture.swallowClick(event);

		expect(event.preventDefault).toHaveBeenCalled();
	});

	it('goes through once the guard has passed', () => {
		const gesture = holdThenLift();
		vi.advanceTimersByTime(CLICK_GUARD_MS);

		const event = click();
		gesture.swallowClick(event);

		expect(event.preventDefault).not.toHaveBeenCalled();
	});

	it('goes through when a new press starts first', () => {
		const gesture = holdThenLift();
		gesture.start(press(0, 0));

		const event = click();
		gesture.swallowClick(event);

		expect(event.preventDefault).not.toHaveBeenCalled();
	});
});

describe('the click after a swipe', () => {
	it('is swallowed right after a swipe', () => {
		const { gesture, moveTo } = setup();
		vi.advanceTimersByTime(CLICK_GUARD_MS + 1);
		gesture.start(press(0, 0));
		moveTo(COMMIT_DISTANCE, 0);
		gesture.end();

		const event = click();
		gesture.swallowClick(event);

		expect(event.preventDefault).toHaveBeenCalled();
	});

	it('goes through once the guard has passed', () => {
		const { gesture, moveTo } = setup();
		gesture.start(press(0, 0));
		moveTo(COMMIT_DISTANCE, 0);
		gesture.end();
		vi.advanceTimersByTime(CLICK_GUARD_MS + 1);

		const event = click();
		gesture.swallowClick(event);

		expect(event.preventDefault).not.toHaveBeenCalled();
	});

	it('goes through when there was no gesture', () => {
		const { gesture } = setup();

		const event = click();
		gesture.swallowClick(event);

		expect(event.preventDefault).not.toHaveBeenCalled();
	});
});

describe('the context menu', () => {
	it('opens the menu on a right click', () => {
		const { gesture, menu } = setup();

		const event = { preventDefault: vi.fn<() => void>() };
		gesture.openMenu(event);

		expect(menu).toHaveBeenCalled();
		expect(event.preventDefault).toHaveBeenCalled();
	});

	it('does nothing on a right click when there is no menu', () => {
		const { gesture, menu } = setup({ onmenu: undefined });

		const event = { preventDefault: vi.fn<() => void>() };
		gesture.openMenu(event);

		expect(menu).not.toHaveBeenCalled();
		expect(event.preventDefault).not.toHaveBeenCalled();
	});
});

describe('a cancelled pointer', () => {
	it('returns to rest without triggering an action', () => {
		const { gesture, moveTo, leading, trailing } = setup();

		gesture.start(press(0, 0));
		moveTo(COMMIT_DISTANCE, 0);
		gesture.cancel();

		expect(gesture.offset).toBe(0);
		expect(gesture.dragging).toBe(false);
		expect(leading).not.toHaveBeenCalled();
		expect(trailing).not.toHaveBeenCalled();
	});
});
