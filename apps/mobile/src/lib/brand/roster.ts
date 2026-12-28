import type { MascotMood, MascotName } from './mascots/types.ts';

export type RosterEntry = {
	name: MascotName;
	label: string;
	species: string;
	tagline: string;
	story: string;
	ties: { streak: string; pot: string; quests: string };
	lines: Record<MascotMood, string>;
};

export const roster: RosterEntry[] = [
	{
		name: 'tison',
		label: 'Tison',
		species: 'Dragon de foyer',
		tagline: 'Il garde la flamme.',
		story:
			'Sa mèche, c’est votre série : elle grandit chaque jour où la maison avance. Et comme tout dragon qui se respecte, il dort sur un trésor, votre cagnotte.',
		ties: { streak: 'Sa mèche en feu', pot: 'Son trésor', quests: 'Ses aventures' },
		lines: {
			happy: 'Prêts pour la mission du jour ?',
			cheer: 'Ça, c’est du feu !',
			nudge: 'Ma flamme baisse… On s’y met ?',
			love: 'Trésor débloqué. Régalez-vous.',
			sleep: 'Tout est fait. Je couve les braises.'
		}
	},
	{
		name: 'mousse',
		label: 'Mousse',
		species: 'Raton laveur',
		tagline: 'Laveur de métier.',
		story:
			'Le seul animal qui a une corvée dans son nom. Masqué, malin, toujours un peu de mousse sur la tête : avec lui, le ménage devient un coup monté à deux.',
		ties: { streak: 'Sa mousse qui gonfle', pot: 'Son butin', quests: 'Ses gros coups' },
		lines: {
			happy: 'Psst. J’ai un plan pour la vaisselle.',
			cheer: 'Ni vu ni connu, tout propre !',
			nudge: 'L’évier nous regarde…',
			love: 'Butin débloqué. On partage ?',
			sleep: 'Maison nickel. Je range le masque.'
		}
	},
	{
		name: 'bzou',
		label: 'Bzou',
		species: 'Abeille de la ruche',
		tagline: 'La ruche, c’est vous deux.',
		story:
			'Un bisou qui vole. Chaque tâche rapporte un peu de miel au pot commun, et ses antennes en cœur sentent tout de suite qui a besoin d’un coup de main.',
		ties: { streak: 'Ses jours de butinage', pot: 'Son pot de miel', quests: 'Ses grandes récoltes' },
		lines: {
			happy: 'On butine quoi aujourd’hui ?',
			cheer: 'Bzzzravo !',
			nudge: 'La ruche a besoin de vous.',
			love: 'Le pot est plein, à table !',
			sleep: 'Ruche au calme. Bonne nuit, bisous.'
		}
	},
	{
		name: 'octave',
		label: 'Octave',
		species: 'Poulpe à tout faire',
		tagline: 'Huit bras, zéro excuse.',
		story:
			'Chef d’orchestre de la maison, gants jaunes toujours enfilés. Il jongle avec huit corvées à la fois et vous rappelle qu’à deux, vous avez déjà quatre bras.',
		ties: { streak: 'Son tempo', pot: 'Son coffre', quests: 'Ses grands concerts' },
		lines: {
			happy: 'Gants enfilés. On commence par quoi ?',
			cheer: 'Tope là ! Et encore sept fois.',
			nudge: 'J’ai huit bras, pas seize…',
			love: 'Débloqué ! Câlin collectif.',
			sleep: 'Fin de la partition. Repos.'
		}
	},
	{
		name: 'piou',
		label: 'Piou',
		species: 'Inséparable',
		tagline: 'Fait pour vivre à deux.',
		story:
			'L’inséparable est un petit perroquet qui passe sa vie en couple. Son visage en cœur dit tout : on fait son nid ensemble, une brindille à la fois.',
		ties: { streak: 'Ses jours de vol', pot: 'Son nid', quests: 'Ses migrations' },
		lines: {
			happy: 'Piou ! Quoi de neuf au nid ?',
			cheer: 'Vous volez, là !',
			nudge: 'Le nid se froisse un peu…',
			love: 'Cadeau au nid ! Pour vous deux.',
			sleep: 'Nid tout doux. Dodo côte à côte.'
		}
	}
];

export function findMascot(name: MascotName): RosterEntry {
	const entry = roster.find((candidate) => candidate.name === name);
	if (!entry) throw new RangeError(`Unknown mascot: ${name}`);
	return entry;
}
