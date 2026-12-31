import { env } from 'cloudflare:workers';
import { eq } from 'drizzle-orm';
import { hc } from 'hono/client';
import type { TaskInput } from '@homequest/domain';
import { app, type AppType } from '../src/app.ts';
import { createAuth } from '../src/lib/auth.ts';
import { openDb } from '../src/lib/db/index.ts';
import { households, members } from '../src/lib/db/schema.ts';

export const ORIGIN = 'https://homequest.test';

export const db = openDb(env.DB);

export async function fetchApi(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
	return app.request(input, init, env);
}

export const TRUSTED_ORIGIN = 'https://homequest.kyufondation.workers.dev';

export const cookieOf = (response: Response) =>
	response.headers
		.getSetCookie()
		.map((cookie) => cookie.split(';')[0])
		.join('; ');

export function connect(cookie?: string) {
	return hc<AppType>(ORIGIN, {
		headers: cookie ? { Cookie: cookie, Origin: TRUSTED_ORIGIN } : {},
		fetch: fetchApi
	});
}

export type Client = ReturnType<typeof connect>;

type Options = { points?: number; timezone?: string; names?: string[] };

async function signUp(name: string): Promise<{ userId: string; cookie: string }> {
	const auth = createAuth(env);
	const email = `user-${crypto.randomUUID()}@homequest.test`;
	const response = await auth.api.signUpEmail({
		body: { name, email, password: 'mot-de-passe-test' },
		headers: new Headers(),
		asResponse: true
	});
	if (!response.ok) throw new Error(`sign-up failed: ${await response.text()}`);
	const cookie = cookieOf(response);
	if (!cookie) throw new Error('sign-up returned no session cookie');
	const { user } = (await response.json()) as { user: { id: string } };
	return { userId: user.id, cookie };
}

export async function signUpUser(name: string) {
	const { userId, cookie } = await signUp(name);
	return { userId, cookie, client: connect(cookie) };
}

export async function openHousehold({ points = 0, timezone = 'Europe/Paris', names = ['Alex', 'Sam'] }: Options = {}) {
	const householdId = crypto.randomUUID();
	await db.insert(households).values({
		id: householdId,
		name: 'La cabane',
		nameKey: householdId,
		timezone,
		pointsBalance: points
	});

	const people: { id: string; name: string; client: Client }[] = [];
	for (const [index, name] of names.entries()) {
		const { userId, cookie } = await signUp(name);
		const id = crypto.randomUUID();
		await db
			.insert(members)
			.values({ id, householdId, name, color: '#58A57B', userId, createdAt: new Date(Date.now() + index) });
		people.push({ id, name, client: connect(cookie) });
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
	startOn: '2026-03-10',
	shared: false
};
