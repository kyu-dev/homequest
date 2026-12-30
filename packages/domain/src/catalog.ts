import type { ObjectName } from './icons.ts';
import type { Recurrence } from './recurrence.ts';

export const ROOM_ICONS: Record<string, ObjectName> = {
	Cuisine: 'pot',
	'Salle de bain': 'bath',
	Toilettes: 'toilet',
	Chambre: 'bed',
	Salon: 'sofa',
	Bureau: 'computer',
	Entrée: 'key',
	Linge: 'laundry',
	Garage: 'car',
	Extérieur: 'tree',
	Animaux: 'paw',
	Courses: 'cart',
	Bricolage: 'hammer',
	Administratif: 'document',
	Autre: 'house'
};

export const ROOMS = Object.keys(ROOM_ICONS);

export const TASK_ICON_GROUPS: { label: string; icons: ObjectName[] }[] = [
	{ label: 'Ménage', icons: ['broom', 'vacuum', 'bucket', 'sponge', 'spray', 'window', 'trash', 'box'] },
	{
		label: 'Pièces',
		icons: ['pot', 'fridge', 'oven', 'bath', 'shower', 'toilet', 'bed', 'sofa', 'computer', 'key', 'house']
	},
	{ label: 'Linge', icons: ['laundry', 'shirt', 'iron'] },
	{ label: 'Vaisselle', icons: ['dishes', 'cutlery', 'coffee'] },
	{
		label: 'Enfants',
		icons: ['bottle', 'diaper', 'onesie', 'pacifier', 'stroller', 'teddy', 'blocks', 'schoolbag', 'pencil', 'book']
	},
	{ label: 'Plantes', icons: ['plant', 'watering', 'tree'] },
	{ label: 'Animaux', icons: ['paw', 'cat', 'dog', 'fish', 'bone'] },
	{ label: 'Courses', icons: ['groceries', 'cart', 'apple'] },
	{ label: 'Bricolage', icons: ['hammer', 'wrench', 'bulb', 'paint', 'car'] },
	{ label: 'Administratif', icons: ['mail', 'document', 'coin', 'calendar'] }
];

export const TASK_ICONS: ObjectName[] = TASK_ICON_GROUPS.flatMap((group) => group.icons);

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
		icon: 'watering',
		points: 5,
		recurrence: { type: 'every_n_days', interval: 3 }
	},
	{ title: 'Serpillière', room: 'Cuisine', icon: 'bucket', points: 20, recurrence: { type: 'weekly_days', days: [6] } },
	{ title: 'Repasser', room: 'Linge', icon: 'iron', points: 20, recurrence: { type: 'weekly_days', days: [0] } },
	{
		title: 'Nourrir le chat',
		room: 'Animaux',
		icon: 'cat',
		points: 5,
		recurrence: { type: 'every_n_days', interval: 1 }
	},
	{
		title: 'Faire les courses',
		room: 'Courses',
		icon: 'cart',
		points: 20,
		recurrence: { type: 'weekly_days', days: [6] }
	},
	{
		title: 'Payer les factures',
		room: 'Administratif',
		icon: 'mail',
		points: 10,
		recurrence: { type: 'monthly', interval: 1 }
	}
];
