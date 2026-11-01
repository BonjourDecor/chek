/* DECOR BONJOUR — офлайн-кэш приложения «Товарный чек».
   При изменении файлов увеличьте CACHE_VERSION, чтобы телефоны получили обновление. */
const CACHE_VERSION = 'db-receipt-v4';

const APP_FILES = [
    './',
    './index.html',
    './manifest.json',
    './html2canvas.min.js',
    './jspdf.umd.min.js',
    './apple-touch-icon.png',
    './icon-512.png',
    './images/logo.png'
];

self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_VERSION)
            .then(cache => cache.addAll(APP_FILES))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys()
            .then(keys => Promise.all(keys.filter(k => k !== CACHE_VERSION).map(k => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', event => {
    const req = event.request;
    if (req.method !== 'GET') return;

    // Страница: сначала сеть (чтобы приходили обновления), без интернета — из кэша
    if (req.mode === 'navigate') {
        event.respondWith(
            fetch(req)
                .then(res => {
                    const copy = res.clone();
                    caches.open(CACHE_VERSION).then(c => c.put('./index.html', copy));
                    return res;
                })
                .catch(() => caches.match('./index.html').then(r => r || caches.match('./')))
        );
        return;
    }

    // Остальное (библиотеки, иконки, шрифты Google): из кэша, параллельно обновляем
    event.respondWith(
        caches.match(req).then(cached => {
            const network = fetch(req)
                .then(res => {
                    if (res && (res.ok || res.type === 'opaque')) {
                        const copy = res.clone();
                        caches.open(CACHE_VERSION).then(c => c.put(req, copy));
                    }
                    return res;
                })
                .catch(() => cached);
            return cached || network;
        })
    );
});
