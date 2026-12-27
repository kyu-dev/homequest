import type { ObjectName } from './brand/icons/objects.ts';

export const MEMBER_COLORS = ['#58A57B', '#F28C6B', '#F4B942', '#7FA7D9', '#B58BD6', '#E87FA4'];

export const MAX_MEMBERS = 6;

export const ROOM_ICONS: Record<string, ObjectName> = {
	Cuisine: 'pot',
	'Salle de bain': 'bath',
	Toilettes: 'toilet',
	Chambre: 'bed',
	Salon: 'sofa',
	Entrée: 'key',
	Linge: 'laundry',
	Extérieur: 'plant',
	Autre: 'house'
};

export const ROOMS = Object.keys(ROOM_ICONS);

export const TASK_ICONS: ObjectName[] = ['broom', 'dishes', 'laundry', 'trash', 'bed', 'toilet', 'bath', 'pot', 'spray', 'plant', 'groceries', 'paw', 'sofa', 'key', 'house'];

export const REWARD_ICONS: ObjectName[] = ['gift', 'pizza', 'popcorn', 'cake', 'coffee', 'gamepad', 'suitcase', 'bath', 'groceries', 'heart', 'moon', 'spark'];

export const QUEST_ICONS: ObjectName[] = ['trophy', 'flame', 'laundry', 'dishes', 'broom', 'trash', 'plant', 'house', 'heart', 'spark'];

export type TaskSuggestion = {
	title: string;
	room: string;
	icon: ObjectName;
	points: number;
	recurrenceType: 'every_n_days' | 'weekly_days';
	recurrenceInterval: number;
	recurrenceDays: number[];
};

export const TASK_SUGGESTIONS: TaskSuggestion[] = [
	{ title: 'Vaisselle', room: 'Cuisine', icon: 'dishes', points: 10, recurrenceType: 'every_n_days', recurrenceInterval: 1, recurrenceDays: [] },
	{ title: 'Nettoyer les toilettes', room: 'Toilettes', icon: 'toilet', points: 20, recurrenceType: 'weekly_days', recurrenceInterval: 1, recurrenceDays: [6] },
	{ title: 'Ranger la chambre', room: 'Chambre', icon: 'bed', points: 15, recurrenceType: 'every_n_days', recurrenceInterval: 3, recurrenceDays: [] },
	{ title: 'Aspirateur', room: 'Salon', icon: 'broom', points: 20, recurrenceType: 'weekly_days', recurrenceInterval: 1, recurrenceDays: [3, 0] },
	{ title: 'Lessive', room: 'Linge', icon: 'laundry', points: 15, recurrenceType: 'every_n_days', recurrenceInterval: 4, recurrenceDays: [] },
	{ title: 'Sortir les poubelles', room: 'Cuisine', icon: 'trash', points: 5, recurrenceType: 'weekly_days', recurrenceInterval: 1, recurrenceDays: [1, 4] },
	{ title: 'Arroser les plantes', room: 'Salon', icon: 'plant', points: 5, recurrenceType: 'every_n_days', recurrenceInterval: 3, recurrenceDays: [] }
];
