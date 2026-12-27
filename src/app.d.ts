import type { Household, Member } from '#lib/server/db/schema.ts';

declare global {
	namespace App {
		interface Locals {
			household: Household | null;
			member: Member | null;
		}
		interface Error {
			message: string;
		}
	}
}

export {};
