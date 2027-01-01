// Релиз — самостоятельная запись у артиста (artist.releases): свои название, тип, год, обложка и порядок.
// Трек только «входит» в релизы через releaseKeys.
function splitReleaseKey(key) { const i = key.indexOf('__'); return i < 0 ? ['', key] : [key.slice(0, i), key.slice(i + 2)]; }
function findReleaseRecord(key) {
    const [artist, title] = splitReleaseKey(key), a = artists.find(x => x.name.toLowerCase() === artist.toLowerCase());
    return a ? (a.releases || []).find(r => r.title === title) : null;
}
function sortReleaseTracks(list, rec) {
    const order = (rec && rec.order) || [], pos = t => { const i = order.indexOf(t.id); return i < 0 ? order.length + getReleaseTrackOrder(t) : i; };
    return [...list].sort((a, b) => pos(a) - pos(b) || b.streams - a.streams);
}
function mostCommon(values) {
    const count = new Map(); values.forEach(v => count.set(v, (count.get(v) || 0) + 1));
    return [...count].sort((a, b) => b[1] - a[1]).map(x => x[0])[0];
}
function getReleaseMembers() {
    const members = new Map();
    tracks.forEach(t => getTrackReleaseKeys(t).forEach(k => { if (!members.has(k)) members.set(k, []); members.get(k).push(t); }));
    return members;
}
// Перенос старых данных: у каждого релиза появляется своя запись.
function ensureReleaseRecords() {
    getReleaseMembers().forEach((list, key) => {
        const [artist, title] = splitReleaseKey(key); if (!artist || !title || findReleaseRecord(key)) return;
        const a = ensureArtist(artist, ''), own = list.filter(t => `${t.artist}__${t.album}` === key), src = own.length ? own : list;
        a.releases = [...(a.releases || []), { title, type: mostCommon(src.map(t => t.releaseType || 'Сингл')), year: mostCommon(src.map(t => t.year || 2026)), cover: mostCommon(src.map(t => t.coverUrl || '').filter(Boolean)) || '', order: sortReleaseTracks(list).map(t => t.id) }];
    });
}
function getAllReleasesMap() {
    const map = new Map();
    const add = (key, list, rec) => {
        const [artist, title] = splitReleaseKey(key), first = list[0] || {}, sorted = sortReleaseTracks(list, rec);
        map.set(key, { key, artist, title, type: (rec && rec.type) || first.releaseType || 'Сингл', year: (rec && rec.year) || first.year || 2026, cover: (rec && rec.cover) || (sorted.map(getCover).find(Boolean)) || '', tracks: sorted, hit: rec && rec.hit, isNew: Boolean(rec && rec.isNew), newAt: (rec && rec.newAt) || 0, genres: (rec && rec.genres) || [], moods: (rec && rec.moods) || [], date: (rec && rec.date) || '', pre: Boolean(rec && rec.pre), presaves: (rec && rec.presaves) || 0, deluxeOf: (rec && rec.deluxeOf) || '' });
    };
    getReleaseMembers().forEach((list, key) => add(key, list, findReleaseRecord(key)));
    artists.forEach(a => (a.releases || []).forEach(r => { const key = `${a.name}__${r.title}`; if (!map.has(key)) add(key, [], r); }));
    return map;
}
function openReleasePage(key, backTo = 'artist') { activeReleaseKey = key; activeReleaseBack = backTo; renderReleasePage(); showView('release'); }
function backFromRelease() {
    if (activeReleaseBack === 'library') showView('library');
    else if (activeReleaseBack === 'home') goHome();
    else if (activeReleaseBack === 'track' && currentTrack) openTrackPage(currentTrack.id);
    else if (activeArtistName) { renderArtistPage(); showView('artist'); }
    else goHome();
}
function mediaHeroHtml(cover, emptyIcon, kicker, title, metaHtml, subline, tagsHtml = '') {
    const bg = cover ? `style="background-image:url('${escapeAttr(cover)}')"` : '';
    return `<div class="media-hero"><div class="media-hero-bg" ${bg}></div><div class="media-hero-body"><div class="media-hero-cover" ${bg}>${cover ? '' : emptyIcon}</div><span class="media-kicker">${kicker}</span><h2 class="media-title">${title}</h2><div class="media-meta">${metaHtml}</div>${subline ? `<div class="media-sub">${subline}</div>` : ''}${tagsHtml}</div></div>`;
}
function uiIcon(name) {
    const d = {
        play: '<path d="M8 5v14l11-7z" fill="currentColor"/>', heart: '<path d="M12 20s-7-4.6-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.4-7 10-7 10z"/>',
        plus: '<path d="M12 5v14M5 12h14"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', trash: '<path d="M5 7h14M10 11v6M14 11v6M7 7l1 13h8l1-13M9 7V4h6v3"/>',
        list: '<path d="M4 6h11M4 12h11M4 18h7M18 14v7M14.5 17.5h7"/>', chart: '<path d="M5 20v-7M12 20V4M19 20v-11"/>', file: '<path d="M4 6h6l2 2h8v11H4z"/>',
        flame: '<path d="M12.6 3c.5 3-1 4.5-2.7 6.2C8 11 6 12.800 6 15.600a6 6 0 0 0 12 0c0-2.500-1.200-4.500-2.500-5.900-.2 1.400-.9 2.300-1.900 2.800.6-3.600-.1-6.900-1-9.500z"/>', disc: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/>', up: '<path d="M12 19V5M6 11l6-6 6 6"/>', down: '<path d="M12 5v14M6 13l6 6 6-6"/>', minus: '<path d="M5 12h14"/>'
    }[name];
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
}
function roundAction(icon, label, onclick, cls = '') {
    return `<button class="round-action ${cls}" onclick="${onclick}"><span class="round-action-ico">${uiIcon(icon)}</span><span class="round-action-lbl">${escapeHtml(label)}</span></button>`;
}
function openSheet(title, body) {
    document.getElementById('modal-sheet').innerHTML = `<div class="sheet-head"><strong>${escapeHtml(title)}</strong><button class="drawer-close" onclick="closeModal()">✕</button></div>${body}`;
    document.getElementById('modal-backdrop').classList.add('open');
}
function sheetItem(icon, label, onclick, cls = '') {
    return `<button class="drawer-item ${cls}" onclick="${onclick}"><span class="drawer-ico">${uiIcon(icon)}</span><span class="drawer-item-text">${escapeHtml(label)}</span></button>`;
}
function renderReleasePage() {
    const rel = getAllReleasesMap().get(activeReleaseKey), wrap = document.getElementById('release-page-content');
    if (!rel) { wrap.innerHTML = `<div class="artist-card"><p style="color:var(--text-muted)">${escapeHtml(tStr('relNotFound'))}</p></div>`; return; }
    activeArtistName = rel.artist;
    const list = rel.tracks, open = released(list), total = list.reduce((s, t) => s + (Number(t.streams) || 0), 0), isSaved = library.savedAlbums.includes(rel.key);
    const ids = JSON.stringify(open.map(t => t.id)), label = escapeAttr(jsStringLiteral(`${tStr('releaseWord')}: ${rel.title}`));
    const hero = mediaHeroHtml(rel.cover, '💿', `${escapeHtml(localizeReleaseType(rel.type))} • ${rel.date ? escapeHtml(formatDate(rel.date)) : rel.year}`, releaseTitleHtml(rel) + (rel.isNew ? ' <span class="mv mv-new">NEW</span>' : '') + hitBadge(rel), renderArtistLink(rel.artist), `${list.length} ${escapeHtml(tStr('relTracks'))} • ${total.toLocaleString()} ${escapeHtml(tStr('relStreams'))}`, renderTagChips(rel));
    const playRow = open.length ? `<div class="media-play-row"><button class="media-play" onclick="playTrack(${open[0].id}, ${ids}, ${label})">${uiIcon('play')}<span>${escapeHtml(tStr('playLbl'))}</span></button><button class="media-shuffle" aria-label="Shuffle" onclick="playTrack(${open[Math.floor(Math.random() * open.length)].id}, ${ids}, ${label})">${SHUFFLE_SVG}</button></div>` : '';
    const actions = `<div class="round-actions">${roundAction('heart', tStr(isSaved ? 'relSaved' : 'relSave'), `toggleSaveAlbum(${escapeAttr(jsStringLiteral(rel.key))}, true)`, isSaved ? 'active' : '')}${roundAction('plus', tStr('tracks'), 'openReleaseAddSheet()')}${roundAction('edit', tStr('edit'), 'openReleaseEditor()')}${roundAction('flame', tStr('hitTitle'), `openHitSheet('release', ${escapeAttr(jsStringLiteral(rel.key))})`, rel.hit ? 'active' : '')}${rel.type !== 'Сингл' && !rel.pre && !rel.deluxeOf ? roundAction('disc', tStr('deluxeCreate'), `openDeluxeModal(${escapeAttr(jsStringLiteral(rel.key))})`) : ''}${roundAction('trash', tStr('deleteLbl'), 'deleteCurrentRelease()', 'danger')}</div>`;
    const original = rel.deluxeOf && getAllReleasesMap().get(rel.deluxeOf), originalIds = original && new Set(original.tracks.map(t => t.id));
    const rows = list.map((t, i) => { const cov = getCover(t), locked = isLocked(t); return `<div class="group-row ${locked ? 'locked' : ''} ${currentTrack && currentTrack.id === t.id ? 'active' : ''}"><span class="group-num">${i + 1}</span><div class="group-thumb" style="${cov ? `background-image:url('${escapeAttr(cov)}')` : ''}">${cov ? '' : '🍷'}</div><div class="track-info" ${locked ? '' : `onclick="playTrack(${t.id}, ${ids}, ${label})"`}><div class="track-title">${locked ? '🔒 ' : ''}${escapeHtml(t.title)}${hitBadge(t)}${originalIds && !originalIds.has(t.id) ? '<span class="bonus-badge">BONUS</span>' : ''}${locked ? `<span class="soon-pill">${escapeHtml(tStr('soon'))}</span>` : ''}</div><div class="track-sub">${renderTrackArtistsHtml(t)} • ${t.streams.toLocaleString()}${!(sessionLocalAudio[t.id] || t.audioUrl) ? ` • ${escapeHtml(tStr('relNoAudio'))}` : ''}</div></div><button class="more-btn" aria-label="Menu" onclick="openReleaseTrackSheet(${t.id})">⋯</button></div>`; }).join('');
    const k = escapeAttr(jsStringLiteral(rel.key));
    const presave = rel.pre ? `<div class="presave-card presave-page">${countdownHtml(rel.date)}${presaveButtonHtml(rel.key)}${presaveCountHtml(rel)}<div class="presave-tools"><button class="btn-pill-outline" onclick="openPresaveAdd(${k})">+ ${escapeHtml(tStr('presaveAdd'))}</button><button class="btn-cherry" onclick="releaseNow(${k})">${escapeHtml(tStr('presaveRelease'))}</button></div></div>` : '';
    wrap.innerHTML = `${hero}${winsBlockHtml(rel)}${presave}${playRow}${deluxeLinksHtml(rel)}${actions}<div class="section-header"><h3 class="editorial-heading">${escapeHtml(tStr('relTracklist'))}</h3><span class="section-sub">${list.length}</span></div>${list.length ? `<div class="group-card">${rows}</div>` : ''}`;
}
function openReleaseAddSheet() {
    const rel = getAllReleasesMap().get(activeReleaseKey); if (!rel) return;
    openSheet(rel.title, `<div class="drawer-nav">${sheetItem('plus', tStr('relNewTrack').replace(/^\+\s*/, ''), 'openCreateTrackInReleaseModal()')}${sheetItem('list', tStr('relAttach').replace(/^\+\s*/, ''), 'openAttachTrackModal()')}</div>`);
}
function openReleaseTrackSheet(id) {
    const t = tracks.find(x => x.id === Number(id)); if (!t) return;
    const liked = library.likedTracks.includes(t.id);
    openSheet(t.title, `<div class="drawer-nav">${sheetItem('disc', tStr('moreDetailsLbl'), `closeModal();openTrackPage(${t.id})`)}${sheetItem('heart', tStr('statLikes') + (liked ? ' ✓' : ''), `toggleLikeTrack(${t.id});closeModal()`)}${sheetItem('up', tStr('moveUp'), `closeModal();moveReleaseTrack(${t.id}, -1)`)}${sheetItem('down', tStr('moveDown'), `closeModal();moveReleaseTrack(${t.id}, 1)`)}${sheetItem('edit', tStr('edit'), `openTrackEditor(${t.id})`)}${sheetItem('flame', tStr('hitTitle'), `openHitSheet('track', ${t.id})`)}${sheetItem('minus', tStr('removeFromRelease'), `removeTrackFromRelease(${t.id})`, 'danger')}</div>`);
}

