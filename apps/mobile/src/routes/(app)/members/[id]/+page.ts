import { error, redirect } from '@sveltejs/kit';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params, parent }) => {
	const { member, members } = await parent();
	if (params.id === member.id) redirect(307, '/members/access');
	const person = members.find((candidate) => candidate.id === params.id);
	if (!person) error(404, 'Introuvable');
	return { person };
};
