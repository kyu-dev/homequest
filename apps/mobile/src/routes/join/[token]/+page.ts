import { redirect } from '@sveltejs/kit';
import { api, send } from '#lib/api/client.ts';
import { readToken } from '#lib/api/session.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params, parent }) => {
	const [{ invite }, { mascot }] = await Promise.all([
		send(api.invites[':token'].$get({ param: { token: params.token } })),
		parent()
	]);
	if (invite?.alreadyYours) redirect(307, '/');
	const signedIn = Boolean(await readToken());
	return { invite, signedIn, mascot: invite && !invite.connectedAs ? invite.memberMascot : mascot };
};
