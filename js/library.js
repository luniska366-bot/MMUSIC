function setSearchFilter(f) { activeSearchFilter = f; renderSearchResults(); }
function clearSearch() { document.getElementById('home-search-input').value = ''; activeSearchFilter = 'all'; renderSearchResults(); }
function renderSearchResults() {
    const inp = document.getElementById('home-search-input'), wrap = document.getElementById('search-results-wrap'), btn = document.getElementById('search-clear-btn');
    if (!inp || !wrap) return;
    const q = inp.value.trim().toLowerCase(); if (btn) btn.style.display = q ? 'inline-block' : 'none';
    if (!q) { wrap.style.display = 'none'; wrap.innerHTML = ''; return; }
    const ma = artists.filter(a => a.name.toLowerCase().includes(q));
    const mt = tracks.filter(t => t.title.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q) || getTrackFeats(t).some(f => f.toLowerCase().includes(q)) || (t.album || '').toLowerCase().includes(q));
    const most = mt.filter(t => t.releaseType === 'OST / Саундтрек');
    const mr = [...getAllReleasesMap().values()].filter(r => r.title.toLowerCase().includes(q) || r.artist.toLowerCase().includes(q));
    const chips = [['all', tStr('filterAll')], ['tracks', tStr('tracks')], ['ost', 'OST'], ['artists', tStr('artists')], ['albums', tStr('albums')]];
    const showArtists = (activeSearchFilter === 'all' || activeSearchFilter === 'artists') && ma.length;
    const showAlbums = (activeSearchFilter === 'all' || activeSearchFilter === 'albums') && mr.length;
    const shownTracks = activeSearchFilter === 'ost' ? most : (activeSearchFilter === 'all' || activeSearchFilter === 'tracks') ? mt : [];
    const total = (activeSearchFilter === 'all') ? (ma.length + mr.length + mt.length) : activeSearchFilter === 'artists' ? ma.length : activeSearchFilter === 'albums' ? mr.length : shownTracks.length;
    const ids = shownTracks.map(t => t.id);
    wrap.style.display = 'block';
    wrap.innerHTML = `<div class="section-header"><h3 class="editorial-heading">${escapeHtml(tStr('charts'))}</h3><span class="section-sub">${total}</span></div><div class="chips-row">${chips.map(([k, l]) => `<button class="chip-btn ${activeSearchFilter === k ? 'active' : ''}" onclick="setSearchFilter('${k}')">${escapeHtml(l)}</button>`).join('')}</div>${showArtists ? `<div class="artists-shelf" style="margin-bottom:10px">${ma.map(a => { const av = getArtistAvatarFallback(a); return `<div class="artist-card" onclick="openArtistPage(${escapeAttr(jsStringLiteral(a.name))})"><div class="artist-avatar" style="${av ? `background-image:url('${escapeAttr(av)}');--avatar-pos:${escapeAttr(a.avatarPosition || 'center 20%')}` : ''}">${av ? '' : escapeHtml(a.name[0].toUpperCase())}</div><div style="font-family:var(--serif);font-weight:700">${escapeHtml(a.name)} ${renderVerifiedBadge(a, { mini: true })}</div></div>`; }).join('')}</div>` : ''}${showAlbums ? `<div style="margin-bottom:10px">${mr.map(r => `<div class="release-row"><div class="release-row-main" onclick="openReleasePage(${escapeAttr(jsStringLiteral(r.key))},'home')"><div class="release-cover" style="${r.cover ? `background-image:url('${escapeAttr(r.cover)}')` : ''}"></div><div style="min-width:0"><div style="font-weight:700">${escapeHtml(r.title)}</div><div class="track-sub">${renderArtistLink(r.artist)} • ${escapeHtml(localizeReleaseType(r.type))} • ${r.year}</div></div></div><button class="btn-pill-outline" onclick="openReleasePage(${escapeAttr(jsStringLiteral(r.key))},'home')">›</button></div>`).join('')}</div>` : ''}${shownTracks.length ? `<div class="track-list">${shownTracks.map((t, i) => `<div class="track-item"><div class="track-rank">${i + 1}</div><div class="track-cover" style="${getCover(t) ? `background-image:url('${escapeAttr(getCover(t))}')` : ''}" onclick="playTrack(${t.id}, ${JSON.stringify(ids)}, 'Search')">${getCover(t) ? '' : '🍷'}</div><div class="track-info" onclick="playTrack(${t.id}, ${JSON.stringify(ids)}, 'Search')"><div class="track-title">${escapeHtml(t.title)}${hitBadge(t)}</div><div class="track-sub">${renderTrackArtistsHtml(t)} • ${escapeHtml(t.album)}</div></div><button class="icon-btn" onclick="openTrackPage(${t.id})">⋮</button></div>`).join('')}</div>` : ''}`;
}

