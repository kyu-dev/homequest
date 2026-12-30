import { describe, expect, it } from 'vitest';
import { inviteHeadline, inviteTokenFrom } from './invites.ts';

describe('inviteHeadline', () => {
	it('names the creator who invites', () => {
		expect(inviteHeadline({ memberName: 'Sam', householdName: 'La cabane', creatorName: 'Alex' })).toBe(
			'Alex t’attend dans « La cabane »'
		);
	});

	it('welcomes without a creator when none is known', () => {
		expect(inviteHeadline({ memberName: 'Sam', householdName: 'La cabane', creatorName: null })).toBe(
			'Bienvenue dans « La cabane »'
		);
	});
});

describe('inviteTokenFrom', () => {
	it('reads a raw code or a full invite link', () => {
		expect(inviteTokenFrom('abc_DEF-123')).toBe('abc_DEF-123');
		expect(inviteTokenFrom('https://homequest.app/join/abc_DEF-123?x=1')).toBe('abc_DEF-123');
		expect(inviteTokenFrom('  ')).toBeNull();
		expect(inviteTokenFrom('pas un code!')).toBeNull();
	});
});
