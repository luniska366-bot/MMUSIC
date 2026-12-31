// Главная: виниловая полка, новые релизы, «Выбор редакции» и рекомендуемые артисты.
// Плейлист на Главной: onHome + homeOrder. Новинка: isNew + newAt в записи релиза.
const HOME_LIMITS = { vinyl: 12, top: 50, artists: 8 };
const randomRanks = new Map(); // порядок «случайных» подборок держится до обновления приложения
let showAllArtists = false, activeCollection = 'top50';

function randomRank(key) { if (!randomRanks.has(key)) randomRanks.set(key, Math.random()); return randomRanks.get(key); }
function reshuffleHome() { randomRanks.clear(); renderVinylShelf(); renderArtistsGrid(); }
function coverStyle(url) { return url ? `style="background-image:url('${escapeAttr(url)}')"` : ''; }

// ---------- Полки релизов ----------
function renderVinylShelf() {
    const shelf = document.getElementById('vinyl-shelf'), sec = document.getElementById('vinyl-section'); if (!shelf || !sec) return;
    const all = [...getAllReleasesMap().values()].filter(r => r.tracks.length && !r.pre), albums = all.filter(r => r.type !== 'Сингл');
    const list = (albums.length >= 4 ? albums : all).sort((a, b) => randomRank(a.key) - randomRank(b.key)).slice(0, HOME_LIMITS.vinyl);
    sec.style.display = list.length ? 'block' : 'none';
    shelf.innerHTML = list.map(r => `<div class="vinyl-card ${currentTrack && isPlaying && r.tracks.some(t => t.id === currentTrack.id) ? 'spinning' : ''}" onclick="openReleasePage(${escapeAttr(jsStringLiteral(r.key))},'home')"><div class="vinyl-disc"><div class="vinyl-label" ${coverStyle(r.cover)}>${r.cover ? '' : '🍒'}</div></div><div class="vinyl-title">${escapeHtml(r.title)}${hitBadge(r)}</div><div class="vinyl-artist">${escapeHtml(r.artist)}</div></div>`).join('');
}
// Ставит или снимает отметку «Новинка»; дата отметки задаёт порядок на полке.
function markNewRelease(rec, on, since) {
    if (!rec) return rec;
    if (on) { rec.isNew = true; rec.newAt = since || rec.newAt || Date.now(); }
    else { delete rec.isNew; delete rec.newAt; }
    return rec;
}
function renderNewShelf() {
    const box = document.getElementById('new-shelf'); if (!box) return;
    const list = [...getAllReleasesMap().values()].filter(r => r.isNew && !r.pre).sort((a, b) => b.newAt - a.newAt);
    box.innerHTML = list.length ? `<div class="home-shelf">${list.map(r => `<div class="playlist-card home-card" onclick="openReleasePage(${escapeAttr(jsStringLiteral(r.key))},'home')"><div class="home-cover" ${coverStyle(r.cover)}>${r.cover ? '' : '💿'}<span class="new-badge">NEW</span></div><div class="home-card-title">${releaseTitleHtml(r)}${hitBadge(r)}</div><div class="home-card-sub">${escapeHtml(r.artist)} • ${escapeHtml(localizeReleaseType(r.type))}</div></div>`).join('')}</div>` : `<div class="note-card home-empty">${escapeHtml(tStr('homeNoNew'))}</div>`;
}

