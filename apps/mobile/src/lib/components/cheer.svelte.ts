const CHEER_MS = 2600;

export function createCheer() {
	let cheering = $state(false);
	let timer: ReturnType<typeof setTimeout> | undefined;

	$effect(() => () => clearTimeout(timer));

	return {
		get active() {
			return cheering;
		},
		start() {
			cheering = true;
			clearTimeout(timer);
			timer = setTimeout(() => (cheering = false), CHEER_MS);
		},
		stop() {
			clearTimeout(timer);
			cheering = false;
		}
	};
}

export type Cheer = ReturnType<typeof createCheer>;
