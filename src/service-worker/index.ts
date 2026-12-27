import { version } from '$app/env';
import { assets, immutable } from '$app/manifest';
import { self } from '$app/service-worker';

const CACHE = `homequest-${version}`;
const PRECACHE = [...immutable, ...assets]
	.map(({ path }) => new URL(path, self.registration.scope).pathname)
	.filter((path) => !path.startsWith('/icons/'));

self.addEventListener('install', (event) => {
	event.waitUntil(
		caches
			.open(CACHE)
			.then((cache) => cache.addAll(PRECACHE))
			.then(() => self.skipWaiting())
	);
});

self.addEventListener('activate', (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
			.then(() => self.clients.claim())
	);
});

self.addEventListener('fetch', (event) => {
	if (event.request.method !== 'GET') return;

	const url = new URL(event.request.url);
	if (url.origin !== self.location.origin || !PRECACHE.includes(url.pathname)) return;

	event.respondWith(caches.match(event.request).then((cached) => cached ?? fetch(event.request)));
});
