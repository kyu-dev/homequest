import { env } from 'cloudflare:workers';
import { eq } from 'drizzle-orm';
import { hc } from 'hono/client';
import type { ProfileInput, TaskInput } from '@homequest/domain';
import { app, type AppType } from '../src/app.ts';
import { openDb } from '../src/lib/db/index.ts';
import { households, members, passkeys } from '../src/lib/db/schema.ts';
import { issueSession } from '../src/lib/session.ts';

export const ORIGIN = 'https://homequest.test';

export const db = openDb(env.DB);

export async function fetchApi(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
	return app.request(input, init, env);
}

export function connect(token?: string) {
	return hc<AppType>(ORIGIN, { headers: token ? { Authorization: `Bearer ${token}` } : {}, fetch: fetchApi });
}

export type Client = ReturnType<typeof connect>;

type Options = { points?: number; timezone?: string; names?: string[]; passphraseHash?: string };

export async function openHousehold({
	points = 0,
	timezone = 'Europe/Paris',
	names = ['Alex', 'Sam'],
	passphraseHash = ''
}: Options = {}) {
	const householdId = crypto.randomUUID();
	await db.insert(households).values({
		id: householdId,
		name: 'La cabane',
		nameKey: householdId,
		timezone,
		pointsBalance: points,
		passphraseHash
	});

	const people: { id: string; name: ProfileInput['name']; passkeyId: string; client: Client }[] = [];
	for (const [index, name] of names.entries()) {
		const id = crypto.randomUUID();
		const passkeyId = `passkey-${id}`;
		await db
			.insert(members)
			.values({ id, householdId, name, color: '#58A57B', createdAt: new Date(Date.now() + index) });
		await db.insert(passkeys).values({ id: passkeyId, memberId: id, publicKey: '', counter: 0 });
		people.push({
			id,
			name,
			passkeyId,
			client: connect(await issueSession(env.SESSION_SECRET, { householdId, memberId: id, passkeyId }))
		});
	}

	const [alex, sam] = people;
	if (!alex || !sam) throw new Error('A test household needs two members');
	return { id: householdId, alex, sam, readPot: () => readPot(householdId) };
}

async function readPot(householdId: string): Promise<number> {
	const household = await db.query.households.findFirst({ where: eq(households.id, householdId) });
	return household?.pointsBalance ?? Number.NaN;
}

export const dishes: TaskInput = {
	title: 'Vaisselle',
	room: 'Cuisine',
	icon: 'dishes',
	points: 10,
	recurrence: { type: 'every_n_days', interval: 1 },
	startOn: '2026-03-10'
};
