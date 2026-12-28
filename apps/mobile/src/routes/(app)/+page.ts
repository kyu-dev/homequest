import { api, load as fetchData } from '#lib/api/client.ts';

export const load = async () => {
	const [day, { reward }] = await Promise.all([
		fetchData(() => api.tasks.today.$get()),
		fetchData(() => api.rewards.pinned.$get())
	]);
	return { ...day, pinnedReward: reward };
};
