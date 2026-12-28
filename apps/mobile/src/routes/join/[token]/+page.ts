import { api, send } from '#lib/api/client.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params, parent }) => {
	const [{ invite }, { mascot }] = await Promise.all([
		send(api.auth.invites[':token'].$get({ param: { token: params.token } })),
		parent()
	]);
	return { invite, mascot: invite && !invite.connectedAs ? invite.memberMascot : mascot };
};
