import { formatUntil, type Boost } from '@homequest/domain';

export function boostDetail(boost: Pick<Boost, 'room' | 'endsAt'>, today: string, timezone: string): string {
	return `${boost.room ?? 'Toute la maison'}, jusqu’à ${formatUntil(new Date(boost.endsAt), today, timezone)}`;
}
