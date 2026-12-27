export const MEMBER_COLORS = ['#58A57B', '#F28C6B', '#F4B942', '#7FA7D9', '#B58BD6', '#E87FA4'];

export const AVATAR_EMOJIS = ['🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐸', '🐰', '🐱', '🐶', '🦄', '🐙'];

export const ROOMS = ['Cuisine', 'Salle de bain', 'Toilettes', 'Chambre', 'Salon', 'Entrée', 'Linge', 'Extérieur', 'Autre'];

export const TASK_EMOJIS = ['🍽️', '🚽', '🛏️', '🧹', '🧺', '🗑️', '🪴', '🧽', '🛁', '🪟', '🍳', '🐾'];

export const REWARD_EMOJIS = ['🍕', '🎬', '💆', '🍣', '🎮', '🌮', '🍰', '🏖️', '🛍️', '☕', '🎁', '🍷'];

export const QUEST_EMOJIS = ['🏆', '⚔️', '🗺️', '🎯', '💎', '🚀', '🌟', '🧭'];

export type TaskSuggestion = {
	title: string;
	room: string;
	iconEmoji: string;
	points: number;
	recurrenceType: 'every_n_days' | 'weekly_days';
	recurrenceInterval: number;
	recurrenceDays: number[];
};

export const TASK_SUGGESTIONS: TaskSuggestion[] = [
	{ title: 'Vaisselle', room: 'Cuisine', iconEmoji: '🍽️', points: 10, recurrenceType: 'every_n_days', recurrenceInterval: 1, recurrenceDays: [] },
	{ title: 'Nettoyer les toilettes', room: 'Toilettes', iconEmoji: '🚽', points: 20, recurrenceType: 'weekly_days', recurrenceInterval: 1, recurrenceDays: [6] },
	{ title: 'Ranger la chambre', room: 'Chambre', iconEmoji: '🛏️', points: 15, recurrenceType: 'every_n_days', recurrenceInterval: 3, recurrenceDays: [] },
	{ title: 'Aspirateur', room: 'Salon', iconEmoji: '🧹', points: 20, recurrenceType: 'weekly_days', recurrenceInterval: 1, recurrenceDays: [3, 0] },
	{ title: 'Lessive', room: 'Linge', iconEmoji: '🧺', points: 15, recurrenceType: 'every_n_days', recurrenceInterval: 4, recurrenceDays: [] },
	{ title: 'Sortir les poubelles', room: 'Cuisine', iconEmoji: '🗑️', points: 5, recurrenceType: 'weekly_days', recurrenceInterval: 1, recurrenceDays: [1, 4] },
	{ title: 'Arroser les plantes', room: 'Salon', iconEmoji: '🪴', points: 5, recurrenceType: 'every_n_days', recurrenceInterval: 3, recurrenceDays: [] }
];
