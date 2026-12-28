export type InviteDetails = {
	memberName: string;
	householdName: string;
	creatorName: string | null;
};

export function inviteHeadline({ householdName, creatorName }: InviteDetails): string {
	return creatorName ? `${creatorName} t’attend dans « ${householdName} »` : `Bienvenue dans « ${householdName} »`;
}

export function inviteTokenFrom(value: string): string | null {
	const trimmed = value.trim();
	if (!trimmed) return null;
	const match = trimmed.match(/\/join\/([^/?#]+)/);
	const token = match?.[1] ?? trimmed;
	return /^[A-Za-z0-9_-]{1,100}$/.test(token) ? token : null;
}
