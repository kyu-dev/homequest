import type { MascotName } from '@homequest/domain';
import type { Platform } from '#lib/native/platform.ts';

declare global {
	interface ImportMetaEnv {
		readonly VITE_API_ORIGIN?: string;
	}

	namespace App {
		interface PageData {
			mascot: MascotName;
			platform: Platform;
		}
		interface Error {
			message: string;
		}
	}
}

export {};
