let currentViewedTrackId = null;
function openPlaylistPage(idx) {
    activePlaylistIdx = idx; const a = ensureArtist(activeArtistName), p = getArtistPlaylists(a)[idx]; if (!p) return;
    const key = artistListKey(a.name, p), board = chartCfg(key).on ? key : '';
    const list = orderedList(key, getPlaylistTracks(p)), saved = library.savedPlaylists.includes(`${a.name}::${p.title}`);
    const ids = JSON.stringify(list.map(t => t.id)), title = escapeAttr(jsStringLiteral(p.title));
    const cover = p.coverUrl || list.map(getCover).find(Boolean) || '';
    const hero = mediaHeroHtml(cover, '🎵', escapeHtml(tStr('playlist')), escapeHtml(p.title), renderArtistLink(a.name), `${list.length} ${escapeHtml(tStr('relTracks'))}${p.kind === 'radio' ? ` • ${escapeHtml(tStr('radioNote'))}` : ''}`);
    const playRow = list.length ? `<div class="media-play-row"><button class="media-play" onclick="playTrack(${list[0].id}, ${ids}, ${title})">${uiIcon('play')}<span>${escapeHtml(tStr('playLbl'))}</span></button><button class="media-shuffle" aria-label="Shuffle" onclick="playTrack(${list[Math.floor(Math.random() * list.length)].id}, ${ids}, ${title})">${SHUFFLE_SVG}</button><button class="media-shuffle ${saved ? 'active' : ''}" aria-label="${escapeAttr(tStr('relSave'))}" onclick="toggleSavePlaylist(${escapeAttr(jsStringLiteral(a.name))}, ${title});openPlaylistPage(${idx})">${uiIcon('heart')}</button></div>` : '';
    const rows = list.map((t, i) => { const cov = getCover(t); return `<div class="group-row">${rankCellHtml('group-num', i + 1, board, t.id)}<div class="group-thumb" style="${cov ? `background-image:url('${escapeAttr(cov)}')` : ''}">${cov ? '' : '🍷'}</div><div class="track-info" onclick="playTrack(${t.id}, ${ids}, ${title})"><div class="track-title">${escapeHtml(t.title)}${hitBadge(t)}${board ? peakHtml(board, t.id) : ''}</div><div class="track-sub">${renderTrackArtistsHtml(t)} • ${t.streams.toLocaleString()}</div></div><button class="more-btn" aria-label="Menu" onclick="openTrackPage(${t.id})">⋯</button></div>`; }).join('');
    document.getElementById('playlist-page-content').innerHTML = `${hero}${playRow}${chartSwitchHtml(key)}${list.length ? `<div class="group-card">${rows}</div>` : ''}`;
    showView('playlist');
}

function openTrackPage(id) {
    const t = tracks.find(x => x.id === Number(id)); if (!t) return;
    currentViewedTrackId = t.id;
    const cov = getCover(t), hasAudio = Boolean(sessionLocalAudio[t.id] || t.audioUrl), liked = library.likedTracks.includes(Number(t.id));
    const map = getAllReleasesMap(), releases = getTrackReleaseKeys(t).map(k => map.get(k)).filter(Boolean);
    const locked = isLocked(t), dated = map.get(`${t.artist}__${t.album}`) || releases.find(r => r.date);
    const hero = mediaHeroHtml(cov, '🍷', dated && dated.date ? `${escapeHtml(tStr('relDate'))}: ${escapeHtml(formatDate(dated.date))}` : `${t.year || 2026}`, escapeHtml(t.title) + hitBadge(t), renderTrackArtistsHtml(t), `${t.streams.toLocaleString()} ${escapeHtml(tStr('relStreams'))}${hasAudio ? '' : ` • ${escapeHtml(tStr('trackNoAudioBadge'))}`}`, renderTagChips(t));
    const playRow = `<div class="media-play-row"><button class="media-play" ${locked ? 'disabled' : ''} onclick="playTrack(${t.id})">${locked ? '🔒' : uiIcon('play')}<span>${escapeHtml(tStr(locked ? 'soon' : 'playLbl'))}</span></button></div>`;
    const actions = `<div class="round-actions">${roundAction('heart', tStr('statLikes'), `toggleLikeTrack(${t.id});openTrackPage(${t.id})`, liked ? 'active' : '')}${roundAction('list', tStr('playlist'), `openAddToPlaylistModal(${t.id})`)}${locked ? '' : roundAction('chart', tStr('addPlays'), `openPlaysModal(${t.id})`)}${roundAction('file', tStr('trackLocal').replace(/^\S+\s+/, ''), `triggerLocalFileForTrack(${t.id})`)}${roundAction('edit', tStr('edit'), `openTrackEditor(${t.id})`)}${roundAction('flame', tStr('hitTitle'), `openHitSheet('track', ${t.id})`, t.hit ? 'active' : '')}</div>`;
    const rows = releases.map(r => `<div class="group-row" onclick="openReleasePage(${escapeAttr(jsStringLiteral(r.key))},'track')"><div class="group-thumb big" style="${r.cover ? `background-image:url('${escapeAttr(r.cover)}')` : ''}">${r.cover ? '' : '💿'}</div><div class="track-info"><div class="track-title">${releaseTitleHtml(r)}${cupBadge(r)}</div><div class="track-sub">${escapeHtml(localizeReleaseType(r.type))} • ${r.date ? escapeHtml(formatDate(r.date)) : r.year}</div></div><span class="group-chevron">›</span></div>`).join('');
    document.getElementById('track-page-content').innerHTML = `${hero}${winsBlockHtml(t)}${playRow}${actions}<div class="section-header"><h3 class="editorial-heading">${escapeHtml(tStr('relMembership'))}</h3><button class="btn-pill-outline" onclick="openTrackReleasesModal(${t.id})">+</button></div><div class="group-card">${rows}</div><div class="note-card lyrics-card"><div class="note-title">${escapeHtml(tStr('lyricsLbl'))}</div><p>${escapeHtml(t.lyrics || tStr('trackNoLyrics'))}</p></div>`;
    showView('track');
}
function triggerLocalFileForTrack(id) { pendingLocalTrackId = Number(id); document.getElementById('quick-local-picker').click(); }
document.getElementById('quick-local-picker').addEventListener('change', e => { const f = e.target.files[0]; if (!f || !pendingLocalTrackId) return; setSessionLocalAudio(pendingLocalTrackId, f); playTrack(pendingLocalTrackId); e.target.value = ''; });
