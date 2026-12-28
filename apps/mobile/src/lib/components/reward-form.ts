import type { RewardInput } from '@homequest/domain';

export function readRewardForm(form: FormData): RewardInput {
	const field = (name: string) => String(form.get(name) ?? '');
	return {
		title: field('title'),
		description: field('description'),
		icon: field('icon'),
		costPoints: Number(field('costPoints'))
	};
}