// ---------- Выбор редакции ----------
function homePlaylists() { return customPlaylists.filter(p => p.onHome).sort((a, b) => (a.homeOrder || 0) - (b.homeOrder || 0)); }
function setPlaylistOnHome(pl, on) {
    if (!on) { delete pl.onHome; delete pl.homeOrder; return; }
    if (pl.onHome) return;
    pl.homeOrder = Math.max(0, ...homePlaylists().map(p => p.homeOrder || 0)) + 1; pl.onHome = true;
}
function homeSwitchHtml(id, checked) { return `<label class="home-check"><input type="checkbox" id="${id}" ${checked ? 'checked' : ''}><span>${escapeHtml(tStr('homeOnHome'))}</span></label>`; }
function collectionData(id) {
    if (id === 'top50') {
        const list = top50Tracks(), day = chartDay(), byDay = chartCfg('top50').by === 'day';
        return { title: 'Top 50 Global', sub: `${tStr(byDay ? 'homeDaily' : 'periodAll')} • ${showDay(day)}`, cover: '', list, plays: new Map(list.map(t => [t.id, byDay ? periodPlays(t, 'd', day) : t.streams])) };
    }
    const pl = customPlaylists.find(p => p.id === id); if (!pl) return null;
    const list = orderedList(customChartKey(pl.id), getPlaylistTracks(pl));
    return { title: pl.title, sub: `${list.length} ${tStr('relTracks')}`, cover: pl.coverUrl || '', list, playlist: pl };
}
function homeCoverHtml(id, data) {
    if (id === 'top50') return '<div class="home-cover top50-cover"><b>TOP 50</b><span>GLOBAL</span></div>';
    if (data.cover) return `<div class="home-cover" ${coverStyle(data.cover)}></div>`;
    const cells = buildCollageCellsHtml(data.list.map(getCover));
    return `<div class="home-cover">${cells || '🎶'}</div>`;
}
function renderEditorial() {
    const box = document.getElementById('editorial-shelf'); if (!box) return;
    refreshSmartPlaylists();
    box.innerHTML = ['top50', ...homePlaylists().map(p => p.id)].map(id => {
        const d = collectionData(id);
        return `<div class="playlist-card home-card" onclick="openCollection(${id === 'top50' ? "'top50'" : id})">${homeCoverHtml(id, d)}<div class="home-card-title">${escapeHtml(d.title)}</div><div class="home-card-sub">${escapeHtml(d.sub)}</div></div>`;
    }).join('');
}
function openCollection(id) { activeCollection = id; renderCollection(); showView('collection'); }
function renderCollection() {
    const wrap = document.getElementById('collection-content'), d = wrap && collectionData(activeCollection); if (!d) return;
    const list = d.list, ids = JSON.stringify(list.map(t => t.id)), label = escapeAttr(jsStringLiteral(d.title));
    const key = customChartKey(activeCollection), board = chartCfg(key).on ? key : '';
    const hero = mediaHeroHtml(d.cover || list.map(getCover).find(Boolean) || '', '🎵', escapeHtml(tStr(d.playlist && !d.playlist.onHome ? 'playlist' : 'homeEdit')), escapeHtml(d.title), escapeHtml(d.sub), '', d.playlist ? renderTagChips(d.playlist.smart || d.playlist) : '');
    const playRow = list.length ? `<div class="media-play-row"><button class="media-play" onclick="playTrack(${list[0].id}, ${ids}, ${label})">${uiIcon('play')}<span>${escapeHtml(tStr('playLbl'))}</span></button><button class="media-shuffle" aria-label="Shuffle" onclick="playTrack(${list[Math.floor(Math.random() * list.length)].id}, ${ids}, ${label})">${SHUFFLE_SVG}</button></div>` : '';
    const rows = list.map((t, i) => { const cov = getCover(t); return `<div class="group-row ${currentTrack && currentTrack.id === t.id ? 'active' : ''}">${rankCellHtml('group-num', i + 1, board, t.id)}<div class="group-thumb" ${coverStyle(cov)}>${cov ? '' : '🍷'}</div><div class="track-info" onclick="playTrack(${t.id}, ${ids}, ${label})"><div class="track-title">${escapeHtml(t.title)}${hitBadge(t)}${board ? peakHtml(board, t.id) : ''}</div><div class="track-sub">${renderTrackArtistsHtml(t)} • ${(d.plays ? d.plays.get(t.id) : t.streams).toLocaleString()}</div></div><button class="more-btn" aria-label="Menu" onclick="openTrackPage(${t.id})">⋯</button></div>`; }).join('');
    wrap.innerHTML = `${hero}${playRow}${chartSwitchHtml(key)}${list.length ? `<div class="group-card">${rows}</div>` : `<div class="note-card home-empty">${escapeHtml(tStr('queueEmpty'))}</div>`}`;
}
// Окно порядка: что показано на Главной (со стрелками) и что ещё можно добавить.
function openHomeOrder() {
    const shown = homePlaylists(), rest = customPlaylists.filter(p => !p.onHome);
    const row = (p, i) => `<div class="release-row home-order-row"><input type="checkbox" ${p.onHome ? 'checked' : ''} aria-label="${escapeAttr(tStr('homeOnHome'))}" onchange="toggleHomePlaylist(${p.id}, this.checked)"><span class="home-order-name">${escapeHtml(p.title)}</span>${p.onHome ? `<button class="icon-btn" aria-label="${escapeAttr(tStr('moveUp'))}" ${i === 0 ? 'disabled' : ''} onclick="moveHomePlaylist(${p.id}, -1)">${uiIcon('up')}</button><button class="icon-btn" aria-label="${escapeAttr(tStr('moveDown'))}" ${i === shown.length - 1 ? 'disabled' : ''} onclick="moveHomePlaylist(${p.id}, 1)">${uiIcon('down')}</button>` : ''}</div>`;
    openSheet(tStr('homeEdit'), `<div class="release-row home-order-row"><input type="checkbox" checked disabled><span class="home-order-name">Top 50 Global</span></div>${shown.map(row).join('')}${rest.map(p => row(p, -1)).join('')}<button class="btn-cherry sheet-wide" onclick="closeModal();openSmartBuilder()">✨ ${escapeHtml(tagUi('build'))}</button>`);
}
async function afterHomeChange() { saveData(); renderEditorial(); openHomeOrder(); await syncCatalogToGitHub(); }
function toggleHomePlaylist(id, on) { const pl = customPlaylists.find(p => p.id === id); if (!pl) return; setPlaylistOnHome(pl, on); afterHomeChange(); }
function moveHomePlaylist(id, delta) {
    const list = homePlaylists(), i = list.findIndex(p => p.id === id), j = i + delta;
    if (i < 0 || j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    list.forEach((p, n) => { p.homeOrder = n + 1; });
    afterHomeChange();
}

// ---------- Артисты ----------
function artistCardHtml(a, subline) {
    const av = getArtistAvatarFallback(a);
    return `<div class="artist-card" onclick="openArtistPage(${escapeAttr(jsStringLiteral(a.name))})"><div class="artist-avatar" style="${av ? `background-image:url('${escapeAttr(av)}');--avatar-pos:${escapeAttr(a.avatarPosition || 'center 20%')}` : ''}">${av ? '' : escapeHtml(a.name[0].toUpperCase())}</div><div style="font-family:var(--serif);font-weight:700">${escapeHtml(a.name)} ${renderVerifiedBadge(a, { mini: true })}${hitBadge(a)}</div><div style="font-size:11px;color:var(--text-muted);margin-top:2px">${escapeHtml(subline)}</div></div>`;
}
// Рекомендуемые артисты: случайная подборка; кнопка «Все» раскрывает полный список.
function renderArtistsGrid() {
    const g = document.getElementById('artists-grid'); if (!g) return;
    const list = showAllArtists ? artists : [...artists].sort((a, b) => randomRank(`artist:${a.name}`) - randomRank(`artist:${b.name}`)).slice(0, HOME_LIMITS.artists);
    g.className = showAllArtists ? 'artists-grid' : 'artists-shelf';
    g.innerHTML = list.map(a => artistCardHtml(a, `${formatCompactCount(getArtistFollowers(a))} ${tStr('followersLbl')}`)).join('');
    const all = document.getElementById('all-artists-btn');
    if (all) { all.textContent = `${tStr('filterAll')} (${artists.length})`; all.classList.toggle('active', showAllArtists); all.style.display = artists.length > HOME_LIMITS.artists ? '' : 'none'; }
}
function toggleAllArtists() { showAllArtists = !showAllArtists; renderArtistsGrid(); }

// Похожие артисты: только с общими жанрами (свои, релизов и треков).
function artistGenres(a) {
    const name = a.name.toLowerCase();
    const sources = [a, ...(a.releases || []), ...tracks.filter(t => String(t.artist || '').toLowerCase() === name)];
    return new Map(sources.flatMap(s => cleanTags(s.genres, GENRE_PRESETS)).map(v => [v.toLowerCase(), v]));
}
function getGenreSimilarArtists(a) {
    const own = artistGenres(a);
    return artists.filter(x => x.name.toLowerCase() !== a.name.toLowerCase())
        .map(x => ({ artist: x, shared: [...artistGenres(x).keys()].filter(k => own.has(k)).map(k => own.get(k)) }))
        .filter(x => x.shared.length)
        .sort((x, y) => y.shared.length - x.shared.length || getArtistEffectiveListeners(y.artist) - getArtistEffectiveListeners(x.artist));
}
function similarArtistsHtml(a) {
    const list = getGenreSimilarArtists(a);
    const body = list.length ? `<div class="similar-shelf">${list.map(({ artist: s, shared }) => { const av = getArtistAvatarFallback(s); return `<div class="similar-card" onclick="openArtistPage(${escapeAttr(jsStringLiteral(s.name))})"><div class="similar-avatar" style="${av ? `background-image:url('${escapeAttr(av)}');--avatar-pos:${escapeAttr(s.avatarPosition || 'center 20%')}` : ''}">${av ? '' : escapeHtml(s.name[0].toUpperCase())}</div><div style="font-family:var(--serif);font-size:13px;font-weight:700">${escapeHtml(s.name)} ${renderVerifiedBadge(s, { mini: true })}${hitBadge(s)}</div><div class="home-card-sub">${escapeHtml(shared.join(' · '))}</div></div>`; }).join('')}</div>` : `<div class="note-card home-empty">${escapeHtml(tStr('homeNoSimilar'))}</div>`;
    return `<div class="section-header"><h3 class="editorial-heading">${escapeHtml(tStr('homeSimilar'))}</h3><span class="section-sub">${list.length}</span></div>${body}`;
}
