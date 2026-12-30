const DAY_MS = 86_400_000;

export function parseDate(date: string): Date {
	return new Date(`${date}T00:00:00Z`);
}

export function formatDate(date: Date): string {
	return date.toISOString().slice(0, 10);
}

export function isIsoDate(value: string): boolean {
	return /^\d{4}-\d{2}-\d{2}$/.test(value) && formatDate(parseDate(value)) === value;
}

export function addDays(date: string, days: number): string {
	return formatDate(new Date(parseDate(date).getTime() + days * DAY_MS));
}

export function addMonthsClamped(date: string, months: number): string {
	const source = parseDate(date);
	const day = source.getUTCDate();
	const target = new Date(Date.UTC(source.getUTCFullYear(), source.getUTCMonth() + months, 1));
	const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
	target.setUTCDate(Math.min(day, lastDay));
	return formatDate(target);
}

export function weekdayOf(date: string): number {
	return parseDate(date).getUTCDay();
}

export function daysBetween(from: string, to: string): number {
	return Math.round((parseDate(to).getTime() - parseDate(from).getTime()) / DAY_MS);
}

export function startOfWeek(date: string): string {
	const weekday = weekdayOf(date);
	return addDays(date, weekday === 0 ? -6 : 1 - weekday);
}
