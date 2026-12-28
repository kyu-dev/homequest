import { isNative } from './platform.ts';

export async function requestPushToken(): Promise<string | null> {
	if (!isNative) return null;
	const { PushNotifications } = await import('@capacitor/push-notifications');
	const { receive } = await PushNotifications.requestPermissions();
	if (receive !== 'granted') return null;

	const { promise, resolve } = Promise.withResolvers<string | null>();
	const listeners = await Promise.all([
		PushNotifications.addListener('registration', ({ value }) => resolve(value)),
		PushNotifications.addListener('registrationError', () => resolve(null))
	]);
	await PushNotifications.register();
	return promise.finally(() => Promise.all(listeners.map((listener) => listener.remove())));
}
