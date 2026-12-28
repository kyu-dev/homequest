import type { HandleClientError } from '@sveltejs/kit/hooks';
import { describeFailure } from '#lib/errors.ts';

export const handleError: HandleClientError = ({ kind, error }) => {
	if (kind === 'app') return;
	if (kind === 'framework') return { message: 'La page a peut-être été supprimée ou rangée ailleurs.' };
	console.error(error);
	return { message: describeFailure(error) };
};
