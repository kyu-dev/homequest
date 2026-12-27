import type { MascotName } from '#lib/brand/mascots/types.ts';
import type { Household, Member } from '#lib/server/db/schema.ts';
import type { Platform } from '#lib/server/look.ts';

declare global {
	namespace App {
		interface Locals {
			household: Household | null;
			member: Member | null;
			passkeyId: string | null;
			mascot: MascotName;
		}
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
