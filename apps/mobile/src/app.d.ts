import type { MascotName } from '@homequest/domain';

declare global {
	namespace App {
		interface PageData {
			mascot: MascotName;
		}
	}
}

export {};
