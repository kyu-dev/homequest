export const objectNames = [
	'flame',
	'spark',
	'heart',
	'trophy',
	'gift',
	'dishes',
	'pot',
	'bath',
	'toilet',
	'bed',
	'sofa',
	'key',
	'laundry',
	'plant',
	'trash',
	'broom',
	'spray',
	'groceries',
	'pizza',
	'popcorn',
	'suitcase',
	'gamepad',
	'coffee',
	'cake',
	'paw',
	'moon',
	'house',
	'shower',
	'fridge',
	'computer',
	'car',
	'tree',
	'bucket',
	'vacuum',
	'sponge',
	'window',
	'iron',
	'shirt',
	'cutlery',
	'oven',
	'watering',
	'cat',
	'dog',
	'fish',
	'bone',
	'cart',
	'apple',
	'hammer',
	'wrench',
	'bulb',
	'paint',
	'mail',
	'document',
	'coin',
	'calendar',
	'box',
	'bottle',
	'diaper',
	'onesie',
	'pacifier',
	'stroller',
	'teddy',
	'blocks',
	'schoolbag',
	'pencil',
	'book'
] as const;

export type ObjectName = (typeof objectNames)[number];

const emojiObjects: Record<string, ObjectName> = {
	'🍽️': 'dishes',
	'🚽': 'toilet',
	'🛏️': 'bed',
	'🧹': 'broom',
	'🧺': 'laundry',
	'🗑️': 'trash',
	'🪴': 'plant',
	'🧽': 'spray',
	'🛁': 'bath',
	'🍳': 'pot',
	'🐾': 'paw',
	'🍕': 'pizza',
	'🎬': 'popcorn',
	'💆': 'heart',
	'🎮': 'gamepad',
	'🍰': 'cake',
	'🏖️': 'suitcase',
	'🛍️': 'groceries',
	'☕': 'coffee',
	'🎁': 'gift',
	'🏆': 'trophy',
	'🌟': 'spark'
};

function isObjectName(value: string): value is ObjectName {
	return (objectNames as readonly string[]).includes(value);
}

export function toObjectName(icon: string): ObjectName | null {
	return isObjectName(icon) ? icon : (emojiObjects[icon] ?? null);
}

export function isIcon(value: string): boolean {
	if (toObjectName(value)) return true;
	const graphemes = [...new Intl.Segmenter('fr', { granularity: 'grapheme' }).segment(value)];
	return graphemes.length === 1 && !/^[\p{L}\p{N}\p{P}\s]$/u.test(value);
}
