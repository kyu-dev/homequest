export type Credit = { memberId: string | null; points: number };

type Completion = { points: number; shared: boolean; memberId: string | null };

export function creditShares({ points, shared, memberId }: Completion, householdMemberIds: string[]): Credit[] {
	if (!shared || householdMemberIds.length < 2) return [{ memberId, points }];
	const share = Math.floor(points / householdMemberIds.length);
	const remainder = points - share * householdMemberIds.length;
	const keeper = memberId && householdMemberIds.includes(memberId) ? memberId : householdMemberIds[0];
	return householdMemberIds.map((id) => ({ memberId: id, points: share + (id === keeper ? remainder : 0) }));
}

export function joinNames(names: string[]): string {
	const last = names.at(-1);
	if (!last || names.length === 1) return last ?? '';
	return `${names.slice(0, -1).join(', ')} et ${last}`;
}

export function participantNames(
	{ shared, memberName }: { shared: boolean; memberName: string | null },
	householdNames: string[]
): string[] {
	if (shared) return householdNames;
	return memberName ? [memberName] : [];
}
