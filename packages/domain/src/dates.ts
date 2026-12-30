const DAY_MS = 86_400_000;

export const WEEKDAY_SHORT_LABELS = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];

function parseDate(date: string): Date {
	return new Date(`${date}T00:00:00Z`);
}

function formatDate(date: Date): string {
	return date.toISOString().slice(0, 10);
}

export function todayIn(timezone: string, now = new Date()): string {
	try {
		return new Intl.DateTimeFormat('en-CA', {
			timeZone: timezone,
			year: 'numeric',
			month: '2-digit',
			day: '2-digit'
		}).format(now);
	} catch {
		return formatDate(now);
	}
}

export function isValidTimezone(timezone: string): boolean {
	try {
		new Intl.DateTimeFormat('en-CA', { timeZone: timezone });
		return true;
	} catch {
		return false;
	}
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

export function formatDayLabel(date: string, today: string): string {
	const diff = daysBetween(today, date);
	if (diff === 0) return 'Aujourd’hui';
	if (diff === -1) return 'Hier';
	if (diff === 1) return 'Demain';
	return new Intl.DateTimeFormat('fr-FR', {
		weekday: 'long',
		day: 'numeric',
		month: 'long',
		timeZone: 'UTC'
	}).format(parseDate(date));
}

export function formatDueLabel(date: string, today: string): string {
	const diff = daysBetween(today, date);
	if (diff < -1) return `En retard de ${-diff} jours`;
	if (diff === -1) return 'Prévue hier';
	if (diff === 0) return 'Aujourd’hui';
	if (diff === 1) return 'Demain';
	if (diff < 7) return `Dans ${diff} jours`;
	return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(parseDate(date));
}

export function formatTime(date: Date, timezone: string): string {
	return new Intl.DateTimeFormat('fr-FR', {
		hour: '2-digit',
		minute: '2-digit',
		timeZone: timezone
	}).format(date);
}

function offsetAt(ms: number, timezone: string): number {
	const parts = new Intl.DateTimeFormat('en-US', {
		timeZone: timezone,
		hourCycle: 'h23',
		year: 'numeric',
		month: 'numeric',
		day: 'numeric',
		hour: 'numeric',
		minute: 'numeric',
		second: 'numeric'
	}).formatToParts(ms);
	const value = (type: string) => Number(parts.find((part) => part.type === type)?.value);
	const asUtc = Date.UTC(
		value('year'),
		value('month') - 1,
		value('day'),
		value('hour'),
		value('minute'),
		value('second')
	);
	return asUtc - Math.floor(ms / 1000) * 1000;
}

export function zonedTimeToMs(day: string, time: string, timezone: string): number {
	const [year = 0, month = 1, date = 1] = day.split('-').map(Number);
	const [hour = 0, minute = 0] = time.split(':').map(Number);
	const wall = Date.UTC(year, month - 1, date, hour, minute);
	return wall - offsetAt(wall - offsetAt(wall, timezone), timezone);
}

export function formatUntil(end: Date, today: string, timezone: string): string {
	const time = formatTime(end, timezone);
	const diff = daysBetween(today, todayIn(timezone, end));
	if (diff <= 0) return time;
	if (diff === 1) return `demain, ${time}`;
	const day = new Intl.DateTimeFormat('fr-FR', {
		weekday: 'short',
		day: 'numeric',
		month: 'short',
		timeZone: timezone
	}).format(end);
	return `${day}, ${time}`;
}
