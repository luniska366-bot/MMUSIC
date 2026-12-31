// Умный поиск: треки, артисты, альбомы, плейлисты, жанры и теги. Ищет на лету по всем словам запроса.
const SEARCH_TABS = ['all', 'tracks', 'artists', 'albums', 'playlists', 'tags', 'ost'];
const SEARCH_PREVIEW = { artists: 8, albums: 5, playlists: 5, tracks: 20 };
let searchIndex = null; // сбрасывается при любом изменении данных

function searchNorm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ё/g, 'е'); }
function resetSearchIndex() { searchIndex = null; }
function tagWords(...sources) {
    return new Map(sources.flatMap(s => TAG_KINDS.flatMap(([kind]) => (s && Array.isArray(s[kind]) ? s[kind] : []))).map(v => [String(v).toLowerCase(), searchNorm(v)]));
}
function searchDoc(item, name, extra, tags, weight) {
    const tagText = [...tags.values()].join(' ');
    return { item, name: searchNorm(name), text: searchNorm([name, ...extra].join(' ')) + ' ' + tagText, tagText, tags: new Set(tags.keys()), weight };
}
function buildSearchIndex() {
    refreshSmartPlaylists();
    const records = releaseRecords(), byName = new Map(artists.map(a => [a.name.toLowerCase(), a]));
    const sum = list => list.reduce((s, t) => s + (Number(t.streams) || 0), 0);
    const trackDocs = released(tracks).map(t => {
        const tags = tagWords(t, byName.get(String(t.artist || '').toLowerCase()), ...getTrackReleaseKeys(t).map(k => records.get(k)));
        const d = searchDoc(t, t.title, [t.artist, ...getTrackFeats(t), t.album, t.releaseType, localizeReleaseType(t.releaseType)], tags, Number(t.streams) || 0);
        d.ost = t.releaseType === 'OST / Саундтрек';
        return d;
    });
    const artistDocs = artists.map(a => searchDoc(a, a.name, [], tagWords(a), getArtistEffectiveListeners(a)));
    const albumDocs = [...getAllReleasesMap().values()].map(r => searchDoc(r, r.title, [r.artist, r.type, localizeReleaseType(r.type), r.year], tagWords(records.get(r.key), byName.get(r.artist.toLowerCase())), sum(r.tracks)));
    const top = top50Tracks();
    const lists = [{ title: 'Top 50 Global', sub: tStr('homeDaily'), open: "openCollection('top50')", list: top, cover: '', tags: [] }];
    customPlaylists.forEach(p => lists.push({ title: p.title, sub: '', open: `openCollection(${p.id})`, list: getPlaylistTracks(p), cover: p.coverUrl, tags: [p, p.smart] }));
    artists.forEach(a => getArtistPlaylists(a).forEach((p, i) => {
        const list = getPlaylistTracks(p); if (!list.length) return;
        lists.push({ title: p.title, sub: a.name, open: `openSearchPlaylist(${jsStringLiteral(a.name)},${i})`, list, cover: p.coverUrl, tags: [] });
    }));
    const playlistDocs = lists.map(p => searchDoc(p, p.title, [p.sub], tagWords(...p.tags), sum(p.list)));
    return { tracks: trackDocs, artists: artistDocs, albums: albumDocs, playlists: playlistDocs };
}
function findDocs(docs, words, picked, byTagsOnly) {
    const q = words.join(' ');
    const rank = d => !q ? 0 : d.name.startsWith(q) ? 0 : d.name.includes(q) ? 1 : 2;
    return docs.filter(d => (!picked.length || picked.some(v => d.tags.has(v))) && (!byTagsOnly || d.tags.size) && words.every(w => (byTagsOnly ? d.tagText : d.text).includes(w)))
        .sort((a, b) => rank(a) - rank(b) || b.weight - a.weight);
}
function pickedTags() { const s = tagState.search; return s ? [...s.genres, ...s.moods] : []; }

