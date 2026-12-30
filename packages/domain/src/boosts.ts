export const MIN_MULTIPLIER = 2;
export const MAX_MULTIPLIER = 5;
export const MAX_BOOST_MS = 7 * 24 * 60 * 60 * 1000;

export type Boost = {
	id: string;
	title: string;
	icon: string;
	multiplier: number;
	room: string | null;
	endsAt: number;
};

export function isBoostActive(boost: Pick<Boost, 'endsAt'>, now: number): boolean {
	return boost.endsAt > now;
}

export function pickBoost(boosts: Boost[], room: string, now: number): Boost | null {
	const matching = boosts.filter((boost) => isBoostActive(boost, now) && (boost.room === null || boost.room === room));
	return matching.reduce<Boost | null>(
		(best, boost) =>
			!best ||
			boost.multiplier > best.multiplier ||
			(boost.multiplier === best.multiplier && boost.endsAt < best.endsAt)
				? boost
				: best,
		null
	);
}

export function boostedPoints(points: number, boost: Pick<Boost, 'multiplier'> | null): number {
	return points * (boost?.multiplier ?? 1);
}
