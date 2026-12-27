const CACHE = 'mmusic-v0.8.10';
const SHELL = ['./', 'index.html', 'manifest.json', 'icon.png', 'assets/logo-header.jpg', 'data/catalog.json'];

self.addEventListener('install', e => {
    e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
    e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

async function fromNetwork(req) {
    const res = await fetch(req);
    if (res.status === 200) { const cache = await caches.open(CACHE); await cache.put(req, res.clone()); }
    return res;
}

self.addEventListener('fetch', e => {
    const req = e.request, url = new URL(req.url);
    if (req.method !== 'GET' || url.origin !== location.origin) return;
    // Аудио и видео браузер загружает сам.
    if (req.headers.has('range') || /\.(mp3|m4a|ogg|wav|mp4|webm)$/i.test(url.pathname)) return;
    if (/\.(jpe?g|png|webp|gif)$/i.test(url.pathname)) {
        // Картинки: сразу из кэша, обновление в фоне.
        const fresh = fromNetwork(req);
        e.waitUntil(fresh.catch(() => {}));
        e.respondWith(caches.match(req).then(hit => hit || fresh));
    } else {
        // Страница и каталог: сначала сеть, без интернета — кэш.
        e.respondWith(fromNetwork(req).catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || Response.error())));
    }
});
