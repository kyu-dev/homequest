const DISMISSALS = ['AbortError', 'NotAllowedError'];

export const canShare = () => typeof navigator.share === 'function';

export async function share(content: { text: string; url: string }): Promise<boolean> {
	return navigator.share(content).then(
		() => true,
		(cause: unknown) => cause instanceof Error && DISMISSALS.includes(cause.name)
	);
}
