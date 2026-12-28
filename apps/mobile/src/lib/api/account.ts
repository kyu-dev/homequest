import type { HouseholdInput, JoinProfileInput, PasskeyRequest } from '@homequest/domain';
import { createPasskey, usePasskey } from '#lib/native/passkey.ts';
import { api, send } from './client.ts';
import { saveToken } from './session.ts';

async function register(request: PasskeyRequest) {
	const reply = await send(api.auth.passkey.$post({ json: request }));
	if (reply.kind !== 'registration') throw new TypeError('Unexpected passkey options');
	return { ceremony: reply.ceremony, credential: await createPasskey(reply.options) };
}

export async function enter() {
	const reply = await send(api.auth.passkey.$post({ json: { purpose: 'enter' } }));
	if (reply.kind !== 'authentication') throw new TypeError('Unexpected passkey options');
	const credential = await usePasskey(reply.options);
	const { token } = await send(api.auth.session.$post({ json: { ceremony: reply.ceremony, credential } }));
	await saveToken(token);
}

export async function createHousehold(household: HouseholdInput) {
	const registration = await register({ purpose: 'create', household });
	const { token } = await send(api.auth.households.$post({ json: { ...registration, household } }));
	await saveToken(token);
}

export async function acceptInvite(inviteToken: string, profile: JoinProfileInput | undefined) {
	const registration = await register({ purpose: 'join', token: inviteToken, profile });
	const { token } = await send(
		api.auth.invites[':token'].accept.$post({ param: { token: inviteToken }, json: { ...registration, profile } })
	);
	await saveToken(token);
}

export async function protectAccount() {
	const { token } = await send(api.auth.account.protect.$post({ json: await register({ purpose: 'protect' }) }));
	await saveToken(token);
}

export async function enterWithPassphrase(householdName: string, passphrase: string) {
	const { token } = await send(api.auth.session.passphrase.$post({ json: { householdName, passphrase } }));
	await saveToken(token);
}

export async function openProfile(id: string) {
	const { token } = await send(api.auth.profiles[':id'].$post({ param: { id } }));
	await saveToken(token);
}
