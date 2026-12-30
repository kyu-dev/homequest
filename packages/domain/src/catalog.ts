import type { ObjectName } from './icons.ts';
import type { Recurrence } from './recurrence.ts';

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

export const TASK_ICONS: ObjectName[] = [
	'broom',
	'dishes',
	'laundry',
	'trash',
	'bed',
	'toilet',
	'bath',
	'pot',
	'spray',
	'plant',
	'groceries',
	'paw',
	'sofa',
	'key',
	'house'
];

export const REWARD_ICONS: ObjectName[] = [
	'gift',
	'pizza',
	'popcorn',
	'cake',
	'coffee',
	'gamepad',
	'suitcase',
	'bath',
	'groceries',
	'heart',
	'moon',
	'spark'
];

export const QUEST_ICONS: ObjectName[] = [
	'trophy',
	'flame',
	'laundry',
	'dishes',
	'broom',
	'trash',
	'plant',
	'house',
	'heart',
	'spark'
];

export type TaskSuggestion = { title: string; room: string; icon: ObjectName; points: number; recurrence: Recurrence };

export const TASK_SUGGESTIONS: TaskSuggestion[] = [
	{
		title: 'Vaisselle',
		room: 'Cuisine',
		icon: 'dishes',
		points: 10,
		recurrence: { type: 'every_n_days', interval: 1 }
	},
	{
		title: 'Nettoyer les toilettes',
		room: 'Toilettes',
		icon: 'toilet',
		points: 20,
		recurrence: { type: 'weekly_days', days: [6] }
	},
	{
		title: 'Ranger la chambre',
		room: 'Chambre',
		icon: 'bed',
		points: 20,
		recurrence: { type: 'every_n_days', interval: 3 }
	},
	{ title: 'Aspirateur', room: 'Salon', icon: 'broom', points: 20, recurrence: { type: 'weekly_days', days: [0, 3] } },
	{ title: 'Lessive', room: 'Linge', icon: 'laundry', points: 20, recurrence: { type: 'every_n_days', interval: 4 } },
	{
		title: 'Sortir les poubelles',
		room: 'Cuisine',
		icon: 'trash',
		points: 5,
		recurrence: { type: 'weekly_days', days: [1, 4] }
	},
	{
		title: 'Arroser les plantes',
		room: 'Salon',
		icon: 'plant',
		points: 5,
		recurrence: { type: 'every_n_days', interval: 3 }
	}
];
