import { api, load as fetchData } from '#lib/api/client.ts';

export const load = async ({ url }) => {
	const home = await fetchData(() => api.household.$get());
	return { ...home, mascot: home.member.mascot, path: url.pathname };
};
