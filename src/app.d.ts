import type { MascotName } from '#lib/brand/mascots/types.ts';
import type { Household, Member } from '#lib/server/db/schema.ts';

declare global {
	namespace App {
		interface Locals {
			household: Household | null;
			member: Member | null;
			mascot: MascotName;
		}
		interface PageData {
			mascot: MascotName;
		}
		interface Error {
			message: string;
		}
	}
}

export {};
