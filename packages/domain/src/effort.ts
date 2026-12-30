export const EFFORT_LEVELS = [
	{ value: 'quick', label: 'Rapide', points: 5 },
	{ value: 'medium', label: 'Moyen', points: 10 },
	{ value: 'long', label: 'Long', points: 20 },
	{ value: 'heavy', label: 'Grosse corvée', points: 30 }
] as const;

export type EffortLevel = (typeof EFFORT_LEVELS)[number]['value'];
type Effort = (typeof EFFORT_LEVELS)[number];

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
