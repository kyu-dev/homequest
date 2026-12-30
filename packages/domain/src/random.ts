export type Random = () => number;

export function randomIndex(length: number, random: Random): number {
	return Math.floor(random() * length);
}

export function pickOne<T>(options: readonly T[], random: Random): T {
	return options[randomIndex(options.length, random)]!;
}
