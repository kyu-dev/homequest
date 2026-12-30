import { joinNames } from '@homequest/domain';
import type { ItemIconName } from '#lib/brand/icons/objects.ts';
import type { MascotMood } from '#lib/brand/mascots/types.ts';

export type PlannedTask = {
	id: string;
	title: string;
	icon: ItemIconName;
	nextDueOn: string;
	recurring: boolean;
	recurrenceLabel: string;
	shared: boolean;
	lastCompletionId: string | null;
	boostMultiplier: number;
	boostedPoints: number;
};

export type Completion = {
	id: string;
	title: string;
	icon: ItemIconName;
	pointsAwarded: number;
	completedAt: string;
	multiplier: number;
	participantNames: string[];
	undoable: boolean;
};

export function canSkipTask(task: Pick<PlannedTask, 'recurring' | 'nextDueOn'>, today: string): boolean {
	return task.recurring && task.nextDueOn <= today;
}

export function mascotMood({
	cheering,
	overdueCount,
	todoCount,
	doneCount
}: {
	cheering: boolean;
	overdueCount: number;
	todoCount: number;
	doneCount: number;
}): MascotMood {
	if (cheering) return 'cheer';
	if (overdueCount > 0) return 'nudge';
	if (todoCount === 0 && doneCount > 0) return 'sleep';
	return 'happy';
}

export function todayHeadline({ todoCount, doneCount }: { todoCount: number; doneCount: number }): string {
	if (todoCount > 0) return `Encore ${todoCount} aujourd’hui`;
	if (doneCount > 0) return 'Tout est fait';
	return 'Rien de prévu aujourd’hui';
}

export function completionCredit(participantNames: string[]): string {
	return participantNames.length > 0 ? joinNames(participantNames) : 'Ancien membre';
}
