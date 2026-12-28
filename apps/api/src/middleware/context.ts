import type { Bindings } from '../lib/bindings.ts';
import type { Db } from '../lib/db/index.ts';
import type { Household, Member } from '../lib/db/schema.ts';
import type { Access } from '../lib/session.ts';

export type AppEnv = { Bindings: Bindings; Variables: { db: Db; access: Access | null } };
export type HouseholdEnv = { Bindings: Bindings; Variables: AppEnv['Variables'] & { household: Household } };
export type MemberEnv = {
	Bindings: Bindings;
	Variables: HouseholdEnv['Variables'] & { member: Member; passkeyId: string | null };
};
