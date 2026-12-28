import { isNative } from './platform.ts';

const loadBiometrics = async () => (await import('@aparajita/capacitor-biometric-auth')).BiometricAuth;

export async function canUseBiometrics(): Promise<boolean> {
	return isNative && (await (await loadBiometrics()).checkBiometry()).isAvailable;
}

export async function confirmWithBiometrics(reason: string): Promise<boolean> {
	if (!(await canUseBiometrics())) return false;
	return (await loadBiometrics()).authenticate({ reason, allowDeviceCredential: true }).then(
		() => true,
		() => false
	);
}
