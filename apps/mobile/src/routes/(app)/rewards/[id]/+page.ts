import { api, load as fetchData } from '#lib/api/client.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ params }) => fetchData(() => api.rewards[':id'].$get({ param: { id: params.id } }));
