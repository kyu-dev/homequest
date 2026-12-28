import { isNative } from './platform.ts';

export async function tapFeedback() {
	if (!isNative) return void navigator.vibrate?.(15);
	const { Haptics, ImpactStyle } = await import('@capacitor/haptics');
	await Haptics.impact({ style: ImpactStyle.Light });
}

export async function successFeedback() {
	if (!isNative) return void navigator.vibrate?.([20, 40, 20]);
	const { Haptics, NotificationType } = await import('@capacitor/haptics');
	await Haptics.notification({ type: NotificationType.Success });
}
