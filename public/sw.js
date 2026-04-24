/**
 * SERVICE WORKER
 * Obsługa PWA, cache i offline functionality
 * Projekt: Aplikacja Pogodowa z Zarządzaniem Zadaniami
 */

// Wersja cache z datą - zmienia się przy każdym deploymencie
const CACHE_VERSION = new Date().toISOString().split('T')[0] + '-v3'; // YYYY-MM-DD-v3
const CACHE_NAME = `weather-app-${CACHE_VERSION}`;
const urlsToCache = [
    '/index.html',
    '/style.css',
    '/app.js',
    '/validation.js',
    '/weather.js',
    '/tasks.js',
    '/manifest.json',
    '/sw.js'
];

/**
 * Event: Install
 * Zainstalowanie Service Workera i cachowanie plików
 */
self.addEventListener('install', (event) => {
    console.log('[Service Worker] Instalacja...');

    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => {
                console.log('[Service Worker] Cache otworzony');
                return cache.addAll(urlsToCache);
            })
            .catch((error) => {
                console.error('[Service Worker] Błąd cachowania:', error);
            })
    );

    // Natychmiastowa aktywacja
    self.skipWaiting();
});

/**
 * Event: Activate
 * Czyszczenie starych cache i aktywowanie nowego
 */
self.addEventListener('activate', (event) => {
    console.log('[Service Worker] Aktywacja...');

    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cacheName) => {
                    // Usunięcie starych cache
                    if (cacheName !== CACHE_NAME) {
                        console.log('[Service Worker] Usuwanie starych cache:', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        })
    );

    // Natychmiastowe przejęcie kontroli
    self.clients.claim();
});

/**
 * Event: Fetch
 * Obsługa żądań sieciowych
 * Strategie:
 * - Network first dla: .html, .js (zawsze najnowsze)
 * - Cache first dla: .css, manifest (mogą być offline)
 * - Network first dla: /api/* (API zawsze świeże)
 */
self.addEventListener('fetch', (event) => {
    const { request } = event;
    const url = new URL(request.url);

    // Jeśli żądanie pochodzi z innego hosta, zignoruj
    if (url.origin !== location.origin) {
        return;
    }

    // Dla HTML i JS - NETWORK FIRST (zawsze najnowsze)
    if (url.pathname.endsWith('.html') || url.pathname.endsWith('.js') || url.pathname === '/') {
        event.respondWith(
            fetch(request)
                .then((response) => {
                    // Cachuj udane odpowiedzi
                    if (response.status === 200) {
                        const responseClone = response.clone();
                        caches.open(CACHE_NAME).then((cache) => {
                            cache.put(request, responseClone);
                        });
                    }
                    return response;
                })
                .catch(() => {
                    // Jeśli offline, użyj cache
                    return caches.match(request)
                        .then(cachedResponse => {
                            if (cachedResponse) return cachedResponse;
                            // Fallback - zwróć offline page
                            return new Response('Brak połączenia internetowego', {
                                status: 503,
                                statusText: 'Service Unavailable'
                            });
                        });
                })
        );
        return;
    }

    // Dla API - network first
    if (url.pathname.startsWith('/api/')) {
        event.respondWith(
            fetch(request)
                .then((response) => {
                    // Cachuj udane odpowiedzi
                    if (response.status === 200) {
                        const responseClone = response.clone();
                        caches.open(CACHE_NAME).then((cache) => {
                            cache.put(request, responseClone);
                        });
                    }
                    return response;
                })
                .catch(() => {
                    // Jeśli sieć nie dostępna, użyj cache
                    return caches.match(request);
                })
        );
        return;
    }

    // Dla CSS i static assets - CACHE FIRST (offline support)
    event.respondWith(
        caches.match(request)
            .then((cachedResponse) => {
                // Zwróć z cache jeśli dostępne
                if (cachedResponse) {
                    return cachedResponse;
                }

                // W przeciwnym razie pobierz z sieci
                return fetch(request)
                    .then((response) => {
                        // Nie cachuj jeśli odpowiedź jest nieprawidłowa
                        if (!response || response.status !== 200 || response.type === 'error') {
                            return response;
                        }

                        // Cachuj prawidłową odpowiedź
                        const responseClone = response.clone();
                        caches.open(CACHE_NAME).then((cache) => {
                            cache.put(request, responseClone);
                        });

                        return response;
                    });
            })
            .catch(() => {
                // Fallback na offline strona (jeśli by była)
                // return caches.match('/offline.html');
            })
    );
});

/**
 * Event: Message
 * Obsługa wiadomości od clientów
 */
self.addEventListener('message', (event) => {
    console.log('[Service Worker] Otrzymana wiadomość:', event.data);

    if (event.data.type === 'CLEAR_CACHE') {
        caches.delete(CACHE_NAME).then(() => {
            console.log('[Service Worker] Cache wyczyszczony');
        });
    }
});

console.log('[Service Worker] Załadowany pomyślnie');
