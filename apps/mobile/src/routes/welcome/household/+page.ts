import { redirect } from '@sveltejs/kit';
import { api } from '#lib/api/client.ts';
import { readToken } from '#lib/api/session.ts';

export const load = async () => {
	if (!(await readToken())) redirect(307, '/welcome');
	const response = await api.household.$get().catch(() => null);
	if (response?.ok) redirect(307, '/');
	if (response?.status === 401) redirect(307, '/welcome');
	return {};
};