function openCreateTrackInReleaseModal() {
    const rel = getAllReleasesMap().get(activeReleaseKey); if (!rel) return;
    collabState.releaseNew = []; collabOpenPicker.releaseNew = false;
    document.getElementById('modal-sheet').innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><strong style="font-family:var(--serif);font-size:18px;color:var(--text-dark)">${escapeHtml(rel.title)}</strong><button class="icon-btn" onclick="closeModal()">✕</button></div><div class="form-card" style="padding:0;border:none;background:transparent"><div class="form-group"><label>${escapeHtml(tStr('trackTitleLbl'))}</label><input id="rel-new-title"></div><div id="rel-new-collab-host">${renderCollabPickerHtml('releaseNew')}</div><div class="form-group"><label>${escapeHtml(tStr('audioLbl'))}</label><input id="rel-new-audio"><input type="file" id="rel-new-local-audio" accept="audio/*"><div class="upload-row"><button type="button" class="btn-pill-outline" onclick="uploadInputToGitHub('rel-new-local-audio','rel-new-audio','rel-new-audio-status','audio')">⬆ GitHub</button><span class="upload-status" id="rel-new-audio-status"></span></div></div><div class="form-group"><label>${escapeHtml(tStr('startStreamsLbl'))}</label><input type="number" id="rel-new-streams" value="1"></div><div class="form-group"><label>${escapeHtml(tStr('coverLbl'))}</label><input id="rel-new-cover" value="${escapeAttr(rel.cover || '')}"><input type="file" id="rel-new-local-cover" accept="image/*"><div class="upload-row"><button type="button" class="btn-pill-outline" onclick="uploadInputToGitHub('rel-new-local-cover','rel-new-cover','rel-new-cover-status','cover')">⬆ GitHub</button><span class="upload-status" id="rel-new-cover-status"></span></div></div><div class="form-group"><label>${escapeHtml(tStr('lyricsLbl'))}</label><textarea id="rel-new-lyrics" rows="2"></textarea></div><div id="tags-releaseNew"></div><button class="btn-cherry" onclick="saveNewTrackInRelease()">${escapeHtml(tStr('relNewTrack'))}</button></div>`;
    document.getElementById('modal-backdrop').classList.add('open');
    initTagPicker('releaseNew');
}
async function saveNewTrackInRelease() {
    const rel = getAllReleasesMap().get(activeReleaseKey); if (!rel) return;
    const title = (document.getElementById('rel-new-title').value || '').trim(); if (!title) return alert('Title required.');
    const id = Date.now(), audioUrl = normalizeAudioPath(document.getElementById('rel-new-audio').value), localAudio = document.getElementById('rel-new-local-audio').files[0];
    if (localAudio) setSessionLocalAudio(id, localAudio);
    const coverUrl = (document.getElementById('rel-new-cover').value || '').trim() || rel.cover || '', streams = rel.pre ? 0 : Math.max(0, parseInt(document.getElementById('rel-new-streams').value, 10) || 1), lyrics = (document.getElementById('rel-new-lyrics').value || '').trim();
    const featuredArtists = [...collabState.releaseNew];
    tracks.push(applyTags('releaseNew', { id, title, artist: rel.artist, featuredArtists, album: rel.title, releaseKeys: [rel.key], releaseType: rel.type, year: rel.year, audioUrl, coverUrl, streams, lyrics }));
    appendToReleaseOrder(rel, id); ensureArtist(rel.artist, coverUrl); featuredArtists.forEach(f => ensureArtist(f, ''));
    saveData(); await syncCatalogToGitHub(); closeModal(); triggerPublishCelebration(); renderReleasePage(); renderCharts(); renderVinylShelf(); renderArtistsGrid();
}
function openReleaseEditor() {
    const rel = getAllReleasesMap().get(activeReleaseKey); if (!rel) return;
    const commonFeats = rel.tracks.length && rel.tracks.every(t => JSON.stringify(getTrackFeats(t)) === JSON.stringify(getTrackFeats(rel.tracks[0]))) ? [...getTrackFeats(rel.tracks[0])] : [];
    collabState.releaseEdit = commonFeats; collabOpenPicker.releaseEdit = false;
    document.getElementById('modal-sheet').innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><strong style="font-family:var(--serif);font-size:18px;color:var(--text-dark)">${escapeHtml(tStr('edit'))}</strong><button class="icon-btn" onclick="closeModal()">✕</button></div><div class="form-card" style="padding:0;border:none;background:transparent"><div class="form-group"><label>${escapeHtml(tStr('releaseNameLbl'))}</label><input id="rel-title" value="${escapeAttr(rel.title)}"></div><div class="form-group"><label>${escapeHtml(tStr('artistNameLbl'))}</label><input id="rel-artist" value="${escapeAttr(rel.artist)}"></div><div id="rel-ed-collab-host">${renderCollabPickerHtml('releaseEdit')}</div><div class="form-group" style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" id="rel-apply-feats" style="width:auto"><label for="rel-apply-feats" style="margin:0">feat.</label></div><div class="form-group"><label>${escapeHtml(tStr('releaseTypeLbl'))}</label><select id="rel-type">${['Сингл','Альбом','Мини-альбом','OST / Саундтрек','Сборник'].map(tp => `<option value="${tp}" ${rel.type === tp ? 'selected' : ''}>${escapeHtml(localizeReleaseType(tp))}</option>`).join('')}</select></div><div class="form-group"><label>${escapeHtml(tStr('releaseYearLbl'))}</label><input type="number" id="rel-year" value="${escapeAttr(rel.year || 2026)}"></div><div class="form-group"><label>${escapeHtml(tStr('coverLbl'))}</label><input id="rel-cover" value="${escapeAttr(rel.cover || '')}"><input type="file" id="rel-cover-file" accept="image/*"><div class="upload-row"><button type="button" class="btn-pill-outline" onclick="uploadInputToGitHub('rel-cover-file','rel-cover','rel-cover-status','cover')">⬆ GitHub</button><span class="upload-status" id="rel-cover-status"></span></div></div><div class="form-group" style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" id="rel-apply-all" style="width:auto"><label for="rel-apply-all" style="margin:0">${escapeHtml(tStr('applyCoverTracks'))}</label></div>${releaseExtraHtml('rel', rel, false)}<div id="tags-releaseEdit"></div><div id="hit-releaseEdit"></div><label class="home-check"><input type="checkbox" id="rel-is-new" ${rel.isNew ? 'checked' : ''}><span>${escapeHtml(tStr('homeIsNew'))}</span></label><button class="btn-cherry" onclick="saveReleaseEditor()">${escapeHtml(tStr('relSave'))}</button></div>`;
    document.getElementById('modal-backdrop').classList.add('open');
    initTagPicker('releaseEdit', rel); initHitField('releaseEdit', 'release', rel);
}
async function saveReleaseEditor() {
    const rel = getAllReleasesMap().get(activeReleaseKey); if (!rel) return;
    const val = id => (document.getElementById(id).value || '').trim();
    const newTitle = val('rel-title') || rel.title, newArtist = val('rel-artist') || rel.artist, newType = val('rel-type'), newYear = parseInt(val('rel-year'), 10) || rel.year || 2026;
    const oldKey = rel.key, newKey = `${newArtist}__${newTitle}`;
    if (newKey !== oldKey && getAllReleasesMap().has(newKey)) return alert(tStr('releaseExists'));
    const extra = readReleaseExtra('rel'); if (!extra) return;
    let newCover = val('rel-cover');
    const coverFile = document.getElementById('rel-cover-file').files[0], applyCover = document.getElementById('rel-apply-all').checked, applyFeats = document.getElementById('rel-apply-feats').checked, chosenFeats = [...collabState.releaseEdit];
    if (coverFile) { try { newCover = await compressImageToDataUrl(coverFile, 720, 0.78); } catch {} }
    const order = rel.tracks.map(t => t.id);
    rel.tracks.forEach(t => {
        const wasPrimary = `${t.artist}__${t.album}` === oldKey;
        t.releaseKeys = [...new Set(getTrackReleaseKeys(t).map(k => k === oldKey ? newKey : k))];
        if (wasPrimary) { t.album = newTitle; t.artist = newArtist; }
        if (applyFeats) t.featuredArtists = [...chosenFeats];
        if (newCover && applyCover) { t.coverUrl = newCover; sessionLocalCover[t.id] = newCover; }
    });
    const rec = findReleaseRecord(oldKey);
    if (rec) { const owner = ensureArtist(rel.artist, ''); owner.releases = owner.releases.filter(r => r !== rec); }
    const target = ensureArtist(newArtist, newCover || '');
    const next = markNewRelease(applyHit('releaseEdit', applyTags('releaseEdit', { ...rec, title: newTitle, type: newType, year: newYear, cover: newCover, order }), rel.hit), document.getElementById('rel-is-new').checked, rel.newAt);
    // Снятая галочка «Пререлиз» означает выход релиза со всеми бонусами пресейвов.
    const releasing = rel.pre && !extra.pre;
    applyReleaseExtra(next, releasing ? { ...extra, pre: true } : extra);
    target.releases = [...(target.releases || []), next];
    if (newKey !== oldKey) {
        renameReleaseKeys(k => k === oldKey ? newKey : k);
        library.savedAlbums = [...new Set(library.savedAlbums.map(k => k === oldKey ? newKey : k))];
        activeReleaseKey = newKey;
    }
    if (applyFeats) chosenFeats.forEach(f => ensureArtist(f, ''));
    if (releasing) doRelease(target, next, extra.date && extra.date <= dayKey() ? extra.date : dayKey());
    saveData(); await syncCatalogToGitHub(); closeModal(); renderReleasePage(); renderCharts(); renderVinylShelf(); renderArtistsGrid();
}
function appendToReleaseOrder(rel, trackId) {
    const rec = findReleaseRecord(rel.key);
    if (rec) rec.order = [...rel.tracks.map(t => t.id).filter(id => id !== trackId), trackId];
}
async function moveReleaseTrack(trackId, delta) {
    const rel = getAllReleasesMap().get(activeReleaseKey), rec = rel && findReleaseRecord(rel.key); if (!rec) return;
    const ids = rel.tracks.map(t => t.id), idx = ids.indexOf(trackId), target = idx + delta;
    if (idx < 0 || target < 0 || target >= ids.length) return;
    [ids[idx], ids[target]] = [ids[target], ids[idx]]; rec.order = ids;
    saveData(); await syncCatalogToGitHub(); renderReleasePage();
}
function openAttachTrackModal() {
    const rel = getAllReleasesMap().get(activeReleaseKey); if (!rel) return;
    const existing = new Set(rel.tracks.map(t => t.id)), candidates = tracks.filter(t => !existing.has(t.id));
    document.getElementById('modal-sheet').innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><strong style="font-family:var(--serif);font-size:18px">${escapeHtml(tStr('relAttach'))}</strong><button class="icon-btn" onclick="closeModal()">✕</button></div>${candidates.length ? candidates.map(t => `<div class="release-row"><div style="flex:1;min-width:0"><div style="font-weight:700">${escapeHtml(t.title)}</div><div class="track-sub">${escapeHtml(t.artist)} • ${escapeHtml(t.album || 'Single')}</div></div><button class="btn-cherry" onclick="attachTrackToRelease(${t.id})">+</button></div>`).join('') : `<p style="color:var(--text-muted)">${escapeHtml(tStr('queueEmpty'))}</p>`}`;
    document.getElementById('modal-backdrop').classList.add('open');
}
async function attachTrackToRelease(trackId) {
    const rel = getAllReleasesMap().get(activeReleaseKey), t = tracks.find(x => x.id === trackId); if (!rel || !t) return;
    t.releaseKeys = [...new Set([...getTrackReleaseKeys(t), rel.key])];
    appendToReleaseOrder(rel, t.id);
    if (!t.coverUrl && rel.cover) t.coverUrl = rel.cover;
    saveData(); await syncCatalogToGitHub(); closeModal(); renderReleasePage(); renderCharts();
}
function forgetTracks(ids) {
    tracks = tracks.filter(t => !ids.has(t.id));
    library.likedTracks = library.likedTracks.filter(id => !ids.has(id));
    customPlaylists.forEach(pl => { pl.trackIds = pl.trackIds.filter(id => !ids.has(id)); });
    if (currentTrack && ids.has(currentTrack.id)) { currentTrack = null; isPlaying = false; audioEl.pause(); document.getElementById('player-title').textContent = tStr('pickTrack'); document.getElementById('player-bar-art').style.backgroundImage = ''; setPlayUi(); syncMediaSession(null); syncNowPlayingUi(); }
}
// Убирает трек из одного релиза, остальные релизы не трогает.
function detachTrack(t, key) {
    const keys = getTrackReleaseKeys(t).filter(k => k !== key);
    if (`${t.artist}__${t.album}` === key) {
        const own = keys.find(k => splitReleaseKey(k)[0] === t.artist);
        t.album = own ? splitReleaseKey(own)[1] : 'Single';
    }
    t.releaseKeys = keys;
    const rec = findReleaseRecord(key); if (rec && rec.order) rec.order = rec.order.filter(id => id !== t.id);
}
async function removeTrackFromRelease(trackId) {
    const t = tracks.find(x => x.id === Number(trackId)), key = activeReleaseKey; if (!t || !key) return;
    if (getTrackReleaseKeys(t).length < 2) {
        if (!confirm(`${tStr('orphanWarn')}\n${t.title}`)) return;
        forgetTracks(new Set([t.id]));
    } else detachTrack(t, key);
    saveData(); await syncCatalogToGitHub(); closeModal(); renderReleasePage(); renderCharts(); renderVinylShelf();
}
async function deleteCurrentRelease() {
    const rel = getAllReleasesMap().get(activeReleaseKey); if (!rel) return;
    const orphans = rel.tracks.filter(t => getTrackReleaseKeys(t).length < 2);
    const warn = orphans.length ? `\n\n${tStr('orphanWarn')}\n${orphans.map(t => t.title).join(', ')}` : '';
    if (!confirm(`${tStr('relDelete')} "${rel.title}"?${warn}`)) return;
    const orphanIds = new Set(orphans.map(t => t.id));
    rel.tracks.forEach(t => { if (!orphanIds.has(t.id)) detachTrack(t, rel.key); });
    forgetTracks(orphanIds);
    artists.forEach(a => { if (a.releases) a.releases = a.releases.filter(r => `${a.name}__${r.title}` !== rel.key); });
    library.savedAlbums = library.savedAlbums.filter(k => k !== rel.key);
    saveData(); await syncCatalogToGitHub(); goHome();
}




function openTrackReleasesModal(trackId) {
    const t = tracks.find(x => x.id === Number(trackId)); if (!t) return;
    const current = new Set(getTrackReleaseKeys(t));
    const all = [...getAllReleasesMap().values()].sort((a, b) => (current.has(b.key) - current.has(a.key)) || ((b.artist === t.artist) - (a.artist === t.artist)));
    openSheet(tStr('relMembership'), `<button class="btn-cherry sheet-wide" onclick="openNewReleaseModal(${t.id})">+ ${escapeHtml(tStr('newRelease'))}</button><div class="drawer-nav">${all.map(r => `<label class="pick-row"><span class="group-thumb" style="${r.cover ? `background-image:url('${escapeAttr(r.cover)}')` : ''}"></span><span class="pick-text"><b>${escapeHtml(r.title)}</b><small>${escapeHtml(r.artist)} • ${escapeHtml(localizeReleaseType(r.type))} • ${r.year}</small></span><input type="checkbox" class="tr-rel-chk" value="${escapeAttr(r.key)}" ${current.has(r.key) ? 'checked' : ''}></label>`).join('')}</div><button class="btn-cherry sheet-wide" onclick="saveTrackReleases(${t.id})">${escapeHtml(tStr('relSave'))}</button>`);
}
async function saveTrackReleases(trackId) {
    const t = tracks.find(x => x.id === Number(trackId)); if (!t) return;
    const selected = [...document.querySelectorAll('.tr-rel-chk:checked')].map(c => c.value);
    const primary = `${t.artist}__${t.album}`;
    if (!selected.includes(primary)) {
        const own = selected.find(k => splitReleaseKey(k)[0] === t.artist);
        if (own) t.album = splitReleaseKey(own)[1];
        else selected.unshift(primary); // у трека всегда остаётся хотя бы один релиз своего артиста
    }
    t.releaseKeys = [...new Set(selected)];
    saveData(); await syncCatalogToGitHub(); closeModal(); renderCharts(); renderVinylShelf();
    if (document.getElementById('view-track').classList.contains('active')) openTrackPage(t.id);
    if (document.getElementById('view-release').classList.contains('active')) renderReleasePage();
}

function openTrackEditor(id) {
    const t = tracks.find(x => x.id === Number(id)); if (!t) return;
    collabState.trackEdit = [...getTrackFeats(t)]; collabOpenPicker.trackEdit = false;
    document.getElementById('modal-sheet').innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><strong style="font-family:var(--serif);font-size:18px;color:var(--text-dark)">${escapeHtml(tStr('edit'))}</strong><button class="icon-btn" onclick="closeModal()">✕</button></div><div class="form-card" style="padding:0;border:none;background:transparent"><div class="form-group"><label>${escapeHtml(tStr('trackTitleLbl'))}</label><input id="tr-title" value="${escapeAttr(t.title)}"></div><div class="form-group"><label>${escapeHtml(tStr('artistNameLbl'))}</label><input id="tr-artist" value="${escapeAttr(t.artist)}"></div><div id="tr-collab-host">${renderCollabPickerHtml('trackEdit')}</div><div class="form-group"><label>${escapeHtml(tStr('releaseYearLbl'))}</label><input type="number" id="tr-year" value="${escapeAttr(t.year || 2026)}"></div><div class="form-group"><label>${escapeHtml(tStr('relStreams'))}</label><input type="number" id="tr-streams" value="${escapeAttr(t.streams || 0)}"></div><div class="form-group"><label>${escapeHtml(tStr('audioLbl'))}</label><input id="tr-audio" value="${escapeAttr(t.audioUrl || '')}"><input type="file" id="tr-audio-file" accept="audio/*"><div class="upload-row"><button type="button" class="btn-pill-outline" onclick="uploadInputToGitHub('tr-audio-file','tr-audio','tr-audio-status','audio')">⬆ GitHub</button><span class="upload-status" id="tr-audio-status"></span></div></div><div class="form-group"><label>${escapeHtml(tStr('coverLbl'))}</label><input id="tr-cover" value="${escapeAttr(t.coverUrl || '')}"><input type="file" id="tr-cover-file" accept="image/*"><div class="upload-row"><button type="button" class="btn-pill-outline" onclick="uploadInputToGitHub('tr-cover-file','tr-cover','tr-cover-status','cover')">⬆ GitHub</button><span class="upload-status" id="tr-cover-status"></span></div></div><div class="form-group"><label>${escapeHtml(tStr('lyricsLbl'))}</label><textarea id="tr-lyrics" rows="3">${escapeHtml(t.lyrics || '')}</textarea></div><div id="tags-trackEdit"></div><div id="hit-trackEdit"></div><button class="btn-cherry" onclick="saveTrackEditor(${t.id})">${escapeHtml(tStr('relSave'))}</button></div>`;
    document.getElementById('modal-backdrop').classList.add('open');
    initTagPicker('trackEdit', t); initHitField('trackEdit', 'track', t);
}
async function saveTrackEditor(id) {
    const t = tracks.find(x => x.id === Number(id)); if (!t) return;
    t.title = (document.getElementById('tr-title').value || '').trim() || t.title; t.featuredArtists = [...collabState.trackEdit];
    const newArtist = (document.getElementById('tr-artist').value || '').trim() || t.artist;
    if (newArtist !== t.artist) renameTrackArtist(t, newArtist);
    t.year = parseInt(document.getElementById('tr-year').value, 10) || t.year || 2026;
    t.streams = Math.max(0, parseInt(document.getElementById('tr-streams').value, 10) || 0); t.audioUrl = normalizeAudioPath(document.getElementById('tr-audio').value); t.lyrics = document.getElementById('tr-lyrics').value.trim();
    const audioFile = document.getElementById('tr-audio-file').files[0]; if (audioFile) setSessionLocalAudio(t.id, audioFile);
    let coverUrl = (document.getElementById('tr-cover').value || '').trim(); const coverFile = document.getElementById('tr-cover-file').files[0];
    if (coverFile) { try { coverUrl = await compressImageToDataUrl(coverFile, 720, 0.78); sessionLocalCover[t.id] = coverUrl; } catch { sessionLocalCover[t.id] = URL.createObjectURL(coverFile); } }
    applyTags('trackEdit', t); applyHit('trackEdit', t);
    t.coverUrl = coverUrl; ensureArtist(t.artist, coverUrl || ''); t.featuredArtists.forEach(f => ensureArtist(f, ''));
    saveData(); await syncCatalogToGitHub(); closeModal(); renderCharts(); renderVinylShelf(); renderArtistsGrid(); syncNowPlayingUi();
    if (currentTrack && currentTrack.id === t.id) syncMediaSession(t);
    if (document.getElementById('view-track').classList.contains('active')) openTrackPage(t.id);
    if (document.getElementById('view-release').classList.contains('active')) renderReleasePage();
    if (document.getElementById('view-artist').classList.contains('active')) renderArtistPage();
}

// Смена артиста у трека: его основной релиз переезжает к новому артисту.
function renameTrackArtist(t, newArtist) {
    const oldKey = `${t.artist}__${t.album}`, newKey = `${newArtist}__${t.album}`, rec = findReleaseRecord(oldKey);
    t.releaseKeys = [...new Set(getTrackReleaseKeys(t).map(k => k === oldKey ? newKey : k))];
    const oldArtist = t.artist; t.artist = newArtist;
    if (rec && !tracks.some(x => trackInRelease(x, oldKey))) {
        const from = ensureArtist(oldArtist, ''); from.releases = from.releases.filter(r => r !== rec);
        if (!findReleaseRecord(newKey)) { const to = ensureArtist(newArtist, ''); to.releases = [...(to.releases || []), rec]; }
    }
}
