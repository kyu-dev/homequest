import { ellipse, heart, limb } from '../mascots/geometry.ts';

type Layer =
	| { d: string; fill: string; shade?: string; rim?: number; flat?: boolean }
	| { line: string; color: string; width: number };

export type ObjectDrawing = { layers: Layer[]; turn?: number };

const circle = (cx: number, cy: number, r: number) => ellipse(cx, cy, r, r);

function box(x: number, y: number, w: number, h: number, r: number) {
	return `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
}

const solid = (d: string, fill: string, shade: string, rim = 0.75): Layer => ({ d, fill, shade, rim });
const flat = (d: string, fill: string): Layer => ({ d, fill, flat: true });
const line = (path: string, color: string, width: number): Layer => ({ line: path, color, width });

const drawings = {
	flame: {
		layers: [
			solid('M33 3C36 14 49 20 51 36C53 51 43.5 61 32 61C20.5 61 11 52 12 38C12.5 31 16 27 18 20C21.5 23 23.5 27 24.5 31C29 24 33 14 33 3Z', '#FF7A2E', '#E4501A'),
			flat('M32.5 31C35 38 42 41 42 49C42 55.5 37.5 59 32 59C26 59 22 55 22 49C22 44 25 42 26 38C28 39 29 41 29.5 43C31.5 40 33 36 32.5 31Z', '#FFD044')
		]
	},
	spark: {
		layers: [
			solid('M32 4C29.4 4 28 5.8 27.2 9C24.3 20.2 20.2 24.3 9 27.2C5.8 28 4 29.4 4 32C4 34.6 5.8 36 9 36.8C20.2 39.7 24.3 43.8 27.2 55C28 58.2 29.4 60 32 60C34.6 60 36 58.2 36.8 55C39.7 43.8 43.8 39.7 55 36.8C58.2 36 60 34.6 60 32C60 29.4 58.2 28 55 27.2C43.8 24.3 39.7 20.2 36.8 9C36 5.8 34.6 4 32 4Z', '#FFC92E', '#F39C0C', 0.95)
		]
	},
	heart: { layers: [solid(heart(32, 33, 28), '#FF5C7A', '#DD3560', 0.85), flat('M15 24C15 18 19 15 23 15C25 15 25 18 23 18.5C20 19.5 18.5 21.5 18 24.5C17.5 26.5 15 26 15 24Z', '#FFC2CE')] },
	trophy: {
		layers: [
			line('M17 14H9C9 25 13 30 20 30M47 14H55C55 25 51 30 44 30', '#F39C0C', 5),
			flat('M28 38H36V50H28Z', '#E08A00'),
			solid('M16 7H48V24C48 35 41.5 42 32 42C22.5 42 16 35 16 24Z', '#FFC92E', '#F39C0C', 0.95),
			flat('M32 13L34.7 18.9L41 19.6L36.3 23.9L37.6 30.2L32 27L26.4 30.2L27.7 23.9L23 19.6L29.3 18.9Z', '#FFF3C4'),
			solid(box(18, 48, 28, 11, 4.5), '#7C63F8', '#5237D0', 0.6)
		]
	},
	gift: {
		layers: [
			solid('M32 20C23 20 13 17 14 10C15 2 28 4 32 20Z', '#FFC92E', '#F39C0C'),
			solid('M32 20C41 20 51 17 50 10C49 2 36 4 32 20Z', '#FFC92E', '#F39C0C'),
			solid(box(9, 27, 46, 33, 7), '#FF5C7A', '#DD3560', 0),
			flat('M27 27H37V60H27Z', '#FFC92E'),
			solid(box(5, 18, 54, 14, 5.5), '#FF7F97', '#DD3560', 0.8),
			flat('M27 18H37V32H27Z', '#FFD85C')
		]
	},
	dishes: {
		layers: [
			solid(circle(30, 35, 25), '#FFFFFF', '#C6D4F4', 0),
			flat(circle(30, 34, 16), '#DCE7FB'),
			flat(circle(30.5, 35.5, 14.5), '#EEF4FF'),
			solid(circle(50, 14, 8), '#7CCBFF', '#3E9DEF', 0.95),
			solid(circle(37, 7.5, 4.5), '#A9DDFF', '#5FB4F5', 0.95),
			flat(circle(58, 28, 3), '#7CCBFF')
		]
	},
	pot: {
		layers: [
			line('M10 34H4M54 34H60', '#2A2148', 6),
			solid('M11 26C11 17 20 12 32 12C44 12 53 17 53 26Z', '#FF9A8B', '#EE6A62', 0.8),
			solid(circle(32, 10, 5), '#FFC92E', '#F39C0C'),
			solid('M9 27H55V46C55 53.5 50 58 43 58H21C14 58 9 53.5 9 46Z', '#FF6464', '#D93A4C', 0.7),
			flat(box(15, 34, 5, 13, 2.5), '#FFB3AD')
		]
	},
	bath: {
		layers: [
			flat(circle(17, 25, 7), '#BFE6FF'),
			flat(circle(43, 25, 7), '#A9DCFF'),
			solid(circle(30, 20, 10), '#D6F0FF', '#A9DCFF', 0.95),
			flat(circle(49, 10, 4), '#BFE6FF'),
			line('M17 54L14 60M47 54L50 60', '#F39C0C', 5.5),
			solid('M7 32H57V36C57 48 49 56 38 56H26C15 56 7 48 7 36Z', '#FFFFFF', '#C6D4F4', 0),
			solid(box(3, 28, 58, 9, 4.5), '#7C63F8', '#5237D0', 0.7)
		]
	},
	toilet: {
		layers: [
			solid('M19 42C20 51 22 54 20 60H44C42 54 44 51 45 42Z', '#EEF3FF', '#B9C9EE', 0),
			solid(box(15, 4, 34, 24, 7), '#FFFFFF', '#C6D4F4', 0),
			solid(ellipse(32, 36, 23, 13.5), '#FFFFFF', '#B9C9EE', 0),
			flat(ellipse(32, 34.5, 15, 7.5), '#C6D4F4'),
			flat(ellipse(32, 36, 13, 6), '#5AB8FF'),
			solid(box(26, 9, 12, 6, 3), '#FFC92E', '#F39C0C')
		]
	},
	bed: {
		layers: [
			line('M10 50V58M54 50V58', '#8F5430', 6),
			solid(box(6, 9, 52, 34, 10), '#7C63F8', '#5237D0'),
			solid(box(12, 21, 19, 14, 6), '#FFFFFF', '#CFD9F6', 0),
			solid(box(33, 21, 19, 14, 6), '#FFFFFF', '#CFD9F6', 0),
			solid('M4 38C4 34 7 31 11 31H53C57 31 60 34 60 38V49C60 51.5 58.5 53 56 53H8C5.5 53 4 51.5 4 49Z', '#FF7F97', '#DD3560'),
			flat('M4 38C4 34 7 31 11 31H53C57 31 60 34 60 38V40H4Z', '#FFC2CE')
		]
	},
	sofa: {
		layers: [
			line('M14 50V58M50 50V58', '#8F5430', 6),
			solid(box(10, 10, 44, 34, 12), '#FF9A4D', '#EB6A1C'),
			solid(box(13, 30, 38, 16, 6), '#FFB876', '#F5843A', 0.8),
			solid(box(3, 24, 15, 29, 7.5), '#FF9A4D', '#E45F14'),
			solid(box(46, 24, 15, 29, 7.5), '#FF9A4D', '#E45F14')
		]
	},
	key: {
		turn: 40,
		layers: [
			solid(box(35, 42, 11, 7, 2.5), '#FFC92E', '#F39C0C', 0),
			solid(box(35, 52, 9, 7, 2.5), '#FFC92E', '#F39C0C', 0),
			solid(box(28, 24, 9, 38, 4), '#FFC92E', '#F39C0C', 0),
			solid(circle(32.5, 16, 15), '#FFD044', '#F39C0C', 0.95),
			flat(circle(32.5, 15, 6), '#9A5A00')
		]
	},
	laundry: {
		layers: [
			solid(box(7, 4, 50, 56, 10), '#FFFFFF', '#C6D4F4', 0),
			flat(circle(17, 13, 3.5), '#FF5C7A'),
			flat(box(35, 10, 15, 6, 3), '#7C63F8'),
			flat(circle(32, 38, 17), '#B4C4EC'),
			solid(circle(32, 38, 13), '#5AB8FF', '#2F8CEB', 0),
			flat('M19 37.5C23.3 33 27.7 42 32 37.5C36.3 33 40.7 42 45 37.5A13 13 0 0 1 19 37.5Z', '#C5E9FF'),
			flat(circle(26, 31, 2.5), '#EAF7FF')
		]
	},
	plant: {
		layers: [
			solid('M31 38C13 39 5 28 6 14C22 13 32 24 31 38Z', '#46BF5F', '#268A45'),
			solid('M33 38C32 24 42 11 58 11C60 27 50 39 33 38Z', '#5CD070', '#2F9E48'),
			solid('M32 38C23 28 23 13 32 3C41 13 41 28 32 38Z', '#7FE08A', '#46BF5F'),
			solid('M16 40H48L45 55C44.3 58.5 42 60.5 38.5 60.5H25.5C22 60.5 19.7 58.5 19 55Z', '#FF9A4D', '#E45F14', 0),
			solid(box(12, 35, 40, 10, 5), '#FFB06E', '#EB6A1C')
		]
	},
	trash: {
		layers: [
			line('M25 11C25 6 27 5 32 5C37 5 39 6 39 11', '#12A88E', 5),
			solid('M13 20H51L48 54C47.6 58 45 60.5 41 60.5H23C19 60.5 16.4 58 16 54Z', '#2ED0B0', '#0F9A82', 0),
			line('M25 30L26 50M39 30L38 50M32 30V50', '#A6F3E1', 4),
			solid(box(8, 11, 48, 12, 6), '#5CE3C8', '#17B497', 0.85)
		]
	},
	broom: {
		turn: 28,
		layers: [
			solid(box(28.5, -4, 7, 38, 3.5), '#C98A5B', '#9A5E36'),
			solid('M20 34H44L52 58C46 62 39 58 32 61C25 58 18 62 12 58Z', '#FFC92E', '#F39C0C', 0),
			line('M25 43L22 55M32 43V56M39 43L42 55', '#E08A00', 3),
			solid(box(17, 28, 30, 11, 5), '#FF5C7A', '#DD3560')
		]
	},
	spray: {
		layers: [
			flat(circle(10, 10, 3.5), '#A9DDFF'),
			flat(circle(5, 18, 2.5), '#A9DDFF'),
			flat(circle(12, 20, 2.5), '#7CCBFF'),
			solid('M20 5H40C46 5 49 9 49 15V17H40V14H34V23H26V14H20Z', '#FF5C7A', '#DD3560'),
			solid('M24 21H38C38 27 47 28 47 37V53C47 57.5 44.5 60.5 40 60.5H24C19.5 60.5 17 57.5 17 53V37C17 28 24 27 24 21Z', '#5AB8FF', '#2F8CEB'),
			flat(box(22, 38, 20, 14, 4), '#FFFFFF'),
			flat(heart(32, 45, 5), '#FF5C7A')
		]
	},
	groceries: {
		layers: [
			solid(limb([[24, 30], [21, 22], [19, 14], [18, 9]], 11, 10), '#E8A864', '#BD7638'),
			solid('M36 28C30 22 31 12 39 8C46 10 49 18 46 28Z', '#5CD070', '#2F9E48'),
			solid(circle(48, 23, 7.5), '#FF6464', '#D93A4C'),
			solid('M10 26H54V52C54 57 51 60.5 46 60.5H18C13 60.5 10 57 10 52Z', '#F1C899', '#D39A5E', 0),
			flat('M10 26H54V32H10Z', '#FFE1BC'),
			flat(heart(32, 45, 7), '#FF7F97')
		]
	},
	pizza: {
		layers: [
			solid('M32 61C30 61 29 60 28 58L7 18C16 9 48 9 57 18L36 58C35 60 34 61 32 61Z', '#FFD044', '#F5A11A', 0),
			solid('M4 15C12 1 52 1 60 15C61.5 19 58 23 54 21.5C42 15.5 22 15.5 10 21.5C6 23 2.5 19 4 15Z', '#E89B55', '#BD6E2E'),
			flat(circle(24, 28, 5.5), '#F0484E'),
			flat(circle(39, 30, 5.5), '#F0484E'),
			flat(circle(31, 43, 4.5), '#F0484E'),
			flat(circle(22.5, 26.5, 1.6), '#FF9A94'),
			flat(circle(37.5, 28.5, 1.6), '#FF9A94')
		]
	},
	popcorn: {
		layers: [
			solid(circle(20, 20, 9), '#FFE9A8', '#F6C453', 0.9),
			solid(circle(44, 20, 9), '#FFE9A8', '#F6C453', 0.9),
			solid(circle(32, 14, 10.5), '#FFF3CB', '#FAD16B', 0.95),
			solid('M12 26H52L47.5 55C47 58.5 44.5 60.5 41 60.5H23C19.5 60.5 17 58.5 16.5 55Z', '#FFFFFF', '#CFD9F6', 0),
			flat('M20 26H28L29 60.5H23.5Z', '#FF5C7A'),
			flat('M44 26H36L35 60.5H40.5Z', '#FF5C7A'),
			flat(box(9, 23, 46, 8, 4), '#FF7F97')
		]
	},
	suitcase: {
		layers: [
			line('M23 18V12C23 9 24.5 7 28 7H36C39.5 7 41 9 41 12V18', '#8F5430', 5),
			solid(box(5, 17, 54, 41, 10), '#FF9A4D', '#E45F14'),
			flat('M15 17H22V58H15ZM42 17H49V58H42Z', '#C4541A'),
			flat(circle(32, 38, 7.5), '#FFE1BC'),
			flat(heart(32, 38.5, 4.5), '#FF5C7A')
		]
	},
	gamepad: {
		layers: [
			solid('M18 16H46C56 16 62 29 62 42C62 50.5 56.5 54.5 51 52C46.5 50 45.5 44 41 44H23C18.5 44 17.5 50 13 52C7.5 54.5 2 50.5 2 42C2 29 8 16 18 16Z', '#7C63F8', '#5237D0', 0.8),
			flat(box(17, 22, 6, 16, 3), '#FFFFFF'),
			flat(box(12, 27, 16, 6, 3), '#FFFFFF'),
			flat(circle(42, 34, 4), '#FFC92E'),
			flat(circle(49, 26, 4), '#FF7F97')
		]
	},
	coffee: {
		layers: [
			line('M21 13C18 9.5 24 7.5 21 4M35 13C32 9.5 38 7.5 35 4', '#BCCBEF', 4.5),
			line('M46 28H50C58 28 58 43 49 43H45', '#DD3560', 5.5),
			solid('M9 20H48V41C48 52 41 60 32 60H25C16 60 9 52 9 41Z', '#FF7F97', '#DD3560', 0.8),
			flat(heart(28, 39, 9), '#FFE3E9')
		]
	},
	cake: {
		layers: [
			solid(box(8, 26, 48, 33, 8), '#F6CE93', '#D39A5E', 0),
			flat(box(8, 45, 48, 5, 0), '#FF7F97'),
			solid('M8 33C8 23 17 18 32 18C47 18 56 23 56 33V37C56 41.5 49.5 41.5 48 37.5C46.5 44.5 38 44.5 36.5 38.5C35 42 29 42 27.5 38.5C26 45 17.5 45 16 37.5C14.5 41.5 8 41.5 8 37Z', '#FFFFFF', '#D5DFF8', 0),
			line('M33 10C33 6 36 4 39 4', '#2F9E48', 3.5),
			solid(circle(32, 15, 7.5), '#FF6464', '#D93A4C', 0.9)
		]
	},
	paw: {
		layers: [
			solid(ellipse(10.5, 29, 7, 8.5), '#E2A06C', '#B26F3F'),
			solid(ellipse(53.5, 29, 7, 8.5), '#E2A06C', '#B26F3F'),
			solid(ellipse(23.5, 14.5, 7.5, 9.5), '#E2A06C', '#B26F3F'),
			solid(ellipse(40.5, 14.5, 7.5, 9.5), '#E2A06C', '#B26F3F'),
			solid('M32 30C42.5 30 52.5 42 50.5 51.5C48.5 61 40 57 32 57C24 57 15.5 61 13.5 51.5C11.5 42 21.5 30 32 30Z', '#E2A06C', '#B26F3F')
		]
	},
	moon: {
		layers: [
			solid('M36 5C20 5 7 17 7 33C7 49 19 60 34 60C45 60 54 54 58 45C40 49 26 36 36 5Z', '#FFD044', '#F39C0C', 0.95),
			line('M42 14H53L42 27H53', '#8B74FF', 4.5)
		]
	},
	house: {
		layers: [
			solid('M12 28H52V52C52 57 49 60 44 60H20C15 60 12 57 12 52Z', '#FFF1D6', '#EFC98F', 0),
			solid('M26 60V47C26 43 28.5 41 32 41C35.5 41 38 43 38 47V60Z', '#C98A5B', '#9A5E36', 0),
			solid('M29 5.5C31 3.8 33 3.8 35 5.5L59 26C62.5 29.5 60 34 56 34H8C4 34 1.5 29.5 5 26Z', '#7C63F8', '#5237D0', 0.85),
			flat(circle(32, 22, 5), '#FFD85C')
		]
	}
} satisfies Record<string, ObjectDrawing>;

export type ObjectName = keyof typeof drawings;

export const objects: Record<ObjectName, ObjectDrawing> = drawings;
export const objectNames = Object.keys(drawings) as ObjectName[];

export type ItemIconName = ObjectName | (string & {});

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

export function toObjectName(icon: ItemIconName): ObjectName | null {
	return (objectNames as string[]).includes(icon) ? (icon as ObjectName) : (emojiObjects[icon] ?? null);
}
