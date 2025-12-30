/// <reference lib="webworker" />

declare const self: ServiceWorkerGlobalScope;

const CACHE_NAME = 'imageforge-v1';
const ASSETS_TO_CACHE = [
	'/',
	'/favicon.png',
	'/robots.txt'
];

// Install event - cache essential assets
self.addEventListener('install', (event) => {
	event.waitUntil(
		caches.open(CACHE_NAME).then((cache) => {
			console.log('Service Worker: Caching essential assets');
			return cache.addAll(ASSETS_TO_CACHE).catch(() => {
				// Some assets might not exist, continue anyway
				console.warn('Service Worker: Some assets not found for caching');
			});
		})
	);
	self.skipWaiting();
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
	event.waitUntil(
		caches.keys().then((cacheNames) => {
			return Promise.all(
				cacheNames.map((cacheName) => {
					if (cacheName !== CACHE_NAME) {
						console.log('Service Worker: Deleting old cache:', cacheName);
						return caches.delete(cacheName);
					}
				})
			);
		})
	);
	self.clients.claim();
});

// Fetch event - cache-first for assets, network-first for API
self.addEventListener('fetch', (event) => {
	const { request } = event;
	const url = new URL(request.url);

	// Skip non-GET requests
	if (request.method !== 'GET') {
		return;
	}

	// Network-first for API calls
	if (url.pathname.startsWith('/api/')) {
		event.respondWith(
			fetch(request)
				.then((response) => {
					// Cache successful API responses
					if (response.ok) {
						const cache = caches.open(CACHE_NAME);
						cache.then((c) => c.put(request, response.clone()));
					}
					return response;
				})
				.catch(() => {
					// Fall back to cached response if offline
					return caches.match(request).then((response) => {
						return response || new Response('Offline - API not available', { status: 503 });
					});
				})
		);
		return;
	}

	// Cache-first for everything else
	event.respondWith(
		caches.match(request).then((response) => {
			if (response) {
				return response;
			}

			return fetch(request)
				.then((response) => {
					// Don't cache if not a success response
					if (!response || response.status !== 200 || response.type === 'error') {
						return response;
					}

					const responseToCache = response.clone();
					caches.open(CACHE_NAME).then((cache) => {
						cache.put(request, responseToCache);
					});

					return response;
				})
				.catch(() => {
					// Return offline page or cached response
					return caches.match(request).then((response) => {
						return response || new Response('Offline', { status: 503 });
					});
				});
		})
	);
});

// Handle messages from clients
self.addEventListener('message', (event) => {
	console.log('Service Worker received message:', event.data);

	if (event.data && event.data.type === 'SKIP_WAITING') {
		self.skipWaiting();
	}

	if (event.data && event.data.type === 'CLEAR_CACHE') {
		caches.delete(CACHE_NAME).then(() => {
			console.log('Service Worker: Cache cleared');
		});
	}
});

export {};
