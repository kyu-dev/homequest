import { redirect } from '@sveltejs/kit';
import { readToken } from '#lib/api/session.ts';

export const load = async () => {
	if (await readToken()) redirect(307, '/');
};
