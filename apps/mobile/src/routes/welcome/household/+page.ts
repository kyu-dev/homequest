import { redirect } from '@sveltejs/kit';
import { api, hasSession } from '#lib/api/client.ts';

export const load = async () => {
	if (!(await hasSession())) redirect(307, '/welcome');
	const response = await api.household.$get().catch(() => null);
	if (response?.ok) redirect(307, '/');
	if (response?.status === 401) redirect(307, '/welcome');
	return {};
};
