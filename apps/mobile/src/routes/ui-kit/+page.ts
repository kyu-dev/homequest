import { error } from '@sveltejs/kit';

const loadBoard = import.meta.env.DEV ? () => import('../../ui-kit/Board.svelte') : null;

export const load = async () => {
	if (!loadBoard) error(404, 'Introuvable');
	return { Board: (await loadBoard()).default };
};
