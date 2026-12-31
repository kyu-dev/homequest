import { beforeEach, describe, expect, it, vi } from 'vitest';
import { canShare, share } from './share.ts';

const shareSheet = vi.fn<(content: { text: string; url: string }) => Promise<void>>();
const content = { text: 'Rejoins-moi sur HomeQuest', url: 'https://homequest.example/join/tok' };
const namedError = (name: string) => Object.assign(new Error('share failed'), { name });

beforeEach(() => {
	shareSheet.mockReset();
	vi.stubGlobal('navigator', { share: shareSheet });
});

describe('canShare on the web', () => {
	it('can share when the browser offers a share sheet', () => {
		expect(canShare()).toBe(true);
	});

	it('cannot share when the browser has no share sheet', () => {
		vi.stubGlobal('navigator', {});

		expect(canShare()).toBe(false);
	});
});

describe('share on the web', () => {
	it('reports success when the share sheet completes', async () => {
		shareSheet.mockResolvedValue(undefined);

		expect(await share(content)).toBe(true);
		expect(shareSheet).toHaveBeenCalledWith(content);
	});

	it('does not treat a cancelled share as a failure', async () => {
		shareSheet.mockRejectedValue(namedError('AbortError'));

		expect(await share(content)).toBe(true);
	});

	it('does not treat a blocked share as a failure', async () => {
		shareSheet.mockRejectedValue(namedError('NotAllowedError'));

		expect(await share(content)).toBe(true);
	});

	it('reports failure for any other share error', async () => {
		shareSheet.mockRejectedValue(new TypeError('boom'));

		expect(await share(content)).toBe(false);
	});
});
