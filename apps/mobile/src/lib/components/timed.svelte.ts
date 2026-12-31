export function createTimed<T>(durationMs: number) {
	let current = $state<T | null>(null);
	let timer: ReturnType<typeof setTimeout> | undefined;

	function clear() {
		clearTimeout(timer);
		current = null;
	}

	$effect(() => () => clearTimeout(timer));

	return {
		get current() {
			return current;
		},
		show(value: T) {
			clear();
			current = value;
			timer = setTimeout(clear, durationMs);
		},
		clear
	};
}

export type Timed<T> = ReturnType<typeof createTimed<T>>;
