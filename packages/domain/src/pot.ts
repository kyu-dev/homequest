export function applyPoints(balance: number, delta: number): number {
	return Math.max(0, balance + delta);
}

export function canUnlock(balance: number, cost: number): boolean {
	return balance >= cost;
}
