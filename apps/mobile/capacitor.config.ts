import type { CapacitorConfig } from '@capacitor/cli';

const apiOrigin = process.env.VITE_API_ORIGIN ?? 'https://homequest.kyufondation.workers.dev';

const config: CapacitorConfig = {
	appId: 'com.kyufondation.homequest',
	appName: 'HomeQuest',
	webDir: 'build',
	plugins: {
		CapacitorPasskey: { origin: apiOrigin, domains: [new URL(apiOrigin).hostname] },
		PushNotifications: { presentationOptions: ['badge', 'sound', 'alert'] }
	}
};

export default config;
