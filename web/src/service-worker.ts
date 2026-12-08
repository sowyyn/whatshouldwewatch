/// <reference types="@sveltejs/kit" />
/// <reference no-default-lib="true"/>
/// <reference lib="esnext" />
/// <reference lib="webworker" />

// Hält die App-Hülle (Code, Schriften, Icons) offline verfügbar.
// API-Aufrufe an PocketBase gehen immer direkt ins Netz.
import { immutable, assets } from '$app/manifest';
import { version } from '$app/env';

const sw = self as unknown as ServiceWorkerGlobalScope;
const CACHE = `wsww-${version}`;
// Pfade sind relativ zum Basispfad (hier „/“)
const ASSETS = [...immutable, ...assets].map(({ path }) => '/' + path.replace(/^\//, ''));

sw.addEventListener('install', (event) => {
	event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)));
});

sw.addEventListener('activate', (event) => {
	event.waitUntil(
		caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
	);
});

sw.addEventListener('fetch', (event) => {
	const { request } = event;
	if (request.method !== 'GET') return;
	const url = new URL(request.url);
	if (url.origin !== sw.location.origin) return;

	event.respondWith(
		(async () => {
			const cache = await caches.open(CACHE);
			if (ASSETS.includes(url.pathname)) {
				const cached = await cache.match(url.pathname);
				if (cached) return cached;
			}
			try {
				return await fetch(request);
			} catch {
				// Offline: für Seitenaufrufe die App-Hülle ausliefern
				if (request.mode === 'navigate') {
					const shell = await cache.match('/index.html');
					if (shell) return shell;
				}
				throw new Error('offline');
			}
		})()
	);
});
