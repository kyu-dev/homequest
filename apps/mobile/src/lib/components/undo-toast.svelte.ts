const TOAST_DURATION_MS = 6000;

export type Undoable = { text: string; undo: () => void };

export function createUndoToast() {
	let current = $state<Undoable | null>(null);
	let timer: ReturnType<typeof setTimeout> | undefined;

	$effect(() => () => clearTimeout(timer));

	return {
		get current() {
			return current;
		},
		show(toast: Undoable) {
			current = toast;
			clearTimeout(timer);
			timer = setTimeout(() => (current = null), TOAST_DURATION_MS);
		},
		dismiss() {
			clearTimeout(timer);
			current = null;
		}
	};
}

export type UndoToast = ReturnType<typeof createUndoToast>;
