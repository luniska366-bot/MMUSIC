const CACHE = 'mmusic-v1.0-2';
const SHELL = [
    './',
    'index.html',
    'manifest.json',
    'icon.png',
    'assets/logo-header.jpg',
    'data/catalog.json',
    'css/main.css',
    'css/player.css',
    'css/artist.css',
    'css/themes.css',
    'css/xmas.css',
    'css/autumn.css',
    'css/summer.css',
    'css/valentine.css',
    'css/tags.css',
    'css/home.css',
    'css/charts.css',
    'css/presave.css',
    'css/awards.css',
    'assets/valentine/bow.svg',
    'assets/valentine/envelope.svg',
    'assets/valentine/heart-soft.svg',
    'assets/valentine/lace.svg',
    'assets/valentine/petal-1.svg',
    'assets/valentine/petal-2.svg',
    'assets/valentine/rose.svg',
    'assets/valentine/ruby.svg',
    'assets/valentine/twin.svg',
    'assets/valentine/vinyl.svg',
    'assets/summer/calcada.svg',
    'assets/summer/coconut.svg',
    'assets/summer/mango.svg',
    'assets/summer/palm.svg',
    'assets/summer/sun.svg',
    'assets/summer/toucan.svg',
    'assets/summer/tropic.svg',
    'assets/autumn/crate.svg',
    'assets/autumn/honey.svg',
    'assets/autumn/cocoa.svg',
    'assets/autumn/branch.svg',
    'assets/autumn/flame.svg',
    'assets/autumn/leaf-red.svg',
    'assets/autumn/leaf-orange.svg',
    'assets/autumn/leaf-gold.svg',
    'js/config.js',
    'js/i18n/ru.js',
    'js/i18n/en.js',
    'js/i18n/languages.js',
    'js/i18n/zh.js',
    'js/i18n/fi.js',
    'js/i18n/lv.js',
    'js/i18n/da.js',
    'js/i18n/ga.js',
    'js/i18n/ar.js',
    'js/i18n/es.js',
    'js/i18n/pt-BR.js',
    'js/i18n/pt-PT.js',
    'js/i18n/fr.js',
    'js/i18n/de.js',
    'js/i18n/it.js',
    'js/i18n/pl.js',
    'js/i18n/ro.js',
    'js/i18n/sv.js',
    'js/i18n/nb.js',
    'js/i18n/el.js',
    'js/i18n/uk.js',
    'js/i18n/ko.js',
    'js/i18n/ja.js',
    'js/i18n/nl.js',
    'js/i18n/tr.js',
    'js/i18n/kk.js',
    'js/i18n/fil.js',
    'js/i18n/th.js',
    'js/i18n/bg.js',
    'js/i18n/hu.js',
    'js/i18n/et.js',
    'js/i18n/index.js',
    'js/i18n/v095.js',
    'js/i18n/v097.js',
    'js/i18n/v098.js',
    'js/i18n/v098b.js',
    'js/i18n/v100.js',
    'js/settings.js',
    'js/github.js',
    'js/appearance.js',
    'js/state.js',
    'js/data.js',
    'js/plays.js',
    'js/catalog.js',
    'js/navigation.js',
    'js/tags.js',
    'js/releases.js',
    'js/library.js',
    'js/artists.js',
    'js/home.js',
    'js/hits.js',
    'js/pages.js',
    'js/charts.js',
    'js/search.js',
    'js/presave.js',
    'js/media.js',
    'js/player.js',
    'js/custom.js',
    'js/awards.js',
    'js/main.js',
];

self.addEventListener('install', e => {
    e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
    e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

async function fromNetwork(req) {
    const res = await fetch(req, { cache: 'no-cache' });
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
