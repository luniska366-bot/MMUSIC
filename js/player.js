function toggleShuffleMode() { shuffleMode = !shuffleMode; syncNowPlayingUi(); }
function toggleRepeatMode() { repeatMode = repeatMode === 'off' ? 'all' : repeatMode === 'all' ? 'one' : 'off'; syncNowPlayingUi(); }
let sleepDeadline = 0, sleepAtTrackEnd = false;
function updateSleepUi() {
    const btn = document.getElementById('np-sleep-btn'); if (!btn) return;
    const left = sleepDeadline ? Math.max(0, Math.ceil((sleepDeadline - Date.now()) / 1000)) : 0;
    btn.querySelector('span').textContent = sleepAtTrackEnd ? tStr('sleepEnd') : left ? fmtTime(left) : tStr('sleepTimer');
    btn.classList.toggle('active', Boolean(left || sleepAtTrackEnd));
}
function checkSleepTimer() {
    if (sleepDeadline && Date.now() >= sleepDeadline) { sleepDeadline = 0; audioEl.pause(); }
    updateSleepUi();
}
function setSleepTimer(value) {
    sleepAtTrackEnd = value === 'end';
    sleepDeadline = typeof value === 'number' && value > 0 ? Date.now() + value * 60000 : 0;
    updateSleepUi(); closeModal();
}
function openSleepModal() {
    const item = (label, value) => `<button class="btn-show-all" onclick="setSleepTimer(${value})">${escapeHtml(label)}</button>`;
    document.getElementById('modal-sheet').innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center"><strong style="font-family:var(--serif);font-size:18px">${escapeHtml(tStr('sleepTimer'))}</strong><button class="icon-btn" onclick="closeModal()">✕</button></div>` + [5, 15, 30, 45, 60].map(m => item(`${m} ${tStr('minutesShort')}`, m)).join('') + item(tStr('sleepEnd'), "'end'") + (sleepDeadline || sleepAtTrackEnd ? item(tStr('sleepOff'), 0) : '');
    document.getElementById('modal-backdrop').classList.add('open');
}
// Перетаскивание треков в очереди за значок ☰
function enableQueueDrag() {
    const listEl = document.querySelector('#modal-sheet .queue-list'); if (!listEl) return;
    listEl.querySelectorAll('.drag-handle').forEach(handle => handle.addEventListener('pointerdown', e => {
        e.preventDefault();
        const row = handle.closest('.track-item'), sheet = document.getElementById('modal-sheet');
        row.classList.add('dragging'); handle.setPointerCapture(e.pointerId);
        const move = ev => {
            const box = sheet.getBoundingClientRect();
            if (ev.clientY < box.top + 50) sheet.scrollTop -= 12; else if (ev.clientY > box.bottom - 50) sheet.scrollTop += 12;
            const next = [...listEl.children].find(el => { if (el === row) return false; const r = el.getBoundingClientRect(); return ev.clientY < r.top + r.height / 2; });
            if ((next || null) !== row.nextElementSibling) {
                // двигаем соседей, а не саму строку, чтобы не потерять захват пальца
                const rows = [...listEl.children], from = rows.indexOf(row), to = next ? rows.indexOf(next) : rows.length;
                if (to < from) rows.slice(to, from).reverse().forEach(el => listEl.insertBefore(el, row.nextElementSibling));
                else rows.slice(from + 1, to).forEach(el => listEl.insertBefore(el, row));
            }
        };
        const end = () => {
            handle.removeEventListener('pointermove', move); handle.removeEventListener('pointerup', end); handle.removeEventListener('pointercancel', end);
            activeQueueIds = [...listEl.children].map(el => Number(el.dataset.id));
            openQueueModal();
        };
        handle.addEventListener('pointermove', move); handle.addEventListener('pointerup', end); handle.addEventListener('pointercancel', end);
    }));
}
function openQueueModal() {
    const scrollBefore = document.getElementById('modal-sheet').querySelector('.queue-list') ? document.getElementById('modal-sheet').scrollTop : 0;
    const list = (activeQueueIds.length ? activeQueueIds : tracks.map(t => t.id)).map(id => tracks.find(t => t.id === id)).filter(Boolean);
    document.getElementById('modal-sheet').innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><div><strong style="font-family:var(--serif);font-size:18px">${escapeHtml(tStr('queueTitle'))}</strong><div class="track-sub">${escapeHtml(tStr('queueSource'))}: ${escapeHtml(activeQueueLabel)}</div></div><button class="icon-btn" onclick="closeModal()">✕</button></div>` + (list.length ? `<div class="track-list queue-list">${list.map((t, i) => `<div class="track-item ${currentTrack && currentTrack.id === t.id ? 'active' : ''}" data-id="${t.id}"><div class="track-rank">${i + 1}</div><div class="track-info" onclick="closeModal();playTrack(${t.id}, activeQueueIds.length ? null : ${JSON.stringify(list.map(x => x.id))}, ${escapeAttr(jsStringLiteral(activeQueueLabel))})"><div class="track-title">${escapeHtml(t.title)}</div><div class="track-sub">${renderTrackArtistsHtml(t)}</div></div>${currentTrack && currentTrack.id === t.id ? `<span class="peak-pill">${escapeHtml(tStr('playingBadge'))}</span>` : ''}<span class="drag-handle" aria-label="Move">☰</span></div>`).join('')}</div>` : `<p style="color:var(--text-muted)">${escapeHtml(tStr('queueEmpty'))}</p>`);
    document.getElementById('modal-backdrop').classList.add('open');
    document.getElementById('modal-sheet').scrollTop = scrollBefore;
    enableQueueDrag();
}

function syncNowPlayingUi() {
    const sheet = document.getElementById('now-playing-sheet');
    document.getElementById('shuffle-mode-btn')?.classList.toggle('active', shuffleMode);
    document.getElementById('np-shuffle-btn')?.classList.toggle('active', shuffleMode);
    const repMini = document.getElementById('repeat-mode-btn'), repNp = document.getElementById('np-repeat-btn');
    repMini?.classList.toggle('active', repeatMode !== 'off'); repNp?.classList.toggle('active', repeatMode !== 'off');
    document.querySelectorAll('#repeat-icon').forEach(ic => { ic.innerHTML = repeatMode === 'one' ? '<polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/><text x="12" y="15.5" text-anchor="middle" font-size="9" font-weight="800" fill="currentColor" stroke="none">1</text>' : '<polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>'; });
    sheet?.classList.toggle('playing', isPlaying);
    setPlayUi();
    if (!currentTrack) return;
    const cov = getCover(currentTrack), feats = getTrackFeats(currentTrack), artistText = feats.length ? `${currentTrack.artist} feat. ${feats.join(', ')}` : currentTrack.artist;
    const liked = library.likedTracks.includes(Number(currentTrack.id));
    document.getElementById('np-source-val').textContent = activeQueueLabel || tStr('topChart');
    document.getElementById('np-title').textContent = currentTrack.title;
    document.getElementById('np-artist').textContent = artistText;
    const likeBtn = document.getElementById('np-like-btn'); if (likeBtn) { likeBtn.classList.toggle('active', liked); likeBtn.setAttribute('aria-pressed', liked); }
    const art = document.getElementById('np-art'), bg = document.getElementById('np-bg-blur');
    if (cov) { art.style.backgroundImage = `url('${cov}')`; art.textContent = ''; if (bg) { bg.style.backgroundImage = `url('${cov}')`; bg.style.opacity = '0.62'; } }
    else { art.style.backgroundImage = ''; art.textContent = '♪'; if (bg) { bg.style.backgroundImage = ''; bg.style.opacity = '0'; } }
    applyNowPlayingPalette(cov);
    if (art.dataset.track !== String(currentTrack.id)) { art.dataset.track = currentTrack.id; restartAnimation(document.querySelector('.np-inner')); }
    document.getElementById('np-lyrics-box').textContent = currentTrack.lyrics || tStr('trackNoLyrics');
    document.getElementById('np-lyrics-toggle').classList.toggle('active', npLyricsOpen);
    document.getElementById('np-stage').classList.toggle('lyrics', npLyricsOpen);
    document.getElementById('np-art').style.display = npLyricsOpen ? 'none' : 'flex';
    document.getElementById('np-lyrics-box').style.display = npLyricsOpen ? 'block' : 'none';
}
function openNowPlaying() { syncNowPlayingUi(); document.getElementById('now-playing-sheet').classList.add('open'); }
function closeNowPlaying() { document.getElementById('now-playing-sheet').classList.remove('open'); }
function toggleNowPlayingLyrics() { npLyricsOpen = !npLyricsOpen; syncNowPlayingUi(); }
function openCurrentTrackFromPlayer() { if (!currentTrack) return; closeNowPlaying(); openTrackPage(currentTrack.id); }
function openCurrentArtistFromPlayer() { if (!currentTrack) return; closeNowPlaying(); openArtistPage(currentTrack.artist); }
function addCurrentTrackToPlaylist() { if (!currentTrack) return; openAddToPlaylistModal(currentTrack.id); }
function toggleLikeCurrentTrack() { if (!currentTrack) return; toggleLikeTrack(currentTrack.id); }

// Иконки play/pause переключаются одним классом на body.
function setPlayUi() { document.body.classList.toggle('is-playing', isPlaying); }
function restartAnimation(el) { if (!el) return; el.classList.remove('swap'); void el.offsetWidth; el.classList.add('swap'); }
function setSeekProgress(pct) {
    ['seek-bar', 'np-seek-bar'].forEach(id => { const bar = document.getElementById(id); bar.value = pct; bar.style.setProperty('--p', `${pct}%`); });
}

// Свайп вниз: лист плеера идёт за пальцем и закрывается, если протянуть достаточно.
const npSheetEl = document.getElementById('now-playing-sheet');
let npDragY = 0;
npSheetEl.addEventListener('touchstart', e => {
    npTouchStartY = e.target.closest('input[type="range"], .np-lyrics-box') || npSheetEl.scrollTop > 4 ? null : e.touches[0].clientY;
    npDragY = 0;
}, { passive: true });
npSheetEl.addEventListener('touchmove', e => {
    if (npTouchStartY === null) return;
    npDragY = Math.max(0, e.touches[0].clientY - npTouchStartY);
    npSheetEl.classList.toggle('dragging', npDragY > 0);
    npSheetEl.style.transform = npDragY ? `translateY(${npDragY}px)` : '';
}, { passive: true });
function endNpDrag(close) {
    npSheetEl.classList.remove('dragging'); npSheetEl.style.transform = '';
    if (close) closeNowPlaying();
    npDragY = 0;
}
npSheetEl.addEventListener('touchend', () => endNpDrag(npDragY > 110), { passive: true });
npSheetEl.addEventListener('touchcancel', () => endNpDrag(false), { passive: true });

function playTrack(id, queueIds = null, queueLabel = null) {
    const t = tracks.find(x => x.id === Number(id)); if (!t) return;
    const wanted = tracks.find(x => x.id === Number(id)); if (wanted && isLocked(wanted)) return alert(`${tStr('soon')}: ${wanted.title}`);
    if (Array.isArray(queueIds) && queueIds.length) activeQueueIds = queueIds.map(Number);
    else if (!activeQueueIds.length) activeQueueIds = tracks.map(x => x.id);
    if (queueLabel) activeQueueLabel = queueLabel;
    currentTrack = t; addPlays(t, 'd', 1, { auto: 1 }); saveData(); recordHistory(t); renderCharts(); renderVinylShelf();
    const feats = getTrackFeats(t), artistText = feats.length ? `${t.artist} feat. ${feats.join(', ')}` : t.artist;
    document.getElementById('player-title').textContent = t.title; document.getElementById('player-artist').textContent = artistText;
    const cov = getCover(t), mini = document.getElementById('player-cover');
    if (cov) { mini.style.backgroundImage = `url('${cov}')`; mini.textContent = ''; } else { mini.style.backgroundImage = ''; mini.textContent = '♪'; }
    document.getElementById('player-bar-art').style.backgroundImage = cov ? `url('${cov}')` : '';
    setSeekProgress(0); restartAnimation(document.querySelector('.player-track'));
    const src = sessionLocalAudio[t.id] || normalizeAudioPath(t.audioUrl);
    if (src) { audioEl.src = src; audioEl.play().then(() => { isPlaying = true; setPlayUi(); renderVinylShelf(); syncNowPlayingUi(); syncMediaSession(t); }).catch(() => { isPlaying = false; setPlayUi(); syncNowPlayingUi(); syncMediaSession(t); }); }
    else { audioEl.removeAttribute('src'); isPlaying = false; setPlayUi(); syncNowPlayingUi(); syncMediaSession(t); }
    syncMediaSession(t);
    syncNowPlayingUi();
}
function togglePlay() {
    if (!currentTrack && tracks.length) { playTrack(tracks[0].id); return; }
    if (!audioEl.src) { if (currentTrack) triggerLocalFileForTrack(currentTrack.id); return; }
    if (audioEl.paused) audioEl.play().catch(() => {}); else audioEl.pause();
}
function pickNextTrackId(step) {
    const open_ = new Set(released(tracks).map(t => t.id)), pool = (activeQueueIds.length ? activeQueueIds : [...open_]).filter(id => open_.has(id));
    if (!pool.length) return null;
    if (shuffleMode && pool.length > 1) { const others = pool.filter(id => !currentTrack || id !== currentTrack.id); return others[Math.floor(Math.random() * others.length)]; }
    const idx = currentTrack ? pool.indexOf(currentTrack.id) : -1;
    return pool[(idx + step + pool.length) % pool.length];
}
function prevTrack() { const id = pickNextTrackId(-1); if (id != null) playTrack(id); }
function nextTrack() { const id = pickNextTrackId(1); if (id != null) playTrack(id); }
function seekAudio(v) { setSeekProgress(Number(v)); if (audioEl.duration) { audioEl.currentTime = (v / 100) * audioEl.duration; updateMediaSessionPosition(); } }
function fmtTime(s) { if (!Number.isFinite(s) || s < 0) return '0:00'; return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`; }