function backToArtist() { if (activeArtistName) { renderArtistPage(); showView('artist'); } else goHome(); }
function getCover(t) { return t.coverUrl || sessionLocalCover[t.id] || ''; }
function toggleLikeTrack(id) {
    const numId = Number(id);
    if (!Number.isFinite(numId)) return;
    const idx = library.likedTracks.findIndex(x => Number(x) === numId);
    if (idx >= 0) library.likedTracks.splice(idx, 1);
    else library.likedTracks.push(numId);
    saveData();
    renderCharts();
    syncNowPlayingUi();
    if (document.getElementById('view-library').classList.contains('active')) renderLibrary();
    if (document.getElementById('view-release').classList.contains('active')) renderReleasePage();
    if (document.getElementById('view-artist').classList.contains('active')) renderArtistPage();
    if (document.getElementById('view-profile').classList.contains('active')) renderProfileStats();
}
function toggleSaveAlbum(key, fromRelease = false) { const i = library.savedAlbums.indexOf(key); i >= 0 ? library.savedAlbums.splice(i, 1) : library.savedAlbums.push(key); saveData(); if (fromRelease) renderReleasePage(); else if (document.getElementById('view-library').classList.contains('active')) renderLibrary(); else renderArtistPage(); }
function toggleSavePlaylist(n, t) { const k = `${n}::${t}`, i = library.savedPlaylists.indexOf(k); i >= 0 ? library.savedPlaylists.splice(i, 1) : library.savedPlaylists.push(k); saveData(); if (document.getElementById('view-library').classList.contains('active')) renderLibrary(); }

