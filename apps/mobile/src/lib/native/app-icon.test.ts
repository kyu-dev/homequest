import { describe, expect, it, vi } from 'vitest';

const { AppIcon } = vi.hoisted(() => ({
	AppIcon: {
		getName: vi.fn<() => Promise<{ value: string | null }>>(),
		isSupported: vi.fn<() => Promise<{ value: boolean }>>(),
		change: vi.fn<(options: { name: string; disable: string[]; suppressNotification: boolean }) => Promise<void>>()
	}
}));

vi.mock('@capacitor-community/app-icon', () => ({ AppIcon }));

import { matchAppIcon } from './app-icon.ts';

describe('matchAppIcon on the web', () => {
	it('leaves the icon alone, since the web follows the mascot through the manifest', async () => {
		await matchAppIcon('tison');

		expect(AppIcon.getName).not.toHaveBeenCalled();
		expect(AppIcon.change).not.toHaveBeenCalled();
	});
});
