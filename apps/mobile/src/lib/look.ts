import { DEFAULT_MASCOT, isMascotName, type MascotName } from '@homequest/domain';

const KEY = 'hq_mascot';

export function readLook(): MascotName {
	const stored = localStorage.getItem(KEY);
	return isMascotName(stored) ? stored : DEFAULT_MASCOT;
}

export function applyLook(mascot: MascotName) {
	document.documentElement.dataset.mascot = mascot;
	localStorage.setItem(KEY, mascot);
}