function buildCollageCellsHtml(covers) { const list = (covers || []).filter(Boolean).slice(0, 4); if (!list.length) return ''; if (list.length === 1) return `<div style="position:absolute;inset:0;background-size:cover;background-position:center;background-image:url('${escapeAttr(list[0])}')"></div>`; while (list.length < 4) list.push(list[list.length - 1]); return `<div class="collage-grid" style="position:absolute;inset:0">${list.map(c => `<div class="collage-cell" style="background-image:url('${escapeAttr(c)}')"></div>`).join('')}</div>`; }
function renderPlaylistCoverHtml(pl, tracksList) {
    if (pl.coverUrl) return `<div class="pl-cover-thumb" style="background-image:url('${escapeAttr(pl.coverUrl)}')"></div>`;
    const covers = tracksList.map(getCover).filter(Boolean).slice(0, 4); if (!covers.length) return `<div class="pl-cover-thumb">🎶</div>`;
    if (covers.length === 1) return `<div class="pl-cover-thumb" style="background-image:url('${escapeAttr(covers[0])}')"></div>`;
    while (covers.length < 4) covers.push(covers[covers.length - 1]);
    return `<div class="pl-cover-thumb"><div class="collage-grid">${covers.map(c => `<div class="collage-cell" style="background-image:url('${escapeAttr(c)}')"></div>`).join('')}</div></div>`;
}
function createCustomPlaylist() { const title = (document.getElementById('new-playlist-title')?.value || '').trim(); if (!title) return alert('Title required.'); const pl = { id: Date.now(), title, coverUrl: '', trackIds: [] }; setPlaylistOnHome(pl, document.getElementById('new-playlist-home').checked); customPlaylists.unshift(pl); saveData(); renderLibrary(); syncCatalogToGitHub(); }
function openCustomPlaylistCoverEditor(pid) {
    const pl = customPlaylists.find(p => p.id === pid); if (!pl) return;
    document.getElementById('modal-sheet').innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><strong style="font-family:var(--serif);font-size:18px">${escapeHtml(pl.title)}</strong><button class="icon-btn" onclick="closeModal()">✕</button></div><div class="form-card" style="padding:0;border:none;background:transparent"><div class="form-group"><label>${escapeHtml(tStr('coverLbl'))}</label><input id="cpl-cover-url" value="${escapeAttr(pl.coverUrl || '')}"></div><div class="form-group"><label>${escapeHtml(tStr('headerLogoFile'))}</label><input type="file" id="cpl-cover-file" accept="image/*"><div class="upload-row"><button type="button" class="btn-pill-outline" onclick="uploadInputToGitHub('cpl-cover-file','cpl-cover-url','cpl-cover-status','cover')">⬆ GitHub</button><span class="upload-status" id="cpl-cover-status"></span></div></div><div id="tags-playlistEdit"></div>${homeSwitchHtml('cpl-home', pl.onHome)}<button class="btn-cherry" onclick="saveCustomPlaylistCover(${pid})">${escapeHtml(tStr('relSave'))}</button></div>`;
    document.getElementById('modal-backdrop').classList.add('open');
    initTagPicker('playlistEdit', pl);
}
async function saveCustomPlaylistCover(pid) { const pl = customPlaylists.find(p => p.id === pid); if (!pl) return; let url = (document.getElementById('cpl-cover-url').value || '').trim(); const file = document.getElementById('cpl-cover-file').files[0]; if (file) { try { url = await compressImageToDataUrl(file, 480, 0.8); } catch {} } pl.coverUrl = url; applyTags('playlistEdit', pl); setPlaylistOnHome(pl, document.getElementById('cpl-home').checked); saveData(); await syncCatalogToGitHub(); closeModal(); renderLibrary(); }
function addTrackToCustomPlaylist(pid, tid) { const pl = customPlaylists.find(p => p.id === pid); if (!pl) return; if (!pl.trackIds.includes(tid)) pl.trackIds.push(tid); saveData(); closeModal(); if (document.getElementById('view-library').classList.contains('active')) renderLibrary(); syncCatalogToGitHub(); }
function removeTrackFromCustomPlaylist(pid, tid) { const pl = customPlaylists.find(p => p.id === pid); if (!pl) return; pl.trackIds = pl.trackIds.filter(id => id !== tid); saveData(); renderLibrary(); syncCatalogToGitHub(); }
function openAddToPlaylistModal(tid) {
    const manual = customPlaylists.filter(p => !p.smart);
    if (!manual.length) return alert(tStr('queueEmpty'));
    document.getElementById('modal-sheet').innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><strong style="font-family:var(--serif);font-size:18px">${escapeHtml(tStr('trackAddPl'))}</strong><button class="icon-btn" onclick="closeModal()">✕</button></div>${manual.map(p => `<div class="release-row"><div style="flex:1"><div style="font-weight:700">${escapeHtml(p.title)}</div><div class="track-sub">${p.trackIds.length} ${escapeHtml(tStr('tracks'))}</div></div><button class="btn-cherry" onclick="addTrackToCustomPlaylist(${p.id},${tid})">+</button></div>`).join('')}`;
    document.getElementById('modal-backdrop').classList.add('open');
}
function setLibraryTab(tab) { activeLibraryTab = tab; document.querySelectorAll('#library-chips .chip-btn').forEach(b => b.classList.toggle('active', b.dataset.lib === tab)); renderLibrary(); }
function renderLibrary() {
    const wrap = document.getElementById('library-content');
    if (activeLibraryTab === 'artists') {
        const favs = artists.filter(a => a.followed);
        wrap.innerHTML = favs.length ? `<div class="artists-grid">${favs.map(a => { const av = getArtistAvatarFallback(a); return `<div class="artist-card" onclick="openArtistPage(${escapeAttr(jsStringLiteral(a.name))})"><div class="artist-avatar" style="${av ? `background-image:url('${escapeAttr(av)}');--avatar-pos:${escapeAttr(a.avatarPosition || 'center 20%')}` : ''}">${av ? '' : escapeHtml(a.name[0].toUpperCase())}</div><div style="font-family:var(--serif);font-weight:700">${escapeHtml(a.name)} ${renderVerifiedBadge(a, { mini: true })}</div></div>`; }).join('')}</div>` : `<div class="artist-card"><p style="color:var(--text-muted)">${escapeHtml(tStr('saved'))}</p></div>`;
        return;
    }
    if (activeLibraryTab === 'tracks') {
        const likedSet = new Set(library.likedTracks.map(Number));
        const liked = tracks.filter(t => likedSet.has(Number(t.id))), ids = liked.map(t => t.id);
        wrap.innerHTML = liked.length ? `<div class="track-list">${liked.map((t, i) => `<div class="track-item"><div class="track-rank">${i + 1}</div><div class="track-cover" style="${getCover(t) ? `background-image:url('${escapeAttr(getCover(t))}')` : ''}" onclick="playTrack(${t.id}, ${JSON.stringify(ids)}, 'Liked')">${getCover(t) ? '' : '🍷'}</div><div class="track-info" onclick="playTrack(${t.id}, ${JSON.stringify(ids)}, 'Liked')"><div class="track-title">${escapeHtml(t.title)}${hitBadge(t)}</div><div class="track-sub">${renderTrackArtistsHtml(t)} • ${escapeHtml(t.album)}</div></div><button class="icon-btn" onclick="openAddToPlaylistModal(${t.id})">+</button><button class="icon-btn liked" onclick="toggleLikeTrack(${t.id})">♥</button></div>`).join('')}</div>` : `<div class="artist-card"><p style="color:var(--text-muted)">${escapeHtml(tStr('saved'))}</p></div>`;
        return;
    }
    if (activeLibraryTab === 'albums') {
        const relMap = getAllReleasesMap(), saved = library.savedAlbums.map(k => relMap.get(k)).filter(Boolean);
        wrap.innerHTML = saved.length ? saved.map(r => `<div class="release-row"><div class="release-row-main" onclick="openReleasePage(${escapeAttr(jsStringLiteral(r.key))},'library')"><div class="release-cover" style="${r.cover ? `background-image:url('${escapeAttr(r.cover)}')` : ''}"></div><div style="min-width:0"><div style="font-weight:700">${escapeHtml(r.title)}</div><div class="track-sub">${renderArtistLink(r.artist)} • ${escapeHtml(localizeReleaseType(r.type))} • ${r.tracks.length}</div></div></div><button class="btn-pill-outline" onclick="toggleSaveAlbum(${escapeAttr(jsStringLiteral(r.key))})">${escapeHtml(tStr('clear'))}</button></div>`).join('') : `<div class="artist-card"><p style="color:var(--text-muted)">${escapeHtml(tStr('saved'))}</p></div>`;
        return;
    }
    refreshSmartPlaylists();
    wrap.innerHTML = `<div id="tag-feed"></div><button type="button" class="btn-cherry tag-build-btn" onclick="openSmartBuilder()">✨ ${escapeHtml(tagUi('build'))}</button><div class="form-card" style="margin-bottom:14px"><div class="setting-row"><input type="text" id="new-playlist-title" placeholder="${escapeAttr(tStr('playlist'))}"><button class="btn-cherry" onclick="createCustomPlaylist()">+</button></div>${homeSwitchHtml('new-playlist-home', false)}</div>` + customPlaylists.map(pl => {
        const list = tracks.filter(t => pl.trackIds.includes(t.id)), ids = list.map(t => t.id);
        return `<div class="note-card"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px"><div style="display:flex;align-items:center;gap:10px;min-width:0">${renderPlaylistCoverHtml(pl, list)}<div style="min-width:0"><div class="note-title" style="margin:0">${escapeHtml(pl.title)}</div><div class="track-sub">${list.length} ${escapeHtml(tStr('relTracks'))}</div>${renderTagChips(pl.smart || pl)}</div></div><div style="display:flex;gap:6px;flex-shrink:0"><button class="btn-pill-outline" onclick="${pl.smart ? 'openSmartBuilder' : 'openCustomPlaylistCoverEditor'}(${pl.id})">${escapeHtml(tStr('edit'))}</button>${list.length ? `<button class="btn-pill-outline" onclick="playTrack(${list[0].id}, ${JSON.stringify(ids)}, ${escapeAttr(jsStringLiteral(pl.title))})">▶</button>` : ''}</div></div>${list.length ? `<div class="track-list">${list.map((t, i) => `<div class="track-item"><div class="track-rank">${i + 1}</div><div class="track-info" onclick="playTrack(${t.id}, ${JSON.stringify(ids)}, ${escapeAttr(jsStringLiteral(pl.title))})"><div class="track-title">${escapeHtml(t.title)}${hitBadge(t)}</div><div class="track-sub">${renderTrackArtistsHtml(t)}</div></div>${pl.smart ? '' : `<button class="icon-btn" onclick="removeTrackFromCustomPlaylist(${pl.id},${t.id})">✕</button>`}</div>`).join('')}</div>` : ''}</div>`;
    }).join('');
    renderTagFeed();
}

function ensureArtist(name, fallbackAvatar = '') {
    let found = artists.find(a => a.name.toLowerCase() === name.toLowerCase());
    if (!found) {
        found = { name, avatarUrl: fallbackAvatar, bannerUrl: fallbackAvatar, avatarPosition: 'center 20%', bannerPosition: 'center 22%', badgeIconUrl: '', bio: '', verified: true, monthlyListeners: 0, followersCount: 100, followed: false, concerts: [], stories: [], playlists: [{ title: `${name} — Best`, isAuto: true, coverUrl: fallbackAvatar, trackIds: [] }] };
        artists.push(found);
    } else {
        if (fallbackAvatar && !found.avatarUrl) found.avatarUrl = fallbackAvatar;
        if (!Array.isArray(found.stories)) found.stories = [];
        if (!Number.isFinite(Number(found.followersCount))) found.followersCount = 100;
    }
    return found;
}
