export type Point = [number, number];
export type Curve = [Point, Point, Point, Point];

const round = (value: number) => Math.round(value * 10) / 10;
const pair = ([x, y]: Point) => `${round(x)} ${round(y)}`;

function cubic(a: number, b: number, c: number, d: number, t: number) {
	const u = 1 - t;
	return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
}

function slope(a: number, b: number, c: number, d: number, t: number) {
	const u = 1 - t;
	return 3 * u * u * (b - a) + 6 * u * t * (c - b) + 3 * t * t * (d - c);
}

function smooth(points: Point[]) {
	let path = '';
	for (const [i, from] of points.entries()) {
		const to = points[i + 1];
		if (!to) break;
		const before = points[i - 1] ?? from;
		const after = points[i + 2] ?? to;
		const c1: Point = [from[0] + (to[0] - before[0]) / 6, from[1] + (to[1] - before[1]) / 6];
		const c2: Point = [to[0] - (after[0] - from[0]) / 6, to[1] - (after[1] - from[1]) / 6];
		path += `C${pair(c1)} ${pair(c2)} ${pair(to)}`;
	}
	return path;
}

export function limb(curve: Curve, startWidth: number, endWidth: number) {
	const steps = 14;
	const [p0, p1, p2, p3] = curve;
	const left: Point[] = [];
	const right: Point[] = [];

	const edgesAt = (t: number): [Point, Point] => {
		const x = cubic(p0[0], p1[0], p2[0], p3[0], t);
		const y = cubic(p0[1], p1[1], p2[1], p3[1], t);
		const dx = slope(p0[0], p1[0], p2[0], p3[0], t);
		const dy = slope(p0[1], p1[1], p2[1], p3[1], t);
		const length = Math.hypot(dx, dy) || 1;
		const half = (startWidth + (endWidth - startWidth) * t) / 2;
		return [
			[x + (dy / length) * half, y - (dx / length) * half],
			[x - (dy / length) * half, y + (dx / length) * half]
		];
	};

	for (let i = 0; i <= steps; i++) {
		const [onLeft, onRight] = edgesAt(i / steps);
		left.push(onLeft);
		right.unshift(onRight);
	}

	const [start] = edgesAt(0);
	const [, end] = edgesAt(1);
	const endRadius = round(endWidth / 2);
	const startRadius = round(startWidth / 2);
	return `M${pair(start)}${smooth(left)}A${endRadius} ${endRadius} 0 0 1 ${pair(end)}${smooth(right)}A${startRadius} ${startRadius} 0 0 1 ${pair(start)}Z`;
}

export function ellipse(cx: number, cy: number, rx: number, ry: number) {
	return `M${round(cx - rx)} ${cy}a${rx} ${ry} 0 1 1 ${rx * 2} 0a${rx} ${ry} 0 1 1 ${-rx * 2} 0Z`;
}

export function heart(cx: number, cy: number, size: number) {
	const at = (x: number, y: number) => `${round(cx + x * size)} ${round(cy + y * size)}`;
	return `M${at(0, 0.92)}C${at(-0.18, 0.92)} ${at(-1, 0.32)} ${at(-1, -0.28)}C${at(-1, -0.68)} ${at(-0.72, -0.92)} ${at(-0.44, -0.92)}C${at(-0.24, -0.92)} ${at(-0.08, -0.8)} ${at(0, -0.62)}C${at(0.08, -0.8)} ${at(0.24, -0.92)} ${at(0.44, -0.92)}C${at(0.72, -0.92)} ${at(1, -0.68)} ${at(1, -0.28)}C${at(1, 0.32)} ${at(0.18, 0.92)} ${at(0, 0.92)}Z`;
}

export function sparkle(cx: number, cy: number, size: number) {
	const at = (x: number, y: number) => `${round(cx + x * size)} ${round(cy + y * size)}`;
	return `M${at(0, -1)}C${at(0.12, -0.34)} ${at(0.34, -0.12)} ${at(1, 0)}C${at(0.34, 0.12)} ${at(0.12, 0.34)} ${at(0, 1)}C${at(-0.12, 0.34)} ${at(-0.34, 0.12)} ${at(-1, 0)}C${at(-0.34, -0.12)} ${at(-0.12, -0.34)} ${at(0, -1)}Z`;
}
