import { daysBetween, parseDate } from './calendar.ts';
import { todayIn } from './timezone.ts';

export const WEEKDAY_SHORT_LABELS = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];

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
