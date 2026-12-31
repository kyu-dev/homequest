import type { AcceptInviteInput, HouseholdInput, SignInInput, SignUpInput } from '@homequest/domain';
import { api, checkSession, send } from './client.ts';

export async function signUp(input: SignUpInput) {
	await checkSession(await api.auth['sign-up'].email.$post({ json: input }));
}

export async function signIn(input: SignInInput) {
	await checkSession(await api.auth['sign-in'].email.$post({ json: input }));
}

export async function signOut() {
	await send(api.auth['sign-out'].$post());
}

export async function homeAfterAuth(): Promise<string> {
	const response = await api.household.$get().catch(() => null);
	if (response?.ok) return '/';
	if (response?.status === 403) return '/welcome/household';
	return '/welcome';
}

export async function createHousehold(household: HouseholdInput) {
	await send(api.household.$post({ json: household }));
}

export async function acceptInvite(token: string, input: AcceptInviteInput = {}) {
	await send(api.invites[':token'].accept.$post({ param: { token }, json: input }));
}
