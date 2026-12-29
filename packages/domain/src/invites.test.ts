import { describe, expect, it } from 'vitest';
import { inviteTokenFrom } from './invites.ts';

describe('inviteTokenFrom', () => {
	it('reads a raw code or a full invite link', () => {
		expect(inviteTokenFrom('abc_DEF-123')).toBe('abc_DEF-123');
		expect(inviteTokenFrom('https://homequest.app/join/abc_DEF-123?x=1')).toBe('abc_DEF-123');
		expect(inviteTokenFrom('  ')).toBeNull();
		expect(inviteTokenFrom('pas un code!')).toBeNull();
	});
});