function setSearchFilter(f) { activeSearchFilter = f; renderSearchResults(); }
function clearSearch() { document.getElementById('home-search-input').value = ''; activeSearchFilter = 'all'; tagState.search = emptySelection(); renderSearchResults(); }
function openSearchTags() { if (!tagState.search) tagState.search = emptySelection(); openTagSheet('search'); }
function pickSearchTag(kind, value) { tagState.search = { ...emptySelection(), [kind]: [value] }; renderSearchResults(); }
function removeSearchTag(value) { TAG_KINDS.forEach(([kind]) => { tagState.search[kind] = tagState.search[kind].filter(v => v !== value); }); renderSearchResults(); }
function openSearchPlaylist(name, idx) { activeArtistName = name; openPlaylistPage(idx); }

function searchTabsHtml() {
    const labels = { all: tStr('filterAll'), tracks: tStr('tracks'), artists: tStr('artists'), albums: tStr('albums'), playlists: tStr('playlists'), tags: tStr('byTags'), ost: 'OST' };
    const n = pickedTags().length;
    return `<div class="chips-row search-tab-row">${SEARCH_TABS.map(k => `<button type="button" class="chip-btn ${activeSearchFilter === k ? 'active' : ''}" onclick="setSearchFilter('${k}')">${escapeHtml(labels[k])}</button>`).join('')}</div>`
        + `<div class="search-tag-bar"><button type="button" class="btn-pill-outline" onclick="openSearchTags()">🏷 ${escapeHtml(tagUi('choose'))}${n ? ` (${n})` : ''}</button>${TAG_KINDS.flatMap(([kind]) => (tagState.search ? tagState.search[kind] : []).map(v => `<button type="button" class="chip-btn active" data-tag="${escapeAttr(v)}" onclick="removeSearchTag(this.dataset.tag)">${escapeHtml(tagMark(kind) + v)} ✕</button>`)).join('')}</div>`;
}
function searchTrackRows(docs) {
    const ids = JSON.stringify(docs.map(d => d.item.id));
    return `<div class="track-list">${docs.map((d, i) => { const t = d.item, cov = getCover(t); return `<div class="track-item ${currentTrack && currentTrack.id === t.id ? 'active' : ''}"><div class="track-rank">${i + 1}</div><div class="track-cover" style="${cov ? `background-image:url('${escapeAttr(cov)}')` : ''}" onclick="playTrack(${t.id}, ${ids}, 'Search')">${cov ? '' : '🍷'}</div><div class="track-info" onclick="playTrack(${t.id}, ${ids}, 'Search')"><div class="track-title">${escapeHtml(t.title)}${hitBadge(t)}</div><div class="track-sub">${renderTrackArtistsHtml(t)} • ${escapeHtml(t.album)}</div></div><button class="icon-btn" onclick="openTrackPage(${t.id})">⋮</button></div>`; }).join('')}</div>`;
}
function searchArtistCards(docs) {
    return `<div class="artists-shelf" style="margin-bottom:10px">${docs.map(({ item: a }) => { const av = getArtistAvatarFallback(a); return `<div class="artist-card" onclick="openArtistPage(${escapeAttr(jsStringLiteral(a.name))})"><div class="artist-avatar" style="${av ? `background-image:url('${escapeAttr(av)}');--avatar-pos:${escapeAttr(a.avatarPosition || 'center 20%')}` : ''}">${av ? '' : escapeHtml(a.name[0].toUpperCase())}</div><div style="font-family:var(--serif);font-weight:700">${escapeHtml(a.name)} ${renderVerifiedBadge(a, { mini: true })}${hitBadge(a)}</div></div>`; }).join('')}</div>`;
}
function searchReleaseRow(cover, title, sub, open) {
    return `<div class="release-row"><div class="release-row-main" onclick="${escapeAttr(open)}"><div class="release-cover" style="${cover ? `background-image:url('${escapeAttr(cover)}')` : ''}"></div><div style="min-width:0"><div style="font-weight:700">${title}</div><div class="track-sub">${sub}</div></div></div><button class="btn-pill-outline" onclick="${escapeAttr(open)}">›</button></div>`;
}
const searchSections = {
    artists: searchArtistCards,
    albums: docs => `<div style="margin-bottom:10px">${docs.map(({ item: r }) => searchReleaseRow(r.cover, releaseTitleHtml(r) + hitBadge(r), `${r.pre ? `${escapeHtml(tStr('soon'))} • ` : ''}${escapeHtml(r.artist)} • ${escapeHtml(localizeReleaseType(r.type))} • ${r.year}`, `openReleasePage(${jsStringLiteral(r.key)},'home')`)).join('')}</div>`,
    playlists: docs => `<div style="margin-bottom:10px">${docs.map(({ item: p }) => searchReleaseRow(p.cover || p.list.map(getCover).find(Boolean), escapeHtml(p.title), `${p.sub ? `${escapeHtml(p.sub)} • ` : ''}${p.list.length} ${escapeHtml(tStr('relTracks'))}`, p.open)).join('')}</div>`,
    tracks: searchTrackRows
};
function renderSearchResults() {
    const inp = document.getElementById('home-search-input'), wrap = document.getElementById('search-results-wrap'), btn = document.getElementById('search-clear-btn'), tabs = document.getElementById('search-tabs');
    if (!inp || !wrap || !tabs) return;
    const words = searchNorm(inp.value).replace(/#/g, ' ').split(/\s+/).filter(Boolean), picked = pickedTags().map(v => v.toLowerCase()), tab = activeSearchFilter;
    const active = words.length || picked.length || tab !== 'all';
    if (btn) btn.style.display = active ? 'inline-block' : 'none';
    tabs.innerHTML = searchTabsHtml();
    if (!active) { wrap.style.display = 'none'; wrap.innerHTML = ''; return; }
    wrap.style.display = 'block';
    // Вкладка «По тегам» без запроса: популярные теги на выбор.
    if (tab === 'tags' && !words.length && !picked.length) {
        wrap.innerHTML = `<div class="search-tag-bar">${popularTags(30).map(x => `<button type="button" class="chip-btn" data-kind="${x.kind}" data-tag="${escapeAttr(x.value)}" onclick="pickSearchTag(this.dataset.kind,this.dataset.tag)">${escapeHtml(tagMark(x.kind) + x.value)} <small>${x.count}</small></button>`).join('') || `<p class="form-hint">${escapeHtml(tagUi('nothing'))}</p>`}</div>`;
        return;
    }
    if (!searchIndex) searchIndex = buildSearchIndex();
    const labels = { artists: tStr('artists'), albums: tStr('albums'), playlists: tStr('playlists'), tracks: tStr('tracks') };
    const grouped = tab === 'all' || tab === 'tags';
    const kinds = grouped ? ['artists', 'albums', 'playlists', 'tracks'] : [tab === 'ost' ? 'tracks' : tab];
    const html = kinds.map(kind => {
        let found = findDocs(searchIndex[kind], words, picked, tab === 'tags');
        if (tab === 'ost') found = found.filter(d => d.ost);
        if (!found.length) return '';
        const shown = grouped ? found.slice(0, SEARCH_PREVIEW[kind]) : found;
        const more = shown.length < found.length && tab === 'all' ? `<button type="button" class="chip-btn" onclick="setSearchFilter('${kind}')">${escapeHtml(tStr('filterAll'))} (${found.length})</button>` : `<span class="section-sub">${found.length}</span>`;
        return `<div class="section-header"><h3 class="editorial-heading">${escapeHtml(labels[kind])}</h3>${more}</div>${searchSections[kind](tab === 'tags' ? found : shown)}`;
    }).join('');
    wrap.innerHTML = html || `<div class="note-card home-empty">${escapeHtml(tagUi('nothing'))}</div>`;
}
