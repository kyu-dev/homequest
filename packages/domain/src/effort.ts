export const EFFORT_LEVELS = [
	{ value: 'quick', label: 'Rapide', hint: 'Moins de 5 min', points: 5 },
	{ value: 'medium', label: 'Moyen', hint: 'Environ 15 min', points: 10 },
	{ value: 'long', label: 'Long', hint: '30 min et plus', points: 20 },
	{ value: 'heavy', label: 'Grosse corvée', hint: '1 h et plus', points: 30 }
] as const;

export type EffortLevel = (typeof EFFORT_LEVELS)[number]['value'];
export type Effort = (typeof EFFORT_LEVELS)[number];

export const EFFORT_POINTS = Object.fromEntries(EFFORT_LEVELS.map(({ value, points }) => [value, points])) as Record<
	EffortLevel,
	number
>;

export function isEffortPoints(points: number): boolean {
	return EFFORT_LEVELS.some((level) => level.points === points);
}

export function effortFromPoints(points: number): EffortLevel {
	let closest: Effort = EFFORT_LEVELS[0];
	for (const level of EFFORT_LEVELS) {
		if (Math.abs(level.points - points) <= Math.abs(closest.points - points)) closest = level;
	}
	return closest.value;
}
