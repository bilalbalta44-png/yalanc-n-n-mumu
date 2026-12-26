const CACHE_NAME = 'yalancinin-mumu-v5';
const ASSETS = [
    './',
    './index.html',
    './manifest.json',
    './css/styles.css',
    './assets/icon.svg',
    './assets/icon-192.png',
    './assets/icon-512.png',
    './data/index.js',
    './data/questions.js',
    './data/ulasim.js',
    './data/yiyecek.js',
    './data/hayvanlar.js',
    './data/teknoloji.js',
    './data/meslekler.js',
    './data/esyalar.js',
    './data/cografya.js',
    './data/sinema.js',
    './data/spor.js',
    './data/doga.js',
    './data/nsfw.js',
    './js/audio.js',
    './js/effects.js',
    './js/sharecard.js',
    './js/wakelock.js',
    './js/storage.js',
    './js/studio.js',
    './js/state.js',
    './js/ui.js',
    './js/app.js'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => cache.addAll(ASSETS))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(
                keys
                    .filter((key) => key !== CACHE_NAME)
                    .map((key) => caches.delete(key))
            )
        ).then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return;

    const url = new URL(event.request.url);
    if (url.origin !== self.location.origin) return;

    event.respondWith(
        caches.match(event.request).then((cached) => {
            const networkFetch = fetch(event.request)
                .then((response) => {
                    if (response && response.status === 200) {
                        const clone = response.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
                    }
                    return response;
                })
                .catch(() => cached);

            return cached || networkFetch;
        })
    );
});
