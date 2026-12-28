import { redirect } from '@sveltejs/kit';
import { hasSession } from '#lib/api/client.ts';

export const load = async () => {
	if (await hasSession()) redirect(307, '/');
};
