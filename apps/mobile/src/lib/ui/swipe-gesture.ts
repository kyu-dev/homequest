import { decideAxis, LONG_PRESS_MS, pull, settle, type Axis } from './swipe.ts';

export const CLICK_GUARD_MS = 400;

export type SwipeGestureOptions = {
	canSwipeRight: () => boolean;
	canSwipeLeft: () => boolean;
	isDisabled: () => boolean;
	capturePointer: (pointerId: number) => void;
	leadingAction: () => (() => void) | undefined;
	trailingAction: () => (() => void) | undefined;
	menuAction: () => (() => void) | undefined;
};

export class SwipeGesture {
	offset = 0;
	dragging = false;

	private origin: { x: number; y: number } | null = null;
	private axis: Axis = 'undecided';
	private pressTimer: ReturnType<typeof setTimeout> | undefined;
	private swipedAt = -Infinity;
	private suppressNextClick = false;
	private suppressTimer: ReturnType<typeof setTimeout> | undefined;

	constructor(private readonly options: SwipeGestureOptions) {}

	start(event: Pick<PointerEvent, 'clientX' | 'clientY' | 'pointerType' | 'button'>) {
		if (this.options.isDisabled() || (event.pointerType === 'mouse' && event.button !== 0)) return;
		this.origin = { x: event.clientX, y: event.clientY };
		this.axis = 'undecided';
		this.suppressNextClick = false;
		clearTimeout(this.suppressTimer);
		clearTimeout(this.pressTimer);
		if (this.options.menuAction()) {
			this.pressTimer = setTimeout(() => {
				if (this.axis !== 'undecided') return;
				this.origin = null;
				this.suppressNextClick = true;
				this.options.menuAction()?.();
			}, LONG_PRESS_MS);
		}
	}

	move(event: Pick<PointerEvent, 'clientX' | 'clientY' | 'pointerId'>) {
		if (!this.origin) return;
		const dx = event.clientX - this.origin.x;
		if (this.axis === 'undecided') {
			this.axis = decideAxis(dx, event.clientY - this.origin.y);
			if (this.axis === 'vertical') return this.reset();
			if (this.axis === 'horizontal') {
				clearTimeout(this.pressTimer);
				this.dragging = true;
				this.options.capturePointer(event.pointerId);
			}
		}
		if (this.axis === 'horizontal') {
			this.offset = pull(dx, this.options.canSwipeRight(), this.options.canSwipeLeft());
		}
	}

	end() {
		clearTimeout(this.pressTimer);
		const action = this.axis === 'horizontal' ? settle(this.offset) : null;
		if (this.axis === 'horizontal') this.swipedAt = performance.now();
		this.reset();
		this.releaseLongPress();
		if (action === 'leading') this.options.leadingAction()?.();
		if (action === 'trailing') this.options.trailingAction()?.();
	}

	cancel() {
		this.reset();
		this.releaseLongPress();
	}

	swallowClick(event: Pick<MouseEvent, 'preventDefault' | 'stopPropagation'>) {
		const afterSwipe = performance.now() - this.swipedAt <= CLICK_GUARD_MS;
		if (!afterSwipe && !this.suppressNextClick) return;
		this.suppressNextClick = false;
		event.preventDefault();
		event.stopPropagation();
	}

	openMenu(event: Pick<Event, 'preventDefault'>) {
		const menu = this.options.menuAction();
		if (!menu) return;
		event.preventDefault();
		menu();
	}

	private reset() {
		clearTimeout(this.pressTimer);
		this.origin = null;
		this.axis = 'undecided';
		this.dragging = false;
		this.offset = 0;
	}

	private releaseLongPress() {
		clearTimeout(this.suppressTimer);
		if (this.suppressNextClick) {
			this.suppressTimer = setTimeout(() => (this.suppressNextClick = false), CLICK_GUARD_MS);
		}
	}
}
