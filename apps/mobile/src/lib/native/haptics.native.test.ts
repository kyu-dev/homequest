import { beforeEach, describe, expect, it, vi } from 'vitest';

const { Haptics } = vi.hoisted(() => ({
	Haptics: {
		impact: vi.fn<(options: { style: string }) => Promise<void>>(),
		notification: vi.fn<(options: { type: string }) => Promise<void>>()
	}
}));

vi.mock('#lib/native/platform.ts', () => ({ isNative: true }));
vi.mock('@capacitor/haptics', () => ({
	Haptics,
	ImpactStyle: { Light: 'LIGHT' },
	NotificationType: { Success: 'SUCCESS' }
}));

import { successFeedback, tapFeedback } from './haptics.ts';

beforeEach(() => {
	Haptics.impact.mockReset();
	Haptics.notification.mockReset();
});

describe('tapFeedback on native', () => {
	it('gives a light impact', async () => {
		await tapFeedback();

		expect(Haptics.impact).toHaveBeenCalledWith({ style: 'LIGHT' });
	});
});

describe('successFeedback on native', () => {
	it('gives a success notification', async () => {
		await successFeedback();

		expect(Haptics.notification).toHaveBeenCalledWith({ type: 'SUCCESS' });
	});
});
