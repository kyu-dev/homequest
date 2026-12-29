import type { AppType } from '@homequest/api';
import { error, redirect } from '@sveltejs/kit';
import { hc, type ClientResponse } from 'hono/client';
import { FriendlyError, OFFLINE_MESSAGE } from '#lib/errors.ts';
import { isNative } from '#lib/native/platform.ts';
import { forgetToken, readToken, saveToken } from './session.ts';

const API_ORIGIN = import.meta.env.VITE_API_ORIGIN ?? '';

export class ApiError extends FriendlyError {
	constructor(
		readonly status: number,
		message: string
	) {
		super(message);
	}
}

export const webOrigin = () => API_ORIGIN || location.origin;

export const { api } = hc<AppType>(API_ORIGIN, {
	headers: async (): Promise<Record<string, string>> => {
		const token = await readToken();
		return token ? { Authorization: `Bearer ${token}` } : {};
	},
	fetch: (input: RequestInfo | URL, init?: RequestInit) =>
		fetch(input, { ...init, credentials: isNative ? 'omit' : 'include' })
});

async function readError(response: { json(): Promise<unknown> }): Promise<string> {
	const body = await response.json().catch(() => null);
	const isExplained = typeof body === 'object' && body !== null && 'error' in body;
	return isExplained ? String(body.error) : 'Ça a coincé de notre côté. Réessaie dans un instant.';
}

export async function send<T>(request: Promise<ClientResponse<T, number, 'json'>>): Promise<T> {
	const response = await request.catch(() => {
		throw new ApiError(503, OFFLINE_MESSAGE);
	});
	if (!response.ok) throw new ApiError(response.status, await readError(response));
	return response.json();
}

export async function rememberSession(response: {
	ok: boolean;
	status: number;
	headers: Headers;
	json(): Promise<unknown>;
}): Promise<void> {
	if (!response.ok) throw new ApiError(response.status, await readError(response));
	const token = response.headers.get('set-auth-token');
	if (token) await saveToken(token);
}

export async function hasSession(): Promise<boolean> {
	if (isNative) return Boolean(await readToken());
	const response = await api.auth['get-session'].$get().catch(() => null);
	if (!response?.ok) return false;
	return Boolean(await response.json());
}

export function isServerUp(): Promise<boolean> {
	return api.household.$get().then(
		({ status }) => status < 500,
		() => false
	);
}

export async function load<T>(request: () => Promise<ClientResponse<T, number, 'json'>>): Promise<T> {
	if (isNative && !(await readToken())) redirect(307, '/welcome');
	try {
		return await send(request());
	} catch (cause) {
		if (!(cause instanceof ApiError)) throw cause;
		if (cause.status === 401) {
			await forgetToken();
			redirect(307, '/welcome');
		}
		if (cause.status === 403) redirect(307, '/welcome/household');
		error(cause.status, cause.message);
	}
}
