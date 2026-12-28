import { redirect } from '@sveltejs/kit';
import { api, load as fetchData } from '#lib/api/client.ts';

export const load = async () => {
	const { isSignedIn, ...household } = await fetchData(() => api.auth.profiles.$get());
	if (isSignedIn) redirect(307, '/');
	return household;
};
