import { beforeEach, describe, expect, it, vi } from 'vitest';

const { Share } = vi.hoisted(() => ({
	Share: { share: vi.fn<(content: { text: string; url: string }) => Promise<unknown>>() }
}));

vi.mock('#lib/native/platform.ts', () => ({ isNative: true }));
vi.mock('@capacitor/share', () => ({ Share }));

import { canShare, share } from './share.ts';

const content = { text: 'Rejoins-moi sur HomeQuest', url: 'https://homequest.example/join/tok' };

beforeEach(() => {
	Share.share.mockReset();
	vi.stubGlobal('navigator', {});
});

describe('canShare on native', () => {
	it('can share even when the browser has no share sheet', () => {
		expect(canShare()).toBe(true);
	});
});

describe('share on native', () => {
	it('shares through the native sheet', async () => {
		Share.share.mockResolvedValue({});

		expect(await share(content)).toBe(true);
		expect(Share.share).toHaveBeenCalledWith(content);
	});

	it('still reports success when the native sheet is dismissed', async () => {
		Share.share.mockRejectedValue(new Error('cancelled'));

		expect(await share(content)).toBe(true);
	});
});
