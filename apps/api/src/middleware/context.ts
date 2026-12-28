import type { Auth } from '../lib/auth.ts';
import type { Bindings } from '../lib/bindings.ts';
import type { Db } from '../lib/db/index.ts';
import type { Household, Member } from '../lib/db/schema.ts';

export type AccessUser = { id: string; name: string; email: string };
export type Access = { user: AccessUser; household: Household | null; member: Member | null };

export type AppEnv = { Bindings: Bindings; Variables: { db: Db; auth: Auth; access: Access | null } };
export type SessionEnv = { Bindings: Bindings; Variables: AppEnv['Variables'] & { user: AccessUser } };
export type HouseholdEnv = {
	Bindings: Bindings;
	Variables: AppEnv['Variables'] & { household: Household; member: Member };
};
