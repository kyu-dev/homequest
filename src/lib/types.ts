export type TaskCardData = {
	id: string;
	title: string;
	room: string;
	icon: string;
	points: number;
	nextDueOn: string;
	recurrenceLabel: string;
};

export type CompletedTask = { completionId: string; points: number; title: string };
