import { api, load as fetchData } from '#lib/api/client.ts';

export const load = async () => {
	const [home, { devices }] = await Promise.all([
		fetchData(() => api.household.$get()),
		fetchData(() => api.auth.account.devices.$get())
	]);
	return { ...home, mascot: home.member.mascot, devicesToReview: devices };
};
