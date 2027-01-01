function formatCompactCount(num = 0) {
    const n = Math.max(0, Number(num) || 0);
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1).replace('.', ',').replace(/,0$/, '')}${currentLang === 'ru' ? 'м' : 'M'}`;
    if (n >= 1_000) return `${(n / 1_000).toFixed(n >= 100_000 ? 0 : 1).replace('.', ',').replace(/,0$/, '')}${currentLang === 'ru' ? 'к' : 'K'}`;
    return String(n);
}
function getArtistTrackStreams(a) { return tracks.filter(t => trackInvolvesArtist(t, a.name)).reduce((s, t) => s + (Number(t.streams) || 0), 0); }
function getArtistEffectiveListeners(a) { const own = getArtistTrackStreams(a); return (Number(a.monthlyListeners) || 0) > 0 ? Number(a.monthlyListeners) : own; }
function getArtistFollowers(a) { return Math.max(0, Number(a.followersCount) || 0); }
function getArtistWorldRank(a) { const idx = [...artists].sort((x, y) => getArtistEffectiveListeners(y) - getArtistEffectiveListeners(x)).findIndex(x => x.name.toLowerCase() === a.name.toLowerCase()); return idx >= 0 ? `#${idx + 1}` : '#1'; }
function getArtistAvatarFallback(a) { if (!a) return ''; const direct = (a.avatarUrl || '').trim(); if (direct) return direct; const trackWithCover = tracks.find(t => trackInvolvesArtist(t, a.name) && getCover(t)); return trackWithCover ? getCover(trackWithCover) : ''; }
function compressImageToDataUrl(file, maxSize = 720, quality = 0.78) {
    return new Promise((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => { const img = new Image(); img.onload = () => { const s = Math.min(1, maxSize / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.width * s)); c.height = Math.max(1, Math.round(img.height * s)); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); resolve(c.toDataURL('image/jpeg', quality)); }; img.onerror = reject; img.src = r.result; };
        r.onerror = reject; r.readAsDataURL(file);
    });
}
function clearAllCache() {
    if (!confirm(tStr('clearCacheConfirm'))) return;
    [KEY_TRACKS, KEY_ARTISTS, KEY_LIBRARY, KEY_HISTORY, KEY_CUSTOM_PLAYLISTS, KEY_UI, KEY_TAGS, KEY_AWARDS, 'mmusic_promos_v1'].forEach(k => localStorage.removeItem(k));
    tracks = []; artists = []; library = { likedTracks: [], savedAlbums: [], savedPlaylists: [] }; historyLog = []; customPlaylists = []; awards = []; uiPrefs = { headerLogoUrl: 'assets/logo-header.jpg', celebrateOnAdd: true };
    currentTrack = null; activeQueueIds = []; audioEl.pause(); applyHeaderLogo(); applyCelebrateUi(); updateHistoryBadge(); syncMediaSession(null); syncNowPlayingUi(); goHome();
}
function exportData() {
    syncPeakRanks();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ version: APP_VERSION, lang: currentLang, glassMode: document.body.dataset.glass || 'on', cherryAccents: document.body.dataset.cherry || 'on', tracks, artists, library, history: historyLog, customPlaylists, awards, tagLibrary: loadTagLibrary(), ui: uiPrefs, charts: JSON.stringify(chartBoards) }, null, 2)], { type: 'application/json' }));
    a.download = 'catalog.json'; a.click();
}
function setDockActive(tab) { document.querySelectorAll('.dock-item').forEach(el => el.classList.remove('active')); document.getElementById('dock-' + tab)?.classList.add('active'); }
function showView(view) {
    document.querySelectorAll('.page-view').forEach(v => v.classList.remove('active'));
    document.getElementById('view-' + view).classList.add('active');
    if (['home', 'charts', 'library', 'profile', 'add'].includes(view)) setDockActive(view);
    if (view === 'add') { collabState.newTrack = []; collabOpenPicker.newTrack = false; refreshCollabHost('newTrack'); initTagPicker('newTrack'); document.getElementById('new-release-extra').innerHTML = releaseExtraHtml('new', null, true); }
    if (view === 'library') renderLibrary();
    if (view === 'awards') renderAwards();
    if (view === 'history') renderHistory();
    if (view === 'charts') renderChartsTab();
    if (view === 'profile') renderProfileStats();
    if (view === 'settings') { openSettingsSection(''); applyHeaderLogo(); applyCherryAccents(document.body.dataset.cherry || 'on'); applyCelebrateUi(); loadGitHubInputs(); applyLanguage(currentLang); }
    window.scrollTo(0, 0);
}
function switchDock(tab) { tab === 'home' ? goHome() : showView(tab); }
function goHome() { renderSearchResults(); renderVinylShelf(); renderCharts(); renderArtistsGrid(); showView('home'); }

function setChartFilter(mode) {
    activeChartFilter = mode;
    document.getElementById('chart-filter-all').classList.toggle('active', mode === 'all');
    document.getElementById('chart-filter-ost').classList.toggle('active', mode === 'ost');
    renderChartsTab();
}
function renderChartsTab() {
    syncPeakRanks();
    let list = rankByPeriod(tracks);
    if (activeChartFilter === 'ost') list = list.filter(t => t.releaseType === 'OST / Саундтрек');
    const ids = list.map(t => t.id), label = tStr('charts'), board = `charts:${activeChartFilter}:${chartPeriod}`;
    document.getElementById('charts-periods').innerHTML = periodChipsHtml();
    document.getElementById('charts-tab-list').innerHTML = !list.length && chartPeriod !== 'all' ? periodEmptyHtml() : list.length ? list.map((t, i) => `<div class="track-item ${currentTrack && currentTrack.id === t.id ? 'active' : ''}">${rankCellHtml('track-rank', i + 1, board, t.id)}<div class="track-cover" style="${getCover(t) ? `background-image:url('${escapeAttr(getCover(t))}')` : ''}" onclick="playTrack(${t.id}, ${JSON.stringify(ids)}, ${escapeAttr(jsStringLiteral(label))})">${getCover(t) ? '' : '🍷'}</div><div class="track-info" onclick="playTrack(${t.id}, ${JSON.stringify(ids)}, ${escapeAttr(jsStringLiteral(label))})"><div class="track-title">${escapeHtml(t.title)}${hitBadge(t)}${peakHtml(board, t.id, chartPeriod === 'all' && activeChartFilter === 'all' ? t.peakRank : 0)}</div><div class="track-sub">${renderTrackArtistsHtml(t)} • ${escapeHtml(localizeReleaseType(t.releaseType))}</div></div><div class="track-right"><div class="streams-count">${periodPlays(t).toLocaleString()}<br><span style="font-size:10px;opacity:.75">${escapeHtml(tStr('playsWord'))}</span></div><button class="icon-btn ${library.likedTracks.includes(Number(t.id)) ? 'liked' : ''}" onclick="toggleLikeTrack(${t.id})">♥</button><button class="icon-btn" onclick="openTrackPage(${t.id})">⋮</button></div></div>`).join('') : `<div class="artist-card"><p style="color:var(--text-muted)">${escapeHtml(tStr('queueEmpty'))}</p></div>`;
}
