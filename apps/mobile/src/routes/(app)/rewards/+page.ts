import { api, load as fetchData } from '#lib/api/client.ts';

export const load = () => fetchData(() => api.rewards.$get());
