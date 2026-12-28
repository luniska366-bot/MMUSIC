function getAllReleasesMap() {
    const map = new Map();
    tracks.forEach(t => {
        const keys = getTrackReleaseKeys(t);
        keys.forEach(key => {
            const parts = key.split('__');
            const artist = parts[0] || t.artist;
            const title = parts.slice(1).join('__') || (t.album || 'Single').trim();
            if (!map.has(key)) map.set(key, { key, artist, title, type: t.releaseType || 'Сингл', year: t.year || 2026, cover: getCover(t), tracks: [] });
            const r = map.get(key);
            if (!r.tracks.some(x => x.id === t.id)) r.tracks.push(t);
            if (!r.cover && getCover(t)) r.cover = getCover(t);
        });
    });
    artists.forEach(a => (a.releases || []).forEach(r => {
        const key = `${a.name}__${r.title}`;
        if (!map.has(key)) map.set(key, { key, artist: a.name, title: r.title, type: r.type, year: r.year, cover: r.cover, tracks: [] });
        else if (!map.get(key).cover) map.get(key).cover = r.cover;
    }));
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
function renderReleasePage() {
    const rel = getAllReleasesMap().get(activeReleaseKey), wrap = document.getElementById('release-page-content');
    if (!rel) { wrap.innerHTML = `<div class="artist-card"><p style="color:var(--text-muted)">${escapeHtml(tStr('relNotFound'))}</p></div>`; return; }
    activeArtistName = rel.artist;
    const list = [...rel.tracks].sort((a, b) => getReleaseTrackOrder(a) - getReleaseTrackOrder(b) || b.streams - a.streams);
    const totalStreams = list.reduce((s, t) => s + (Number(t.streams) || 0), 0), isSaved = library.savedAlbums.includes(rel.key), promo = promos[rel.key];
    const ids = list.map(t => t.id), label = `${tStr('releaseWord')}: ${rel.title}`;
    wrap.innerHTML = `<div class="playlist-hero"><div class="playlist-hero-top"><div class="playlist-hero-cover" style="${rel.cover ? `background-image:url('${escapeAttr(rel.cover)}')` : ''}">${rel.cover ? '' : '💿'}</div><div style="min-width:0;flex:1"><div style="font-size:11px;opacity:.8;text-transform:uppercase;letter-spacing:.6px;margin-bottom:4px">${escapeHtml(localizeReleaseType(rel.type))} • ${rel.year}${promo && promo.active ? '<span class="promo-pill">PROMO</span>' : ''}</div><div style="font-family:var(--serif);font-size:25px;font-weight:700;line-height:1.1">${escapeHtml(rel.title)}</div><div class="listeners-meta" style="margin:6px 0 0">${renderArtistLink(rel.artist)}</div><div class="listeners-meta" style="margin:4px 0 0">${list.length} ${escapeHtml(tStr('relTracks'))} • ${totalStreams.toLocaleString()} ${escapeHtml(tStr('relStreams'))}</div>${promo && promo.active ? `<div style="font-size:11px;opacity:.9;margin-top:6px">${escapeHtml(tStr('relCampaign'))}: ${escapeHtml(promo.campaign || 'Active')} • ${escapeHtml(tStr('relBoost'))} +${(promo.totalBoost || 0).toLocaleString()}</div>` : ''}</div></div><div class="artist-controls"><div class="artist-controls-left">${list.length ? `<button class="shuffle-btn" onclick="playTrack(${list[Math.floor(Math.random() * list.length)].id}, ${JSON.stringify(ids)}, ${escapeAttr(jsStringLiteral(label))})">${SHUFFLE_SVG}</button>` : ''}<button class="follow-btn ${isSaved ? 'active' : ''}" onclick="toggleSaveAlbum(${escapeAttr(jsStringLiteral(rel.key))}, true)">${isSaved ? escapeHtml(tStr('relSaved')) : escapeHtml(tStr('relSave'))}</button></div>${list.length ? `<button class="play-circle-lg" onclick="playTrack(${list[0].id}, ${JSON.stringify(ids)}, ${escapeAttr(jsStringLiteral(label))})">▶</button>` : ''}</div></div><div class="release-actions-row"><button class="btn-cherry" onclick="openCreateTrackInReleaseModal()">${escapeHtml(tStr('relNewTrack'))}</button><button class="btn-pill-outline" onclick="openAttachTrackModal()">${escapeHtml(tStr('relAttach'))}</button><button class="btn-pill-outline" onclick="openReleasePromoModal()">${escapeHtml(tStr('relPromo'))}</button><button class="btn-pill-danger" onclick="deleteCurrentRelease()">${escapeHtml(tStr('relDelete'))}</button></div><div class="section-header"><h3 class="editorial-heading">${escapeHtml(tStr('relTracklist'))}</h3><span class="section-sub">${list.length}</span></div><div class="track-list">${list.map((t, i) => `<div class="track-item ${currentTrack && currentTrack.id === t.id ? 'active' : ''}"><div class="track-rank">${i + 1}</div><div class="track-info" onclick="playTrack(${t.id}, ${JSON.stringify(ids)}, ${escapeAttr(jsStringLiteral(label))})"><div class="track-title">${escapeHtml(t.title)}${!(sessionLocalAudio[t.id] || t.audioUrl) ? ` <span class="peak-pill">${escapeHtml(tStr('relNoAudio'))}</span>` : ''}</div><div class="track-sub">${renderTrackArtistsHtml(t)} • ${t.streams.toLocaleString()}</div></div><button class="icon-btn" onclick="openTrackEditor(${t.id})">✎</button><button class="icon-btn" onclick="moveReleaseTrack(${t.id}, -1)">↑</button><button class="icon-btn" onclick="moveReleaseTrack(${t.id}, 1)">↓</button><button class="icon-btn ${library.likedTracks.includes(Number(t.id)) ? 'liked' : ''}" onclick="toggleLikeTrack(${t.id})">♥</button></div>`).join('')}</div>`;
}

function openCreateTrackInReleaseModal() {
    const rel = getAllReleasesMap().get(activeReleaseKey); if (!rel) return;
    collabState.releaseNew = []; collabOpenPicker.releaseNew = false;
    document.getElementById('modal-sheet').innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><strong style="font-family:var(--serif);font-size:18px;color:var(--text-dark)">${escapeHtml(rel.title)}</strong><button class="icon-btn" onclick="closeModal()">✕</button></div><div class="form-card" style="padding:0;border:none;background:transparent"><div class="form-group"><label>${escapeHtml(tStr('trackTitleLbl'))}</label><input id="rel-new-title"></div><div id="rel-new-collab-host">${renderCollabPickerHtml('releaseNew')}</div><div class="form-group"><label>${escapeHtml(tStr('audioLbl'))}</label><input id="rel-new-audio"><input type="file" id="rel-new-local-audio" accept="audio/*"><div class="upload-row"><button type="button" class="btn-pill-outline" onclick="uploadInputToGitHub('rel-new-local-audio','rel-new-audio','rel-new-audio-status','audio')">⬆ GitHub</button><span class="upload-status" id="rel-new-audio-status"></span></div></div><div class="form-group"><label>${escapeHtml(tStr('startStreamsLbl'))}</label><input type="number" id="rel-new-streams" value="1"></div><div class="form-group"><label>${escapeHtml(tStr('coverLbl'))}</label><input id="rel-new-cover" value="${escapeAttr(rel.cover || '')}"><input type="file" id="rel-new-local-cover" accept="image/*"><div class="upload-row"><button type="button" class="btn-pill-outline" onclick="uploadInputToGitHub('rel-new-local-cover','rel-new-cover','rel-new-cover-status','cover')">⬆ GitHub</button><span class="upload-status" id="rel-new-cover-status"></span></div></div><div class="form-group"><label>${escapeHtml(tStr('lyricsLbl'))}</label><textarea id="rel-new-lyrics" rows="2"></textarea></div><button class="btn-cherry" onclick="saveNewTrackInRelease()">${escapeHtml(tStr('relNewTrack'))}</button></div>`;
    document.getElementById('modal-backdrop').classList.add('open');
}
async function saveNewTrackInRelease() {
    const rel = getAllReleasesMap().get(activeReleaseKey); if (!rel) return;
    const title = (document.getElementById('rel-new-title').value || '').trim(); if (!title) return alert('Title required.');
    const id = Date.now(), audioUrl = normalizeAudioPath(document.getElementById('rel-new-audio').value), localAudio = document.getElementById('rel-new-local-audio').files[0];
    if (localAudio) setSessionLocalAudio(id, localAudio);
    const coverUrl = (document.getElementById('rel-new-cover').value || '').trim() || rel.cover || '', streams = Math.max(0, parseInt(document.getElementById('rel-new-streams').value, 10) || 1), lyrics = (document.getElementById('rel-new-lyrics').value || '').trim();
    const maxOrder = rel.tracks.reduce((m, t) => Math.max(m, Number.isFinite(Number(t.releaseOrder)) ? Number(t.releaseOrder) : -1), -1);
    const featuredArtists = [...collabState.releaseNew];
    tracks.push({ id, title, artist: rel.artist, featuredArtists, album: rel.title, releaseKeys: [rel.key], releaseType: rel.type, year: rel.year, releaseOrder: maxOrder + 1, audioUrl, coverUrl, streams, lyrics });
    ensureArtist(rel.artist, coverUrl); featuredArtists.forEach(f => ensureArtist(f, ''));
    saveData(); await syncCatalogToGitHub(); closeModal(); triggerPublishCelebration(); renderReleasePage(); renderCharts(); renderVinylShelf(); renderArtistsGrid();
}
function openReleaseEditor() {
    const rel = getAllReleasesMap().get(activeReleaseKey); if (!rel) return;
    const commonFeats = rel.tracks.length && rel.tracks.every(t => JSON.stringify(getTrackFeats(t)) === JSON.stringify(getTrackFeats(rel.tracks[0]))) ? [...getTrackFeats(rel.tracks[0])] : [];
    collabState.releaseEdit = commonFeats; collabOpenPicker.releaseEdit = false;
    document.getElementById('modal-sheet').innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><strong style="font-family:var(--serif);font-size:18px;color:var(--text-dark)">${escapeHtml(tStr('edit'))}</strong><button class="icon-btn" onclick="closeModal()">✕</button></div><div class="form-card" style="padding:0;border:none;background:transparent"><div class="form-group"><label>${escapeHtml(tStr('releaseNameLbl'))}</label><input id="rel-title" value="${escapeAttr(rel.title)}"></div><div class="form-group"><label>${escapeHtml(tStr('artistNameLbl'))}</label><input id="rel-artist" value="${escapeAttr(rel.artist)}"></div><div id="rel-ed-collab-host">${renderCollabPickerHtml('releaseEdit')}</div><div class="form-group" style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" id="rel-apply-feats" style="width:auto"><label for="rel-apply-feats" style="margin:0">feat.</label></div><div class="form-group"><label>${escapeHtml(tStr('releaseTypeLbl'))}</label><select id="rel-type">${['Сингл','Альбом','Мини-альбом','OST / Саундтрек','Сборник'].map(tp => `<option value="${tp}" ${rel.type === tp ? 'selected' : ''}>${escapeHtml(localizeReleaseType(tp))}</option>`).join('')}</select></div><div class="form-group"><label>${escapeHtml(tStr('releaseYearLbl'))}</label><input type="number" id="rel-year" value="${escapeAttr(rel.year || 2026)}"></div><div class="form-group"><label>${escapeHtml(tStr('coverLbl'))}</label><input id="rel-cover" value="${escapeAttr(rel.cover || '')}"><input type="file" id="rel-cover-file" accept="image/*"><div class="upload-row"><button type="button" class="btn-pill-outline" onclick="uploadInputToGitHub('rel-cover-file','rel-cover','rel-cover-status','cover')">⬆ GitHub</button><span class="upload-status" id="rel-cover-status"></span></div></div><div class="form-group" style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" id="rel-apply-all" checked style="width:auto"><label for="rel-apply-all" style="margin:0">${escapeHtml(tStr('coverLbl'))}</label></div><button class="btn-cherry" onclick="saveReleaseEditor()">${escapeHtml(tStr('relSave'))}</button></div>`;
    document.getElementById('modal-backdrop').classList.add('open');
}
async function saveReleaseEditor() {
    const rel = getAllReleasesMap().get(activeReleaseKey); if (!rel) return;
    const newTitle = (document.getElementById('rel-title').value || '').trim() || rel.title, newArtist = (document.getElementById('rel-artist').value || '').trim() || rel.artist, newType = document.getElementById('rel-type').value, newYear = parseInt(document.getElementById('rel-year').value, 10) || rel.year || 2026;
    let newCover = (document.getElementById('rel-cover').value || '').trim();
    const coverFile = document.getElementById('rel-cover-file').files[0], applyAll = document.getElementById('rel-apply-all').checked, applyFeats = document.getElementById('rel-apply-feats').checked, chosenFeats = [...collabState.releaseEdit];
    if (coverFile) { try { newCover = await compressImageToDataUrl(coverFile, 720, 0.78); } catch {} }
    const oldKey = rel.key, newKey = `${newArtist}__${newTitle}`;
    rel.tracks.forEach((t, idx) => {
        const keys = getTrackReleaseKeys(t).map(k => k === oldKey ? newKey : k);
        t.releaseKeys = [...new Set(keys)];
        if (t.album === rel.title || `${t.artist}__${t.album}` === oldKey) { t.album = newTitle; t.artist = newArtist; }
        t.releaseType = newType; t.year = newYear;
        if (!Number.isFinite(Number(t.releaseOrder))) t.releaseOrder = idx;
        if (applyFeats) t.featuredArtists = [...chosenFeats];
        if (newCover && (applyAll || !t.coverUrl)) { t.coverUrl = newCover; sessionLocalCover[t.id] = newCover; }
    });
    if (oldKey !== newKey) {
        const savedIdx = library.savedAlbums.indexOf(oldKey);
        if (savedIdx >= 0) { library.savedAlbums.splice(savedIdx, 1); if (!library.savedAlbums.includes(newKey)) library.savedAlbums.push(newKey); }
        if (promos[oldKey]) { promos[newKey] = promos[oldKey]; delete promos[oldKey]; }
        activeReleaseKey = newKey;
    }
    const owner = artists.find(a => a.name === rel.artist), stored = owner && (owner.releases || []).find(r => r.title === rel.title);
    if (stored) {
        owner.releases = owner.releases.filter(r => r !== stored);
        const target = ensureArtist(newArtist, '');
        target.releases = [...(target.releases || []), { title: newTitle, type: newType, year: newYear, cover: newCover || stored.cover }];
    }
    ensureArtist(newArtist, newCover || ''); if (applyFeats) chosenFeats.forEach(f => ensureArtist(f, ''));
    saveData(); await syncCatalogToGitHub(); closeModal(); renderReleasePage(); renderCharts(); renderArtistsGrid();
}
async function moveReleaseTrack(trackId, delta) {
    const rel = getAllReleasesMap().get(activeReleaseKey); if (!rel) return;
    const ordered = [...rel.tracks].sort((a, b) => getReleaseTrackOrder(a) - getReleaseTrackOrder(b) || b.streams - a.streams);
    ordered.forEach((t, i) => { t.releaseOrder = i; });
    const idx = ordered.findIndex(t => t.id === trackId), targetIdx = idx + delta;
    if (idx < 0 || targetIdx < 0 || targetIdx >= ordered.length) return;
    const tmp = ordered[idx].releaseOrder; ordered[idx].releaseOrder = ordered[targetIdx].releaseOrder; ordered[targetIdx].releaseOrder = tmp;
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
    const keys = getTrackReleaseKeys(t);
    if (!keys.includes(rel.key)) keys.push(rel.key);
    t.releaseKeys = keys;
    t.releaseOrder = rel.tracks.length;
    if (!t.coverUrl && rel.cover) t.coverUrl = rel.cover;
    saveData(); await syncCatalogToGitHub(); closeModal(); renderReleasePage(); renderCharts();
}
async function deleteCurrentRelease() {
    const rel = getAllReleasesMap().get(activeReleaseKey); if (!rel) return;
    if (!confirm(`${tStr('relDelete')} "${rel.title}"?`)) return;
    const orphanIds = new Set();
    tracks.forEach(t => {
        const keys = getTrackReleaseKeys(t).filter(k => k !== rel.key);
        if (!keys.length) orphanIds.add(t.id);
        else {
            t.releaseKeys = keys;
            if (`${t.artist}__${t.album}` === rel.key) {
                const nextParts = keys[0].split('__');
                t.album = nextParts.slice(1).join('__') || 'Single';
            }
        }
    });
    tracks = tracks.filter(t => !orphanIds.has(t.id));
    artists.forEach(a => { if (a.releases) a.releases = a.releases.filter(r => `${a.name}__${r.title}` !== rel.key); });
    library.likedTracks = library.likedTracks.filter(id => !orphanIds.has(id));
    library.savedAlbums = library.savedAlbums.filter(k => k !== rel.key);
    customPlaylists.forEach(pl => { pl.trackIds = pl.trackIds.filter(id => !orphanIds.has(id)); });
    delete promos[rel.key];
    if (currentTrack && orphanIds.has(currentTrack.id)) { currentTrack = null; isPlaying = false; audioEl.pause(); document.getElementById('player-title').textContent = tStr('pickTrack'); document.getElementById('play-pause-btn').textContent = '▶'; syncMediaSession(null); syncNowPlayingUi(); }
    saveData(); await syncCatalogToGitHub(); goHome();
}
function openReleasePromoModal() {
    const rel = getAllReleasesMap().get(activeReleaseKey); if (!rel) return;
    const p = promos[rel.key] || { active: false, campaign: 'Home & Top Chart', boostPerTrack: 1500, totalBoost: 0 };
    document.getElementById('modal-sheet').innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><strong style="font-family:var(--serif);font-size:18px">📣 ${escapeHtml(rel.title)}</strong><button class="icon-btn" onclick="closeModal()">✕</button></div><div class="form-card" style="padding:0;border:none;background:transparent"><div class="form-group"><label>${escapeHtml(tStr('relCampaign'))}</label><select id="promo-campaign"><option value="Home Banner">${escapeHtml(tStr('home'))}</option><option value="Chart Push">${escapeHtml(tStr('charts'))}</option><option value="Fan Target">${escapeHtml(tStr('artists'))}</option></select></div><div class="form-group"><label>${escapeHtml(tStr('relBoost'))}</label><input type="number" id="promo-boost" value="${p.boostPerTrack || 1500}" min="0" step="100"></div><button class="btn-cherry" onclick="launchReleasePromo()">${escapeHtml(tStr('promoteBtn'))}</button>${p.active ? `<button class="btn-pill-danger" onclick="stopReleasePromo()">${escapeHtml(tStr('clear'))}</button>` : ''}</div>`;
    document.getElementById('modal-backdrop').classList.add('open');
}
async function launchReleasePromo() {
    const rel = getAllReleasesMap().get(activeReleaseKey); if (!rel) return;
    const campaign = document.getElementById('promo-campaign').value, boost = Math.max(0, parseInt(document.getElementById('promo-boost').value, 10) || 0);
    rel.tracks.forEach(t => { t.streams = (Number(t.streams) || 0) + boost; });
    const prevBoost = (promos[rel.key] && promos[rel.key].totalBoost) || 0;
    promos[rel.key] = { active: true, campaign, boostPerTrack: boost, totalBoost: prevBoost + boost * rel.tracks.length, updatedAt: new Date().toLocaleDateString(currentLang) };
    saveData(); await syncCatalogToGitHub(); closeModal(); renderReleasePage(); renderCharts(); renderVinylShelf();
}
async function stopReleasePromo() { if (!activeReleaseKey || !promos[activeReleaseKey]) return; promos[activeReleaseKey].active = false; saveData(); await syncCatalogToGitHub(); closeModal(); renderReleasePage(); renderCharts(); }

function openTrackReleasesModal(trackId) {
    const t = tracks.find(x => x.id === Number(trackId)); if (!t) return;
    const currentKeys = new Set(getTrackReleaseKeys(t));
    const allRels = [...getAllReleasesMap().values()];
    document.getElementById('modal-sheet').innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><strong style="font-family:var(--serif);font-size:18px">${escapeHtml(t.title)} — ${escapeHtml(tStr('relMembership'))}</strong><button class="icon-btn" onclick="closeModal()">✕</button></div><div class="form-card" style="padding:0;border:none;background:transparent">${allRels.map(r => `<label style="display:flex;gap:8px;align-items:center;font-weight:600"><input type="checkbox" class="tr-rel-chk" value="${escapeAttr(r.key)}" ${currentKeys.has(r.key) ? 'checked' : ''} style="width:auto"><span>${escapeHtml(r.title)} <span style="opacity:.65">(${escapeHtml(r.artist)})</span></span></label>`).join('')}<div class="form-group" style="margin-top:8px"><label>${escapeHtml(tStr('extraReleasesLbl'))}</label><input id="tr-new-rel-names" placeholder="Album, Remix EP"></div><button class="btn-cherry" onclick="saveTrackReleases(${t.id})">${escapeHtml(tStr('relSave'))}</button></div>`;
    document.getElementById('modal-backdrop').classList.add('open');
}
async function saveTrackReleases(trackId) {
    const t = tracks.find(x => x.id === Number(trackId)); if (!t) return;
    const selected = [...document.querySelectorAll('.tr-rel-chk:checked')].map(c => c.value);
    const extra = (document.getElementById('tr-new-rel-names')?.value || '').split(',').map(s => s.trim()).filter(Boolean).map(name => `${t.artist}__${name}`);
    const merged = [...new Set([...selected, ...extra])];
    const primary = `${t.artist}__${(t.album || 'Single').trim()}`;
    if (!merged.includes(primary)) merged.unshift(primary);
    t.releaseKeys = merged;
    saveData(); await syncCatalogToGitHub(); closeModal();
    if (document.getElementById('view-track').classList.contains('active')) openTrackPage(t.id);
    if (document.getElementById('view-release').classList.contains('active')) renderReleasePage();
}

function openTrackEditor(id) {
    const t = tracks.find(x => x.id === Number(id)); if (!t) return;
    collabState.trackEdit = [...getTrackFeats(t)]; collabOpenPicker.trackEdit = false;
    const extraNames = getTrackReleaseKeys(t).filter(k => k !== `${t.artist}__${(t.album || 'Single').trim()}`).map(k => k.split('__').slice(1).join('__'));
    document.getElementById('modal-sheet').innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><strong style="font-family:var(--serif);font-size:18px;color:var(--text-dark)">${escapeHtml(tStr('edit'))}</strong><button class="icon-btn" onclick="closeModal()">✕</button></div><div class="form-card" style="padding:0;border:none;background:transparent"><div class="form-group"><label>${escapeHtml(tStr('trackTitleLbl'))}</label><input id="tr-title" value="${escapeAttr(t.title)}"></div><div class="form-group"><label>${escapeHtml(tStr('artistNameLbl'))}</label><input id="tr-artist" value="${escapeAttr(t.artist)}"></div><div id="tr-collab-host">${renderCollabPickerHtml('trackEdit')}</div><div class="form-group"><label>${escapeHtml(tStr('releaseNameLbl'))}</label><input id="tr-album" value="${escapeAttr(t.album || 'Single')}"></div><div class="form-group"><label>${escapeHtml(tStr('extraReleasesLbl'))}</label><input id="tr-extra-rels" value="${escapeAttr(extraNames.join(', '))}"></div><div class="form-group"><label>${escapeHtml(tStr('releaseTypeLbl'))}</label><select id="tr-type">${['Сингл','Альбом','Мини-альбом','OST / Саундтрек','Сборник'].map(tp => `<option value="${tp}" ${(t.releaseType || 'Сингл') === tp ? 'selected' : ''}>${escapeHtml(localizeReleaseType(tp))}</option>`).join('')}</select></div><div class="form-group"><label>${escapeHtml(tStr('releaseYearLbl'))}</label><input type="number" id="tr-year" value="${escapeAttr(t.year || 2026)}"></div><div class="form-group"><label>${escapeHtml(tStr('relStreams'))}</label><input type="number" id="tr-streams" value="${escapeAttr(t.streams || 0)}"></div><div class="form-group"><label>${escapeHtml(tStr('audioLbl'))}</label><input id="tr-audio" value="${escapeAttr(t.audioUrl || '')}"><input type="file" id="tr-audio-file" accept="audio/*"><div class="upload-row"><button type="button" class="btn-pill-outline" onclick="uploadInputToGitHub('tr-audio-file','tr-audio','tr-audio-status','audio')">⬆ GitHub</button><span class="upload-status" id="tr-audio-status"></span></div></div><div class="form-group"><label>${escapeHtml(tStr('coverLbl'))}</label><input id="tr-cover" value="${escapeAttr(t.coverUrl || '')}"><input type="file" id="tr-cover-file" accept="image/*"><div class="upload-row"><button type="button" class="btn-pill-outline" onclick="uploadInputToGitHub('tr-cover-file','tr-cover','tr-cover-status','cover')">⬆ GitHub</button><span class="upload-status" id="tr-cover-status"></span></div></div><div class="form-group"><label>${escapeHtml(tStr('lyricsLbl'))}</label><textarea id="tr-lyrics" rows="3">${escapeHtml(t.lyrics || '')}</textarea></div><button class="btn-cherry" onclick="saveTrackEditor(${t.id})">${escapeHtml(tStr('relSave'))}</button></div>`;
    document.getElementById('modal-backdrop').classList.add('open');
}
async function saveTrackEditor(id) {
    const t = tracks.find(x => x.id === Number(id)); if (!t) return;
    t.title = (document.getElementById('tr-title').value || '').trim() || t.title; t.artist = (document.getElementById('tr-artist').value || '').trim() || t.artist; t.featuredArtists = [...collabState.trackEdit];
    t.album = (document.getElementById('tr-album').value || '').trim() || 'Single';
    const extra = (document.getElementById('tr-extra-rels').value || '').split(',').map(s => s.trim()).filter(Boolean).map(n => `${t.artist}__${n}`);
    t.releaseKeys = [...new Set([`${t.artist}__${t.album}`, ...extra])];
    t.releaseType = document.getElementById('tr-type').value; t.year = parseInt(document.getElementById('tr-year').value, 10) || t.year || 2026;
    t.streams = Math.max(0, parseInt(document.getElementById('tr-streams').value, 10) || 0); t.audioUrl = normalizeAudioPath(document.getElementById('tr-audio').value); t.lyrics = document.getElementById('tr-lyrics').value.trim();
    const audioFile = document.getElementById('tr-audio-file').files[0]; if (audioFile) setSessionLocalAudio(t.id, audioFile);
    let coverUrl = (document.getElementById('tr-cover').value || '').trim(); const coverFile = document.getElementById('tr-cover-file').files[0];
    if (coverFile) { try { coverUrl = await compressImageToDataUrl(coverFile, 720, 0.78); sessionLocalCover[t.id] = coverUrl; } catch { sessionLocalCover[t.id] = URL.createObjectURL(coverFile); } }
    t.coverUrl = coverUrl; ensureArtist(t.artist, coverUrl || ''); t.featuredArtists.forEach(f => ensureArtist(f, ''));
    saveData(); await syncCatalogToGitHub(); closeModal(); renderCharts(); renderVinylShelf(); renderArtistsGrid(); syncNowPlayingUi();
    if (currentTrack && currentTrack.id === t.id) syncMediaSession(t);
    if (document.getElementById('view-track').classList.contains('active')) openTrackPage(t.id);
    if (document.getElementById('view-release').classList.contains('active')) renderReleasePage();
    if (document.getElementById('view-artist').classList.contains('active')) renderArtistPage();
}
