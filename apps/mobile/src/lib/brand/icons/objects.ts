import type { ObjectName } from '@homequest/domain';
import { ellipse, heart, limb } from '../mascots/geometry.ts';

export { objectNames, toObjectName } from '@homequest/domain';
export type { ObjectName };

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

export const objects: Record<ObjectName, ObjectDrawing> = {
	flame: {
		layers: [
			solid(
				'M33 3C36 14 49 20 51 36C53 51 43.5 61 32 61C20.5 61 11 52 12 38C12.5 31 16 27 18 20C21.5 23 23.5 27 24.5 31C29 24 33 14 33 3Z',
				'#FF7A2E',
				'#E4501A'
			),
			flat(
				'M32.5 31C35 38 42 41 42 49C42 55.5 37.5 59 32 59C26 59 22 55 22 49C22 44 25 42 26 38C28 39 29 41 29.5 43C31.5 40 33 36 32.5 31Z',
				'#FFD044'
			)
		]
	},
	spark: {
		layers: [
			solid(
				'M32 4C29.4 4 28 5.8 27.2 9C24.3 20.2 20.2 24.3 9 27.2C5.8 28 4 29.4 4 32C4 34.6 5.8 36 9 36.8C20.2 39.7 24.3 43.8 27.2 55C28 58.2 29.4 60 32 60C34.6 60 36 58.2 36.8 55C39.7 43.8 43.8 39.7 55 36.8C58.2 36 60 34.6 60 32C60 29.4 58.2 28 55 27.2C43.8 24.3 39.7 20.2 36.8 9C36 5.8 34.6 4 32 4Z',
				'#FFC92E',
				'#F39C0C',
				0.95
			)
		]
	},
	heart: {
		layers: [
			solid(heart(32, 33, 28), '#FF5C7A', '#DD3560', 0.85),
			flat('M15 24C15 18 19 15 23 15C25 15 25 18 23 18.5C20 19.5 18.5 21.5 18 24.5C17.5 26.5 15 26 15 24Z', '#FFC2CE')
		]
	},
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
			solid(
				'M4 38C4 34 7 31 11 31H53C57 31 60 34 60 38V49C60 51.5 58.5 53 56 53H8C5.5 53 4 51.5 4 49Z',
				'#FF7F97',
				'#DD3560'
			),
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
			solid(
				'M24 21H38C38 27 47 28 47 37V53C47 57.5 44.5 60.5 40 60.5H24C19.5 60.5 17 57.5 17 53V37C17 28 24 27 24 21Z',
				'#5AB8FF',
				'#2F8CEB'
			),
			flat(box(22, 38, 20, 14, 4), '#FFFFFF'),
			flat(heart(32, 45, 5), '#FF5C7A')
		]
	},
	groceries: {
		layers: [
			solid(
				limb(
					[
						[24, 30],
						[21, 22],
						[19, 14],
						[18, 9]
					],
					11,
					10
				),
				'#E8A864',
				'#BD7638'
			),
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
			solid(
				'M4 15C12 1 52 1 60 15C61.5 19 58 23 54 21.5C42 15.5 22 15.5 10 21.5C6 23 2.5 19 4 15Z',
				'#E89B55',
				'#BD6E2E'
			),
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
			solid(
				'M18 16H46C56 16 62 29 62 42C62 50.5 56.5 54.5 51 52C46.5 50 45.5 44 41 44H23C18.5 44 17.5 50 13 52C7.5 54.5 2 50.5 2 42C2 29 8 16 18 16Z',
				'#7C63F8',
				'#5237D0',
				0.8
			),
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
			solid(
				'M8 33C8 23 17 18 32 18C47 18 56 23 56 33V37C56 41.5 49.5 41.5 48 37.5C46.5 44.5 38 44.5 36.5 38.5C35 42 29 42 27.5 38.5C26 45 17.5 45 16 37.5C14.5 41.5 8 41.5 8 37Z',
				'#FFFFFF',
				'#D5DFF8',
				0
			),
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
			solid(
				'M32 30C42.5 30 52.5 42 50.5 51.5C48.5 61 40 57 32 57C24 57 15.5 61 13.5 51.5C11.5 42 21.5 30 32 30Z',
				'#E2A06C',
				'#B26F3F'
			)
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
			solid(
				'M29 5.5C31 3.8 33 3.8 35 5.5L59 26C62.5 29.5 60 34 56 34H8C4 34 1.5 29.5 5 26Z',
				'#7C63F8',
				'#5237D0',
				0.85
			),
			flat(circle(32, 22, 5), '#FFD85C')
		]
	},
	shower: {
		layers: [
			line('M44 14H56V3', '#8F9FC8', 5),
			solid('M8 22C8 12 17 7 28 7C39 7 48 12 48 22Z', '#D6E0F8', '#9AA9CE', 0.9),
			line('M15 30L12 38M26 30V40M37 30L40 38', '#5AB8FF', 4.5),
			flat(circle(12, 47, 3), '#A9DDFF'),
			flat(circle(26, 52, 3), '#7CCBFF'),
			flat(circle(41, 46, 3), '#A9DDFF')
		]
	},
	fridge: {
		layers: [
			solid(box(13, 3, 38, 58, 9), '#CFE9FF', '#8EC4F0', 0),
			flat('M13 25H51V28H13Z', '#8EC4F0'),
			solid(box(40, 11, 5, 10, 2.5), '#7C63F8', '#5237D0', 0),
			solid(box(40, 33, 5, 16, 2.5), '#7C63F8', '#5237D0', 0),
			flat(heart(24, 15, 5), '#FF7F97')
		]
	},
	computer: {
		layers: [
			solid(box(7, 6, 50, 36, 7), '#5AB8FF', '#2F8CEB'),
			flat(box(12, 11, 40, 26, 4), '#EAF7FF'),
			flat(heart(32, 24, 9), '#FF7F97'),
			flat(box(27, 42, 10, 9, 0), '#8F9FC8'),
			solid(box(16, 50, 32, 9, 4.5), '#7C63F8', '#5237D0', 0.7)
		]
	},
	car: {
		layers: [
			solid(
				'M4 42C4 35 8 32 13 30L19 18C20.5 14.5 23.5 13 27 13H37C40.5 13 43.5 14.5 45 18L51 30C56 32 60 35 60 42V49H4Z',
				'#FF5C7A',
				'#DD3560'
			),
			flat('M24 19H31V29H17Z', '#DCEFFF'),
			flat('M34 19H40C41 19 42 19.5 43 21.5L47 29H34Z', '#DCEFFF'),
			flat(circle(10, 40, 3), '#FFD044'),
			solid(circle(18, 50, 8.5), '#2A2148', '#120D2B', 0),
			flat(circle(18, 50, 3.5), '#BCCBEF'),
			solid(circle(47, 50, 8.5), '#2A2148', '#120D2B', 0),
			flat(circle(47, 50, 3.5), '#BCCBEF')
		]
	},
	tree: {
		layers: [
			solid(box(27, 38, 10, 23, 3), '#C98A5B', '#9A5E36', 0),
			solid(circle(18, 35, 12), '#46BF5F', '#268A45'),
			solid(circle(46, 35, 12), '#46BF5F', '#268A45'),
			solid(circle(32, 21, 18), '#5CD070', '#2F9E48'),
			flat(circle(25, 15, 4), '#A6F0AE')
		]
	},
	bucket: {
		layers: [
			line('M14 22C14 2 50 2 50 22', '#8F9FC8', 4),
			solid('M10 20H54L49 56C48.5 59 46.5 60.5 44 60.5H20C17.5 60.5 15.5 59 15 56Z', '#5AB8FF', '#2F8CEB', 0),
			solid(box(8, 16, 48, 9, 4.5), '#7CCBFF', '#3E9DEF'),
			flat(circle(24, 9, 5), '#EAF7FF'),
			flat(circle(35, 6, 3.5), '#EAF7FF'),
			flat(heart(32, 40, 8), '#EAF7FF')
		]
	},
	vacuum: {
		layers: [
			solid(circle(32, 33, 27), '#7C63F8', '#5237D0'),
			flat(circle(32, 33, 18), '#EDE8FF'),
			solid(circle(32, 33, 8), '#FFC92E', '#F39C0C', 0.9),
			line('M11 20C15 13 22 9 30 8', '#B6A6FF', 4),
			flat(circle(32, 33, 3), '#FFF3C4')
		]
	},
	sponge: {
		layers: [
			solid(box(5, 18, 54, 34, 9), '#FFD044', '#F39C0C'),
			solid('M5 37H59V43C59 48 55 52 50 52H14C9 52 5 48 5 43Z', '#5CD070', '#2F9E48', 0),
			flat(circle(18, 26, 3), '#F39C0C'),
			flat(circle(34, 25, 3.5), '#F39C0C'),
			flat(circle(47, 29, 2.5), '#F39C0C'),
			flat(circle(50, 10, 6), '#BFE6FF'),
			flat(circle(39, 6, 3.5), '#A9DDFF')
		]
	},
	window: {
		layers: [
			solid(box(6, 5, 52, 54, 9), '#C98A5B', '#9A5E36'),
			flat(box(12, 11, 18, 21, 4), '#CFE9FF'),
			flat(box(34, 11, 18, 21, 4), '#BFE6FF'),
			flat(box(12, 36, 18, 17, 4), '#BFE6FF'),
			flat(box(34, 36, 18, 17, 4), '#CFE9FF'),
			line('M16 27L23 16', '#FFFFFF', 3)
		]
	},
	iron: {
		layers: [
			line('M20 22C20 6 46 6 46 22', '#FF5C7A', 5),
			solid('M6 46L9 34C11 25 19 19 29 19H43C53 19 61 28 61 38V46Z', '#7C63F8', '#5237D0'),
			solid('M2 46H62C62 52 58 57 52 57H12C6 57 2 52 2 46Z', '#BCCBEF', '#8F9FC8', 0),
			flat(circle(24, 33, 3.5), '#FFC92E'),
			flat(box(32, 30, 18, 6, 3), '#B6A6FF')
		]
	},
	shirt: {
		layers: [
			solid(
				'M22 6C24 11 28 13 32 13C36 13 40 11 42 6L58 14L52 29L44 25.5V58H20V25.5L12 29L6 14Z',
				'#5AB8FF',
				'#2F8CEB'
			),
			flat('M22 6C24 14 40 14 42 6C40 3 36 2 32 2C28 2 24 3 22 6Z', '#EAF7FF'),
			flat(heart(32, 42, 6), '#FFFFFF')
		]
	},
	cutlery: {
		layers: [
			line('M10 4V19M16 4V24M22 4V19', '#B9C9EE', 4),
			line('M10 19C10 28 22 28 22 19', '#B9C9EE', 4),
			line('M16 26V59', '#9AA9CE', 6),
			solid(ellipse(46, 18, 9, 14), '#D6E0F8', '#9AA9CE', 0.9),
			line('M46 28V59', '#9AA9CE', 6)
		]
	},
	oven: {
		layers: [
			solid(box(5, 5, 54, 54, 9), '#E9EEFB', '#B9C9EE', 0),
			flat(circle(17, 15, 3.5), '#7C63F8'),
			flat(circle(28, 15, 3.5), '#FF5C7A'),
			flat(circle(39, 15, 3.5), '#FFC92E'),
			flat(box(11, 24, 42, 29, 6), '#2A2148'),
			flat(box(16, 30, 32, 18, 4), '#FF9A4D'),
			line('M15 24H49', '#FFFFFF', 3)
		]
	},
	watering: {
		layers: [
			line('M44 28C57 28 57 47 44 47', '#2F8CEB', 5),
			line('M14 34L4 18', '#2F8CEB', 5),
			solid(ellipse(4, 15, 7, 3.5), '#7CCBFF', '#3E9DEF', 0.9),
			solid('M13 24H45V51C45 57 41 60 36 60H22C17 60 13 57 13 51Z', '#5AB8FF', '#2F8CEB', 0),
			flat(heart(29, 43, 8), '#EAF7FF'),
			flat(circle(3, 28, 2.5), '#A9DDFF'),
			flat(circle(8, 36, 2.5), '#7CCBFF')
		]
	},
	cat: {
		layers: [
			solid('M9 30L9 5L27 16Z', '#FFB876', '#F5843A'),
			solid('M55 30L55 5L37 16Z', '#FFB876', '#F5843A'),
			flat('M13 22L13 11L21 16Z', '#FFC2CE'),
			flat('M51 22L51 11L43 16Z', '#FFC2CE'),
			solid(ellipse(32, 37, 25, 22), '#FFB876', '#F5843A'),
			flat(ellipse(23, 35, 3, 4), '#2A2148'),
			flat(ellipse(41, 35, 3, 4), '#2A2148'),
			flat('M28.5 42H35.5L32 46.5Z', '#FF5C7A'),
			line('M3 42L14 43M3 50L14 47M61 42L50 43M61 50L50 47', '#C98A5B', 2.5)
		]
	},
	dog: {
		layers: [
			solid(ellipse(10, 33, 8, 17), '#9A5E36', '#6E3F20'),
			solid(ellipse(54, 33, 8, 17), '#9A5E36', '#6E3F20'),
			solid(ellipse(32, 33, 21, 25), '#E2A06C', '#B26F3F'),
			flat(ellipse(32, 46, 12, 10), '#FFE1BC'),
			flat(circle(24, 28, 3), '#2A2148'),
			flat(circle(40, 28, 3), '#2A2148'),
			flat(ellipse(32, 41, 5.5, 4), '#2A2148'),
			flat('M32 45V50M27 51C30 53 34 53 37 51', '#FF5C7A')
		]
	},
	fish: {
		layers: [
			solid('M44 32L62 16V48Z', '#FFB876', '#F5843A'),
			solid(ellipse(27, 32, 23, 16), '#FF9A4D', '#E45F14'),
			flat('M22 17C28 12 36 14 38 20C33 18 27 17 22 17Z', '#FFD044'),
			flat(circle(15, 28, 4.5), '#FFFFFF'),
			flat(circle(14, 28, 2.2), '#2A2148'),
			flat(circle(8, 8, 3), '#BFE6FF'),
			flat(circle(15, 4, 2), '#BFE6FF')
		]
	},
	bone: {
		layers: [
			line('M16 48L48 16', '#F6E3C0', 10),
			solid(circle(10, 43, 7.5), '#FFF1D6', '#D9B77E'),
			solid(circle(21, 54, 7.5), '#FFF1D6', '#D9B77E'),
			solid(circle(43, 10, 7.5), '#FFF1D6', '#D9B77E'),
			solid(circle(54, 21, 7.5), '#FFF1D6', '#D9B77E')
		]
	},
	cart: {
		layers: [
			line('M3 8H11L18 40H50', '#9AA9CE', 4.5),
			flat(circle(28, 14, 6), '#FF6464'),
			flat(circle(41, 11, 5), '#5CD070'),
			solid('M12 18H60L53 41H19Z', '#5AB8FF', '#2F8CEB', 0.8),
			flat(heart(36, 30, 6), '#EAF7FF'),
			solid(circle(23, 53, 5.5), '#2A2148', '#120D2B', 0),
			solid(circle(47, 53, 5.5), '#2A2148', '#120D2B', 0)
		]
	},
	apple: {
		layers: [
			line('M32 18C32 12 30 8 27 5', '#8F5430', 4),
			solid('M32 18C24 12 7 14 7 34C7 50 19 61 32 57C45 61 57 50 57 34C57 14 40 12 32 18Z', '#FF6464', '#D93A4C'),
			solid('M34 16C34 8 40 3 49 3C49 12 43 16 34 16Z', '#5CD070', '#2F9E48'),
			flat(ellipse(17, 33, 3, 7), '#FFC2CE')
		]
	},
	hammer: {
		layers: [
			solid(box(28, 18, 9, 43, 4), '#C98A5B', '#9A5E36'),
			solid(box(6, 4, 52, 18, 6), '#B9C9EE', '#8F9FC8'),
			flat(box(6, 4, 14, 18, 6), '#7C63F8'),
			flat(box(14, 8, 38, 4, 2), '#EAF0FF')
		]
	},
	wrench: {
		turn: 40,
		layers: [
			solid(box(27, 24, 10, 38, 5), '#BCCBEF', '#8F9FC8'),
			solid(circle(32, 17, 15), '#BCCBEF', '#8F9FC8', 0.9),
			flat(circle(32, 17, 6), '#7C63F8'),
			flat(circle(32, 55, 2.5), '#7C63F8')
		]
	},
	bulb: {
		layers: [
			line('M7 10L12 15M57 10L52 15M32 1V5', '#F39C0C', 3.5),
			solid(
				'M32 6C19 6 11 15 11 26C11 34 15 38 19 43V46H45V43C49 38 53 34 53 26C53 15 45 6 32 6Z',
				'#FFD044',
				'#F39C0C',
				0.95
			),
			line('M25 34L29 24L35 34L39 24', '#FFFFFF', 3),
			solid(box(20, 46, 24, 14, 5), '#BCCBEF', '#8F9FC8', 0),
			flat('M22 52H42V55H22Z', '#8F9FC8')
		]
	},
	paint: {
		layers: [
			line('M9 24C9 4 55 4 55 24', '#8F9FC8', 3.5),
			solid('M10 22H54V52C54 58 48 61 42 61H22C16 61 10 58 10 52Z', '#FFFFFF', '#C6D4F4', 0),
			flat(box(10, 39, 44, 11, 0), '#7C63F8'),
			solid(box(6, 16, 52, 10, 5), '#BCCBEF', '#8F9FC8'),
			solid(
				'M16 26H48V31C48 36 44 36 43 32C41 38 36 38 34 32C32 37 27 37 25 32C23 36 16 36 16 31Z',
				'#FF5C7A',
				'#DD3560',
				0
			)
		]
	},
	mail: {
		layers: [
			solid(box(4, 12, 56, 40, 9), '#FFFFFF', '#C6D4F4', 0),
			flat('M7 19C7 16 10 15 12 17L32 34L52 17C54 15 57 16 57 19V22L32 42L7 22Z', '#7C63F8'),
			flat(heart(32, 46, 5), '#FF5C7A')
		]
	},
	document: {
		layers: [
			solid('M15 4H38L54 20V54C54 58 51 60 48 60H16C12 60 10 57 10 53V9C10 6 12 4 15 4Z', '#FFFFFF', '#C6D4F4', 0),
			flat('M38 4L54 20H42C40 20 38 18 38 16Z', '#C6D4F4'),
			line('M19 33H45M19 42H45M19 51H33', '#7C63F8', 4)
		]
	},
	coin: {
		layers: [
			solid(circle(32, 32, 27), '#FFC92E', '#F39C0C', 0.95),
			flat(circle(32, 32, 19.5), '#FFD85C'),
			line('M40 23C30 17 22 24 22 32C22 40 30 47 40 41', '#E08A00', 4.5),
			line('M19 29H35M19 35H35', '#E08A00', 3.5)
		]
	},
	calendar: {
		layers: [
			solid(box(6, 9, 52, 50, 9), '#FFFFFF', '#C6D4F4', 0),
			solid('M6 18C6 13 10 9 15 9H49C54 9 58 13 58 18V27H6Z', '#FF5C7A', '#DD3560', 0),
			line('M20 3V14M44 3V14', '#8F9FC8', 5),
			flat(circle(18, 37, 3.2), '#7C63F8'),
			flat(circle(32, 37, 3.2), '#7C63F8'),
			flat(circle(46, 37, 3.2), '#7C63F8'),
			flat(circle(18, 49, 3.2), '#7C63F8'),
			flat(circle(32, 49, 3.2), '#FFC92E')
		]
	},
	box: {
		layers: [
			solid(box(7, 20, 50, 39, 6), '#E8A864', '#BD7638'),
			solid(box(3, 11, 58, 15, 5), '#F1C899', '#D39A5E'),
			flat(box(26, 26, 12, 33, 0), '#FFE1BC'),
			flat(box(26, 11, 12, 15, 0), '#FFE1BC'),
			flat(box(12, 40, 9, 8, 2), '#FFF1D6')
		]
	},
	bottle: {
		turn: 18,
		layers: [
			solid('M26 15C26 8 27.5 3 32 3C36.5 3 38 8 38 15Z', '#FFD9B0', '#E8A864'),
			solid(box(15, 21, 34, 40, 11), '#CFE9FF', '#8EC4F0', 0),
			flat('M20 34H44V49C44 53.5 41 56 37 56H27C23 56 20 53.5 20 49Z', '#FFFFFF'),
			solid(box(17, 13, 30, 11, 5), '#FF7F97', '#DD3560', 0.8),
			flat(heart(29, 46, 6), '#FF7F97'),
			line('M41 31H44M39 38H44M41 45H44', '#5AB8FF', 3)
		]
	},
	diaper: {
		layers: [
			solid(
				'M5 14H59V27C59 32 56 34 51 35.5C45 37.5 43 42 42 48C41 54.5 38 57 32 57C26 57 23 54.5 22 48C21 42 19 37.5 13 35.5C8 34 5 32 5 27Z',
				'#DCEFFF',
				'#8EC4F0',
				0
			),
			flat(box(5, 14, 54, 7, 0), '#A9DCFF'),
			solid(box(2, 12, 16, 12, 5), '#5AB8FF', '#2F8CEB'),
			solid(box(46, 12, 16, 12, 5), '#5AB8FF', '#2F8CEB'),
			flat(heart(32, 36, 8), '#FF7F97')
		]
	},
	onesie: {
		layers: [
			solid(
				'M22 7C24 13 28 15 32 15C36 15 40 13 42 7L59 16L53 31L46 28V42C46 48 41 50 40 55C39.3 58.5 37 60 32 60C27 60 24.7 58.5 24 55C23 50 18 48 18 42V28L11 31L5 16Z',
				'#FFD044',
				'#F39C0C'
			),
			flat('M22 7C24 15 40 15 42 7C40 4 36 3 32 3C28 3 24 4 22 7Z', '#FFF3C4'),
			flat(heart(32, 34, 8), '#FF5C7A'),
			flat(circle(27.5, 54, 1.8), '#FFFFFF'),
			flat(circle(32, 55, 1.8), '#FFFFFF'),
			flat(circle(36.5, 54, 1.8), '#FFFFFF')
		]
	},
	pacifier: {
		layers: [
			line(circle(32, 48, 10.5), '#FFC92E', 5.5),
			solid('M25 22C20 11 24 3 32 3C40 3 44 11 39 22Z', '#FFE1BC', '#E8A864'),
			solid('M32 19C42 15 60 17 60 29C60 41 43 43 32 39C21 43 4 41 4 29C4 17 22 15 32 19Z', '#7C63F8', '#5237D0', 0.7),
			solid(circle(32, 29, 7.5), '#EDE8FF', '#B6A6FF', 0)
		]
	},
	stroller: {
		layers: [
			line('M47 32L55 14H61', '#8F9FC8', 5),
			line('M20 46L15 53M38 46L43 53', '#8F9FC8', 4.5),
			solid('M31 31V5C16 5 5 16 5 31Z', '#FF7F97', '#DD3560'),
			solid('M5 28H51C51 41 43 48 32 48H24C13 48 5 41 5 28Z', '#5AB8FF', '#2F8CEB', 0.8),
			flat(heart(28, 38, 6), '#EAF7FF'),
			solid(circle(15, 55, 6.5), '#2A2148', '#120D2B', 0),
			flat(circle(15, 55, 2.6), '#BCCBEF'),
			solid(circle(43, 55, 6.5), '#2A2148', '#120D2B', 0),
			flat(circle(43, 55, 2.6), '#BCCBEF')
		]
	},
	teddy: {
		layers: [
			solid(circle(12, 14, 10), '#C98A5B', '#9A5E36'),
			solid(circle(52, 14, 10), '#C98A5B', '#9A5E36'),
			flat(circle(13, 15, 5), '#FFC2CE'),
			flat(circle(51, 15, 5), '#FFC2CE'),
			solid(ellipse(32, 35, 27, 24.5), '#C98A5B', '#9A5E36'),
			flat(ellipse(32, 44, 12.5, 10), '#FFE1BC'),
			flat(circle(20, 32, 3.2), '#2A2148'),
			flat(circle(44, 32, 3.2), '#2A2148'),
			flat(ellipse(32, 40, 4.8, 3.6), '#2A2148'),
			line('M27.5 47C29.5 50 34.5 50 36.5 47', '#9A5E36', 2.8)
		]
	},
	blocks: {
		layers: [
			solid(box(3, 33, 28, 27, 7), '#FF6464', '#D93A4C'),
			solid(box(33, 33, 28, 27, 7), '#5AB8FF', '#2F8CEB'),
			solid(box(18, 4, 28, 27, 7), '#FFD044', '#F39C0C'),
			flat(heart(17, 47, 7.5), '#FFE3E9'),
			flat(circle(47, 46.5, 7), '#EAF7FF'),
			flat('M32 10L40 24H24Z', '#FFF3C4')
		]
	},
	schoolbag: {
		layers: [
			line('M23 13C23 2 41 2 41 13', '#5237D0', 5),
			solid(box(3, 32, 12, 21, 5), '#FFC92E', '#F39C0C', 0),
			solid(box(49, 32, 12, 21, 5), '#FFC92E', '#F39C0C', 0),
			solid(
				'M9 27C9 16 16 10 26 10H38C48 10 55 16 55 27V52C55 57 52 60 47 60H17C12 60 9 57 9 52Z',
				'#7C63F8',
				'#5237D0'
			),
			solid(box(15, 36, 34, 19, 7), '#B6A6FF', '#8B74FF', 0),
			flat(box(17, 24, 30, 5, 2.5), '#5237D0'),
			solid(box(27, 22, 10, 12, 4), '#FFC92E', '#F39C0C', 0),
			flat(heart(32, 46, 5.5), '#FFFFFF')
		]
	},
	pencil: {
		turn: 40,
		layers: [
			solid('M23 43H41L34 60C33.3 61.7 30.7 61.7 30 60Z', '#FFE1BC', '#E8A864', 0),
			flat('M28.4 56H35.6L34 60C33.3 61.7 30.7 61.7 30 60Z', '#2A2148'),
			solid(box(23, 1, 18, 14, 6), '#FF7F97', '#DD3560', 0),
			solid('M23 14H41V44C38 47 35 47 32 44C29 47 26 47 23 44Z', '#FFC92E', '#F39C0C', 0),
			flat(box(23, 10, 18, 6, 0), '#BCCBEF'),
			line('M29 21V38', '#FFF3C4', 3)
		]
	},
	book: {
		layers: [
			solid(box(2, 13, 60, 45, 7), '#FF5C7A', '#DD3560', 0),
			solid('M32 15C26 8 14 7 6 9V49C14 47 26 48 32 54Z', '#FFFFFF', '#CFD9F6', 0),
			solid('M32 15C38 8 50 7 58 9V49C50 47 38 48 32 54Z', '#FFFFFF', '#CFD9F6', 0),
			line('M13 19C17 19 22 20 25 22M13 28C17 28 22 29 25 31M13 37C16 37 19 37.5 21 38', '#BCCBEF', 3.5),
			flat(
				'M47 18C40 18 36.5 23 36.5 28.5C36.5 35 41.5 39 47 39C50.5 39 53 37.5 54.5 35C47.5 36 43 28 47 18Z',
				'#FFC92E'
			)
		]
	}
};

export type ItemIconName = ObjectName | (string & {});