audioEl.addEventListener('play', () => { isPlaying = true; setPlayUi(); renderVinylShelf(); syncNowPlayingUi(); if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing'; updateMediaSessionPosition(); });
audioEl.addEventListener('pause', () => { isPlaying = false; setPlayUi(); renderVinylShelf(); syncNowPlayingUi(); if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused'; updateMediaSessionPosition(); });
audioEl.addEventListener('loadedmetadata', () => { document.getElementById('time-total').textContent = fmtTime(audioEl.duration); document.getElementById('np-time-total').textContent = fmtTime(audioEl.duration); updateMediaSessionPosition(); });
audioEl.addEventListener('timeupdate', () => {
    if (!audioEl.duration) return;
    const pct = (audioEl.currentTime / audioEl.duration) * 100;
    setSeekProgress(pct);
    document.getElementById('time-current').textContent = fmtTime(audioEl.currentTime); document.getElementById('np-time-current').textContent = fmtTime(audioEl.currentTime);
});
audioEl.addEventListener('timeupdate', checkSleepTimer);
setInterval(checkSleepTimer, 1000);
audioEl.addEventListener('ended', () => {
    if (sleepAtTrackEnd) { sleepAtTrackEnd = false; updateSleepUi(); return; }
    if (repeatMode === 'one' && currentTrack) { audioEl.currentTime = 0; audioEl.play().catch(() => {}); return; }
    const open_ = new Set(released(tracks).map(t => t.id)), pool = (activeQueueIds.length ? activeQueueIds : [...open_]).filter(id => open_.has(id)), idx = currentTrack ? pool.indexOf(currentTrack.id) : -1;
    if (repeatMode === 'all' || idx < pool.length - 1) nextTrack();
    else { isPlaying = false; setPlayUi(); renderVinylShelf(); syncNowPlayingUi(); if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused'; }
});
