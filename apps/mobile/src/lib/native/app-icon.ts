import { DEFAULT_MASCOT, mascotNames, type MascotName } from '@homequest/domain';
import { isNative } from './platform.ts';

export async function matchAppIcon(mascot: MascotName): Promise<void> {
	if (!isNative) return;
	const { AppIcon } = await import('@capacitor-community/app-icon');
	const current = (await AppIcon.getName()).value ?? DEFAULT_MASCOT;
	if (current === mascot || !(await AppIcon.isSupported()).value) return;
	await AppIcon.change({
		name: mascot,
		disable: mascotNames.filter((name) => name !== mascot),
		suppressNotification: true
	});
}
