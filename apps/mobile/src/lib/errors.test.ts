import { afterEach, describe, expect, it, vi } from 'vitest';
import { describeFailure, FriendlyError, OFFLINE_MESSAGE, SERVER_FAILURE_MESSAGE } from './errors.ts';

const connection = (onLine: boolean) => vi.stubGlobal('navigator', { onLine });

afterEach(() => vi.unstubAllGlobals());

describe('describeFailure', () => {
	it('repeats a friendly message word for word', () => {
		connection(true);

		expect(describeFailure(new FriendlyError('Ce lien vient de servir.'))).toBe('Ce lien vient de servir.');
	});

	it('keeps a friendly message even when offline', () => {
		connection(false);

		expect(describeFailure(new FriendlyError('Copie impossible ici.'))).toBe('Copie impossible ici.');
	});

	it('blames our side when an unknown failure happens online', () => {
		connection(true);

		expect(describeFailure(new Error('boom'))).toBe(SERVER_FAILURE_MESSAGE);
	});

	it('blames the connection when an unknown failure happens offline', () => {
		connection(false);

		expect(describeFailure(new Error('boom'))).toBe(OFFLINE_MESSAGE);
	});
});
