import type { MascotName } from '@homequest/domain';

declare global {
	interface ImportMetaEnv {
		readonly VITE_API_ORIGIN?: string;
	}

	namespace App {
		interface PageData {
			mascot: MascotName;
		}
		interface Error {
			message: string;
		}
	}
}

export {};
