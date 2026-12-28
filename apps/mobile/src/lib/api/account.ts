import type { AcceptInviteInput, HouseholdInput, SignInInput, SignUpInput } from '@homequest/domain';
import { isNative } from '#lib/native/platform.ts';
import { api, rememberSession, send } from './client.ts';
import { forgetToken } from './session.ts';

export async function signUp(input: SignUpInput) {
	await rememberSession(await api.auth['sign-up'].email.$post({ json: input }));
}

export async function signIn(input: SignInInput) {
	await rememberSession(await api.auth['sign-in'].email.$post({ json: input }));
}

export async function signOut() {
	const out = send(api.auth['sign-out'].$post());
	await (isNative ? out.catch(() => undefined) : out);
	await forgetToken();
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
