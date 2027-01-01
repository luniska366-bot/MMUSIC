function applyImportedCatalog(data) {
    if (!data || typeof data !== 'object') return;
    if (Array.isArray(data.tracks)) tracks = data.tracks.map(t => normalizeTrackReleases({ ...t, audioUrl: normalizeAudioPath(t.audioUrl) }));
    if (Array.isArray(data.artists)) artists = sanitizeArtistsList(data.artists);
    if (data.library) { library = { ...library, ...data.library }; library.likedTracks = (library.likedTracks || []).map(Number).filter(Boolean); }
    if (Array.isArray(data.history)) historyLog = data.history;
    if (Array.isArray(data.customPlaylists)) customPlaylists = data.customPlaylists;
    if (Array.isArray(data.awards)) awards = data.awards;
    mergeTagLibrary(data.tagLibrary); mergeCharts(data.charts, true);
    if (data.ui) uiPrefs = { ...uiPrefs, ...data.ui };
    if (data.glassMode === 'off' || data.glassMode === 'on') applyGlass(data.glassMode);
    if (data.cherryAccents === 'off' || data.cherryAccents === 'on') applyCherryAccents(data.cherryAccents);
    if (SUPPORTED_LANGS.includes(data.lang)) applyLanguage(data.lang);
    saveData(); applyHeaderLogo(); applyCelebrateUi(); updateHistoryBadge(); goHome();
}
const KEY_BASE = 'mmusic_catalog_base_v1';
function hashText(str) { let h = 5381; for (let i = 0; i < str.length; i++) h = ((h * 33) ^ str.charCodeAt(i)) >>> 0; return h.toString(36); }
function catalogBase(data) {
    const map = (list, key) => Object.fromEntries((list || []).map(x => [key(x), hashText(JSON.stringify(x))]));
    return { tracks: map(data.tracks, x => String(x.id)), artists: map(data.artists, x => x.name), playlists: map(data.customPlaylists, x => String(x.id)), awards: map(data.awards, x => String(x.id)), ui: hashText(JSON.stringify(data.ui || {})), charts: hashText(String(data.charts || '')) };
}
// Берём из репозитория только то, что там изменилось; локальные добавления и правки остаются.
function mergeList(local, remote, key, base, keepLocal) {
    const result = new Map(local.map(x => [key(x), x])), remoteKeys = new Set();
    (remote || []).forEach(r => {
        const k = key(r); remoteKeys.add(k);
        const changed = base ? base[k] !== hashText(JSON.stringify(r)) : !(keepLocal && result.has(k));
        if (changed) result.set(k, result.has(k) && 'followed' in result.get(k) ? { ...r, followed: result.get(k).followed } : r);
    });
    if (base) Object.keys(base).forEach(k => { if (!remoteKeys.has(k)) result.delete(k); });
    return [...result.values()];
}
async function hydrateFromRepoCatalog() {
    try {
        const res = await fetch('data/catalog.json', { cache: 'no-store' }); if (!res.ok) return;
        const data = await res.json(), next = catalogBase(data), base = safeJsonParse(localStorage.getItem(KEY_BASE), null);
        if (!tracks.length && !artists.length) applyImportedCatalog(data);
        else {
            const owner = Boolean(ghConfig.token);
            mergeTagLibrary(data.tagLibrary);
            mergeCharts(data.charts, !owner && (!base || base.charts !== next.charts));
            tracks = mergeList(tracks, data.tracks, x => String(x.id), base && base.tracks, owner).map(t => normalizeTrackReleases({ ...t, audioUrl: normalizeAudioPath(t.audioUrl) }));
            artists = sanitizeArtistsList(mergeList(artists, data.artists, x => x.name, base && base.artists, owner));
            customPlaylists = mergeList(customPlaylists, data.customPlaylists, x => String(x.id), base && base.playlists, owner);
            awards = mergeList(awards, data.awards, x => String(x.id), base && base.awards, owner);
            if (base ? base.ui !== next.ui : !owner) uiPrefs = { ...uiPrefs, ...(data.ui || {}) };
            saveData(); applyHeaderLogo(); applyLanguage(currentLang);
        }
        localStorage.setItem(KEY_BASE, JSON.stringify(next));
    } catch (e) { console.warn('MMusic: catalog update failed', e); }
}
document.getElementById('import-json-input').addEventListener('change', async e => {
    const file = e.target.files[0]; if (!file) return;
    try { applyImportedCatalog(JSON.parse(await file.text())); alert(tStr('importedAlert')); } catch { alert('JSON error.'); }
    e.target.value = '';
});
