import { DEFAULT_MASCOT } from '@homequest/domain';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { AppIcon } = vi.hoisted(() => ({
	AppIcon: {
		getName: vi.fn<() => Promise<{ value: string | null }>>(),
		isSupported: vi.fn<() => Promise<{ value: boolean }>>(),
		change: vi.fn<(options: { name: string; disable: string[]; suppressNotification: boolean }) => Promise<void>>()
	}
}));

vi.mock('#lib/native/platform.ts', () => ({ isNative: true }));
vi.mock('@capacitor-community/app-icon', () => ({ AppIcon }));

import { matchAppIcon } from './app-icon.ts';

beforeEach(() => {
	AppIcon.getName.mockReset();
	AppIcon.isSupported.mockReset();
	AppIcon.change.mockReset();
	AppIcon.isSupported.mockResolvedValue({ value: true });
});

describe('matchAppIcon on native', () => {
	it('switches to the mascot icon and disables the other mascots', async () => {
		AppIcon.getName.mockResolvedValue({ value: 'mousse' });

		await matchAppIcon('tison');

		expect(AppIcon.change).toHaveBeenCalledWith({
			name: 'tison',
			disable: ['mousse', 'bzou', 'octave', 'piou'],
			suppressNotification: true
		});
	});

	it('does nothing when the icon already matches the mascot', async () => {
		AppIcon.getName.mockResolvedValue({ value: 'tison' });

		await matchAppIcon('tison');

		expect(AppIcon.change).not.toHaveBeenCalled();
	});

	it('does nothing when alternate icons are not supported', async () => {
		AppIcon.getName.mockResolvedValue({ value: 'mousse' });
		AppIcon.isSupported.mockResolvedValue({ value: false });

		await matchAppIcon('tison');

		expect(AppIcon.change).not.toHaveBeenCalled();
	});

	it('treats a missing icon name as the default mascot', async () => {
		AppIcon.getName.mockResolvedValue({ value: null });

		await matchAppIcon(DEFAULT_MASCOT);

		expect(AppIcon.change).not.toHaveBeenCalled();
	});

	it('switches away from the default mascot when no icon name is set', async () => {
		AppIcon.getName.mockResolvedValue({ value: null });

		await matchAppIcon('tison');

		expect(AppIcon.change).toHaveBeenCalledWith(expect.objectContaining({ name: 'tison' }));
	});
});
