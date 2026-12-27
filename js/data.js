function getTrackFeats(t) {
    if (!t || !Array.isArray(t.featuredArtists)) return [];
    const mainLower = (t.artist || '').toLowerCase(), seen = new Set();
    return t.featuredArtists.map(n => String(n || '').trim()).filter(n => { const k = n.toLowerCase(); if (!n || k === mainLower || seen.has(k)) return false; seen.add(k); return true; });
}
function trackInvolvesArtist(t, artistName) {
    const target = String(artistName || '').toLowerCase(); if (!target) return false;
    return (t.artist || '').toLowerCase() === target || getTrackFeats(t).some(f => f.toLowerCase() === target);
}
function getTrackReleaseKeys(t) {
    const primary = `${t.artist}__${(t.album || 'Single').trim()}`;
    const list = Array.isArray(t.releaseKeys) ? t.releaseKeys : [];
    return [...new Set([primary, ...list.filter(Boolean)])];
}
function trackInRelease(t, relKey) { return getTrackReleaseKeys(t).includes(relKey); }

function jsStringLiteral(s = '') { return JSON.stringify(String(s)); }
function renderArtistLink(name) { const clean = String(name || '').trim(); return `<span class="artist-link" onclick="event.stopPropagation();openArtistPage(${escapeAttr(jsStringLiteral(clean))})">${escapeHtml(clean)}</span>`; }
function renderTrackArtistsHtml(t) { const feats = getTrackFeats(t); return feats.length ? `${renderArtistLink(t.artist)} <span style="opacity:.78">feat.</span> ${feats.map(renderArtistLink).join(', ')}` : renderArtistLink(t.artist); }
function renderCollabPickerHtml(scopeKey, labelText = null) {
    const lbl = labelText || (currentLang === 'ru' ? 'Коллаборация (feat.)' : 'Collaboration (feat.)');
    const list = collabState[scopeKey] || [], isOpen = Boolean(collabOpenPicker[scopeKey]);
    return `<div class="collab-box" id="collab-box-${scopeKey}"><div class="collab-header"><span style="font-size:12px;font-weight:700;color:var(--text-dark)">${escapeHtml(lbl)}</span><button type="button" class="collab-add-btn" onclick="toggleCollabPicker('${scopeKey}')">+</button></div><div class="collab-chips">${list.length ? list.map((name, idx) => `<span class="collab-chip">${escapeHtml(name)}<button type="button" onclick="removeCollabArtist('${scopeKey}',${idx})">×</button></span>`).join('') : `<span class="form-hint">${currentLang === 'ru' ? 'Без фитов' : 'No features yet'}</span>`}</div>${isOpen ? `<div class="collab-picker"><input type="text" id="collab-search-${scopeKey}" placeholder="${currentLang === 'ru' ? 'Найти артиста...' : 'Search artist...'}" oninput="renderCollabResults('${scopeKey}')" autofocus><div class="collab-results" id="collab-results-${scopeKey}"></div></div>` : ''}</div>`;
}
function toggleCollabPicker(scopeKey) { collabOpenPicker[scopeKey] = !collabOpenPicker[scopeKey]; refreshCollabHost(scopeKey); if (collabOpenPicker[scopeKey]) { document.getElementById(`collab-search-${scopeKey}`)?.focus(); renderCollabResults(scopeKey); } }
function refreshCollabHost(scopeKey) { const hostMap = { newTrack: 'new-collab-host', releaseNew: 'rel-new-collab-host', trackEdit: 'tr-collab-host', releaseEdit: 'rel-ed-collab-host' }; const host = document.getElementById(hostMap[scopeKey]); if (host) host.innerHTML = renderCollabPickerHtml(scopeKey); }
function getMainArtistInputValue(scopeKey) {
    if (scopeKey === 'newTrack') return (document.getElementById('new-artist')?.value || '').trim();
    if (scopeKey === 'trackEdit') return (document.getElementById('tr-artist')?.value || '').trim();
    if (scopeKey === 'releaseEdit') return (document.getElementById('rel-artist')?.value || '').trim();
    if (scopeKey === 'releaseNew') { const rel = getAllReleasesMap().get(activeReleaseKey); return rel ? rel.artist : ''; }
    return '';
}
function renderCollabResults(scopeKey) {
    const box = document.getElementById(`collab-results-${scopeKey}`), inp = document.getElementById(`collab-search-${scopeKey}`); if (!box || !inp) return;
    const q = inp.value.trim(), qLower = q.toLowerCase(), mainLower = getMainArtistInputValue(scopeKey).toLowerCase(), selectedLower = new Set((collabState[scopeKey] || []).map(x => x.toLowerCase()));
    const matches = artists.filter(a => { const nLower = a.name.toLowerCase(); return nLower !== mainLower && !selectedLower.has(nLower) && (!qLower || nLower.includes(qLower)); });
    const exactExists = artists.some(a => a.name.toLowerCase() === qLower);
    const rows = matches.map(a => `<button type="button" class="collab-option" onclick="selectCollabArtist('${scopeKey}', ${escapeAttr(jsStringLiteral(a.name))}, false)"><span>${escapeHtml(a.name)}</span><span class="peak-pill">${currentLang === 'ru' ? 'в базе' : 'catalog'}</span></button>`);
    if (q && !exactExists && qLower !== mainLower) rows.push(`<button type="button" class="collab-option create" onclick="selectCollabArtist('${scopeKey}', ${escapeAttr(jsStringLiteral(q))}, true)"><span>+ ${escapeHtml(q)}</span><span>${currentLang === 'ru' ? 'новый' : 'new'}</span></button>`);
    box.innerHTML = rows.join('');
}
function selectCollabArtist(scopeKey, name, createIfMissing = false) {
    const clean = String(name || '').trim(); if (!clean) return;
    if (createIfMissing) { ensureArtist(clean, ''); saveData(); renderArtistsGrid(); }
    if (!collabState[scopeKey].some(x => x.toLowerCase() === clean.toLowerCase())) collabState[scopeKey].push(clean);
    collabOpenPicker[scopeKey] = false; refreshCollabHost(scopeKey);
}
function removeCollabArtist(scopeKey, idx) { collabState[scopeKey].splice(idx, 1); refreshCollabHost(scopeKey); }
function getReleaseTrackOrder(t) { return Number.isFinite(Number(t.releaseOrder)) ? Number(t.releaseOrder) : 999999; }
function isReleasePromoted(key) { return Boolean(promos[key] && promos[key].active); }
function isTrackPromoted(t) { return getTrackReleaseKeys(t).some(k => isReleasePromoted(k)); }
function syncPeakRanks() { [...tracks].sort((a, b) => b.streams - a.streams).forEach((t, i) => { const rank = i + 1; if (!t.peakRank || rank < t.peakRank) t.peakRank = rank; }); }
function saveData() {
    try {
        syncPeakRanks();
        localStorage.setItem(KEY_TRACKS, JSON.stringify(tracks)); localStorage.setItem(KEY_ARTISTS, JSON.stringify(artists));
        localStorage.setItem(KEY_LIBRARY, JSON.stringify(library)); localStorage.setItem(KEY_HISTORY, JSON.stringify(historyLog.slice(0, 120)));
        localStorage.setItem(KEY_CUSTOM_PLAYLISTS, JSON.stringify(customPlaylists)); localStorage.setItem(KEY_UI, JSON.stringify(uiPrefs));
        localStorage.setItem(KEY_PROMOS, JSON.stringify(promos));
    } catch {}
}
function updateHistoryBadge() { const el = document.getElementById('drawer-history-count'); if (el) el.textContent = String(historyLog.length); }
function recordHistory(track) {
    sessionPlays += 1;
    historyLog.unshift({ trackId: track.id, title: track.title, artist: track.artist, featuredArtists: getTrackFeats(track), album: track.album, coverUrl: getCover(track), playedAt: new Date().toLocaleString(currentLang, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) });
    historyLog = historyLog.slice(0, 120); saveData(); updateHistoryBadge();
    if (document.getElementById('view-history').classList.contains('active')) renderHistory();
    if (document.getElementById('view-profile').classList.contains('active')) renderProfileStats();
}
function clearHistory() { historyLog = []; saveData(); updateHistoryBadge(); renderHistory(); }
function renderHistory() {
    const wrap = document.getElementById('history-content');
    wrap.innerHTML = historyLog.length ? `<div class="track-list">${historyLog.map((item, idx) => {
        const feats = Array.isArray(item.featuredArtists) && item.featuredArtists.length ? ` feat. ${item.featuredArtists.join(', ')}` : '';
        return `<div class="track-item"><div class="track-rank">${idx + 1}</div><div class="track-cover" style="${item.coverUrl ? `background-image:url('${escapeAttr(item.coverUrl)}')` : ''}" onclick="playTrack(${item.trackId})">${item.coverUrl ? '' : '🍷'}</div><div class="track-info" onclick="playTrack(${item.trackId})"><div class="track-title">${escapeHtml(item.title)}</div><div class="track-sub">${escapeHtml(item.artist + feats)} • ${escapeHtml(item.playedAt)}</div></div></div>`;
    }).join('')}</div>` : `<div class="artist-card"><p style="color:var(--text-muted)">${escapeHtml(tStr('histEmpty'))}</p></div>`;
}
function renderProfileStats() {
    const wrap = document.getElementById('profile-stats-content'); if (!wrap) return;
    const cTrack = {}, cArtist = {};
    historyLog.forEach(h => { cTrack[h.title] = (cTrack[h.title] || 0) + 1; [h.artist, ...(Array.isArray(h.featuredArtists) ? h.featuredArtists : [])].filter(Boolean).forEach(p => { cArtist[p] = (cArtist[p] || 0) + 1; }); });
    const topTrack = Object.entries(cTrack).sort((a, b) => b[1] - a[1])[0], topArtist = Object.entries(cArtist).sort((a, b) => b[1] - a[1])[0];
    wrap.innerHTML = `<div class="concerts-summary"><div class="stat-box"><div class="stat-num">${sessionPlays}</div><div class="stat-lbl">${escapeHtml(tStr('statSession'))}</div></div><div class="stat-box"><div class="stat-num">${historyLog.length}</div><div class="stat-lbl">${escapeHtml(tStr('statHistory'))}</div></div><div class="stat-box"><div class="stat-num">${library.likedTracks.length}</div><div class="stat-lbl">${escapeHtml(tStr('statLikes'))}</div></div></div><div class="note-card"><div class="note-title">${escapeHtml(tStr('statLeaders'))}</div><p style="font-size:13px;color:var(--text-muted)">${escapeHtml(tStr('statTopTrack'))}: <strong style="color:var(--text-dark)">${topTrack ? `${escapeHtml(topTrack[0])} (${topTrack[1]})` : escapeHtml(tStr('statNone'))}</strong></p><p style="font-size:13px;color:var(--text-muted);margin-top:4px">${escapeHtml(tStr('statTopArtist'))}: <strong style="color:var(--text-dark)">${topArtist ? `${escapeHtml(topArtist[0])} (${topArtist[1]})` : escapeHtml(tStr('statNone'))}</strong></p></div>`;
}
function openDrawer() { updateHistoryBadge(); document.getElementById('drawer-backdrop').classList.add('open'); document.getElementById('side-drawer').classList.add('open'); }
function closeDrawer() { document.getElementById('drawer-backdrop').classList.remove('open'); document.getElementById('side-drawer').classList.remove('open'); }
function openDrawerView(view) { closeDrawer(); showView(view); }
