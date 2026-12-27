export type TaskCardData = {
	id: string;
	title: string;
	room: string;
	iconEmoji: string;
	points: number;
	nextDueOn: string;
	recurrenceLabel: string;
};

export type CompletedTask = { completionId: string; points: number; title: string };
