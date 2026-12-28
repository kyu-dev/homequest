import { isNative } from './platform.ts';

const DISMISSALS = ['AbortError', 'NotAllowedError'];

export const canShare = () => isNative || typeof navigator.share === 'function';

export async function share(content: { text: string; url: string }): Promise<boolean> {
	if (isNative) {
		const { Share } = await import('@capacitor/share');
		await Share.share(content).catch(() => undefined);
		return true;
	}
	return navigator.share(content).then(
		() => true,
		(cause: unknown) => cause instanceof Error && DISMISSALS.includes(cause.name)
	);
}
