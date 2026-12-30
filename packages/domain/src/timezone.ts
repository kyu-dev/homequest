import { formatDate } from './calendar.ts';

export function dayIn(timezone: string, instant: Date): string {
	try {
		return new Intl.DateTimeFormat('en-CA', {
			timeZone: timezone,
			year: 'numeric',
			month: '2-digit',
			day: '2-digit'
		}).format(instant);
	} catch {
		return formatDate(instant);
	}
}

export function todayIn(timezone: string): string {
	return dayIn(timezone, new Date());
}

export function isValidTimezone(timezone: string): boolean {
	try {
		new Intl.DateTimeFormat('en-CA', { timeZone: timezone });
		return true;
	} catch {
		return false;
	}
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
	const [year, month, date] = day.split('-');
	const [hour, minute] = time.split(':');
	const wall = Date.UTC(Number(year), Number(month) - 1, Number(date), Number(hour), Number(minute));
	return wall - offsetAt(wall - offsetAt(wall, timezone), timezone);
}
