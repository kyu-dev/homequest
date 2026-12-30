import { api, load as fetchData } from '#lib/api/client.ts';

export const load = async () => {
	const [pot, { boosts }] = await Promise.all([
		fetchData(() => api.rewards.$get()),
		fetchData(() => api.boosts.$get())
	]);
	return { ...pot, boosts };
};
