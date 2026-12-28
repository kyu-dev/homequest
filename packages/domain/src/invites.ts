export type InviteDetails = {
	memberName: string;
	householdName: string;
	creatorName: string | null;
	isNewDevice: boolean;
};

export function inviteHeadline({ memberName, householdName, creatorName, isNewDevice }: InviteDetails): string {
	if (isNewDevice) return `Te revoilà, ${memberName}`;
	return creatorName ? `${creatorName} t’attend dans « ${householdName} »` : `Bienvenue dans « ${householdName} »`;
}
