function renderVinylShelf() {
    const shelf = document.getElementById('vinyl-shelf'), sec = document.getElementById('vinyl-section'); if (!shelf || !sec) return;
    const map = new Map();
    [...tracks].sort((a, b) => b.streams - a.streams).forEach(t => {
        getTrackReleaseKeys(t).forEach(key => {
            if (!map.has(key)) {
                const parts = key.split('__');
                map.set(key, { key, artist: parts[0] || t.artist, title: parts.slice(1).join('__') || (t.album || 'Single').trim(), cover: getCover(t), trackId: t.id, streams: t.streams });
            }
        });
    });
    const list = [...map.values()].slice(0, 12); if (!list.length) { sec.style.display = 'none'; return; }
    sec.style.display = 'block';
    shelf.innerHTML = list.map(item => `<div class="vinyl-card ${currentTrack && isPlaying && currentTrack.id === item.trackId ? 'spinning' : ''}" onclick="openReleasePage(${escapeAttr(jsStringLiteral(item.key))},'home')"><div class="vinyl-disc"><div class="vinyl-label" style="${item.cover ? `background-image:url('${escapeAttr(item.cover)}')` : ''}">${item.cover ? '' : '🍒'}</div></div><div class="vinyl-title">${escapeHtml(item.title)}</div><div class="vinyl-artist">${escapeHtml(item.artist)}</div></div>`).join('');
}
function renderCharts() {
    syncPeakRanks();
    const sorted = rankByPeriod(tracks), ids = sorted.map(t => t.id), label = tStr('topChart');
    document.getElementById('home-periods').innerHTML = periodChipsHtml();
    document.getElementById('chart-list').innerHTML = !sorted.length && tracks.length ? periodEmptyHtml() : sorted.map((t, i) => {
        const cov = getCover(t), liked = library.likedTracks.includes(Number(t.id)), active = currentTrack && currentTrack.id === t.id;
        return `<div class="track-item ${active ? 'active' : ''}"><div class="track-rank">${i + 1}</div><div class="track-cover" style="${cov ? `background-image:url('${escapeAttr(cov)}')` : ''}" onclick="playTrack(${t.id}, ${JSON.stringify(ids)}, ${escapeAttr(jsStringLiteral(label))})">${cov ? '' : '🍷'}</div><div class="track-info" onclick="playTrack(${t.id}, ${JSON.stringify(ids)}, ${escapeAttr(jsStringLiteral(label))})"><div class="track-title">${escapeHtml(t.title)}${chartPeriod === 'all' ? `<span class="peak-pill">${escapeHtml(tStr('peakTag'))} #${t.peakRank || (i + 1)}</span>` : ''}</div><div class="track-sub">${renderTrackArtistsHtml(t)} • ${escapeHtml(t.album)}</div></div><div class="track-right"><div class="streams-count">${periodPlays(t).toLocaleString()}<br><span style="font-size:10px;opacity:.75">${escapeHtml(tStr('playsWord'))}</span></div><button class="icon-btn ${liked ? 'liked' : ''}" onclick="toggleLikeTrack(${t.id})">♥</button><button class="icon-btn" onclick="openTrackPage(${t.id})">⋮</button></div></div>`;
    }).join('');
}
function renderArtistsGrid() {
    const g = document.getElementById('artists-grid'); if (!g) return;
    g.innerHTML = artists.map(a => { const av = getArtistAvatarFallback(a); return `<div class="artist-card" onclick="openArtistPage(${escapeAttr(jsStringLiteral(a.name))})"><div class="artist-avatar" style="${av ? `background-image:url('${escapeAttr(av)}');--avatar-pos:${escapeAttr(a.avatarPosition || 'center 20%')}` : ''}">${av ? '' : escapeHtml(a.name[0].toUpperCase())}</div><div style="font-family:var(--serif);font-weight:700">${escapeHtml(a.name)} ${renderVerifiedBadge(a, { mini: true })}</div><div style="font-size:11px;color:var(--text-muted);margin-top:2px">${formatCompactCount(getArtistFollowers(a))} ${escapeHtml(tStr('followersLbl'))}</div></div>`; }).join('');
}

function openStoryModal() {
    const a = ensureArtist(activeArtistName);
    document.getElementById('modal-sheet').innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><strong style="font-family:var(--serif);font-size:18px">${escapeHtml(a.name)} — ${escapeHtml(tStr('storiesLbl'))}</strong><button class="icon-btn" onclick="closeModal()">✕</button></div><div class="form-card" style="padding:0;border:none;background:transparent"><div class="form-group"><label>Text</label><input id="story-text" placeholder="Studio / Tour / Behind the scenes..."></div><div class="form-group"><label>Image / Video URL or repo path</label><input id="story-media-url" value="${escapeAttr(a.bannerUrl || a.avatarUrl || '')}"><input type="file" id="story-media-file" accept="image/*,video/*"><div class="upload-row"><button type="button" class="btn-pill-outline" onclick="uploadInputToGitHub('story-media-file','story-media-url','story-media-status','story')">⬆ GitHub</button><span class="upload-status" id="story-media-status"></span></div></div><button class="btn-cherry" onclick="saveStory()">${escapeHtml(tStr('publish'))}</button></div>`;
    document.getElementById('modal-backdrop').classList.add('open');
}
async function saveStory() {
    const a = ensureArtist(activeArtistName);
    const storyId = Date.now();
    let mediaUrl = (document.getElementById('story-media-url').value || '').trim();
    let mediaType = /\.(mp4|webm|mov|m4v)(\?|$)/i.test(mediaUrl) ? 'video' : 'image';
    const file = document.getElementById('story-media-file').files[0];
    if (file) {
        if (file.type.startsWith('video/')) {
            mediaType = 'video';
            mediaUrl = URL.createObjectURL(file);
            sessionStoryMedia[storyId] = mediaUrl;
        } else {
            mediaType = 'image';
            try { mediaUrl = await compressImageToDataUrl(file, 840, 0.82); } catch { mediaUrl = URL.createObjectURL(file); sessionStoryMedia[storyId] = mediaUrl; }
        }
    }
    const text = (document.getElementById('story-text').value || '').trim() || 'Story';
    a.stories = a.stories || [];
    a.stories.unshift({ id: storyId, text, mediaType, mediaUrl: mediaUrl.startsWith('blob:') ? '' : mediaUrl, createdAt: new Date().toLocaleDateString(currentLang) });
    saveData(); await syncCatalogToGitHub(); closeModal(); renderArtistPage();
}
function getStoryMediaSrc(st) { return sessionStoryMedia[st.id] || st.mediaUrl || st.imageUrl || ''; }
function viewStory(idx) {
    const a = ensureArtist(activeArtistName), st = (a.stories || [])[idx]; if (!st) return;
    const src = getStoryMediaSrc(st), isVid = st.mediaType === 'video' || /\.(mp4|webm|mov|m4v)(\?|$)/i.test(src);
    const mediaHtml = src ? (isVid ? `<video src="${escapeAttr(src)}" controls autoplay playsinline style="width:100%;max-height:340px;border-radius:18px;margin-bottom:12px;background:#000"></video>` : `<div style="width:100%;height:280px;border-radius:18px;background:url('${escapeAttr(src)}') center/cover;margin-bottom:12px"></div>`) : '';
    document.getElementById('modal-sheet').innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><strong style="font-family:var(--serif);font-size:18px">${escapeHtml(a.name)}</strong><button class="icon-btn" onclick="closeModal()">✕</button></div>${mediaHtml}<div style="font-size:15px;font-weight:700">${escapeHtml(st.text)}</div><div class="track-sub" style="margin-top:6px">${escapeHtml(st.createdAt || '')}</div><button class="btn-pill-danger" style="margin-top:14px" onclick="deleteStory(${idx})">${escapeHtml(tStr('deleteStory'))}</button>`;
    document.getElementById('modal-backdrop').classList.add('open');
}

async function deleteStory(idx) {
    const a = ensureArtist(activeArtistName), st = (a.stories || [])[idx]; if (!st || !confirm(tStr('deleteStoryConfirm'))) return;
    a.stories.splice(idx, 1); delete sessionStoryMedia[st.id];
    document.getElementById('modal-sheet').innerHTML = ''; closeModal();
    saveData(); renderArtistPage(); await syncCatalogToGitHub();
}
function openArtistPage(name) { activeArtistName = name; activeArtistTab = 'music'; activeArtistShowAllTracks = false; activeArtistShowAllReleases = false; activeReleaseFilter = 'Все'; activeConcertFilter = 'Все'; renderArtistPage(); showView('artist'); }
function setArtistTab(tab) { activeArtistTab = tab; renderArtistPage(); }
function renderArtistPage() {
    const a = ensureArtist(activeArtistName), wrap = document.getElementById('artist-page-content');
    const everyTrack = tracks.filter(t => trackInvolvesArtist(t, a.name)).sort((x, y) => y.streams - x.streams);
    const allArtistTracks = rankByPeriod(everyTrack), playIds = everyTrack.map(t => t.id);
    const topTracks = activeArtistShowAllTracks ? allArtistTracks : allArtistTracks.slice(0, 10), trackIds = allArtistTracks.map(t => t.id), queueLabel = `${a.name}`;
    const banner = (a.bannerUrl || a.avatarUrl || '').trim(), avatar = getArtistAvatarFallback(a), worldRank = getArtistWorldRank(a);
    const effectiveListeners = getArtistEffectiveListeners(a), followers = getArtistFollowers(a);
    const releases = [...getAllReleasesMap().values()].filter(r => r.artist.toLowerCase() === a.name.toLowerCase())
        .map(r => ({ ...r, count: r.tracks.length, streams: r.tracks.reduce((sum, t) => sum + (Number(t.streams) || 0), 0) })).sort((x, y) => y.streams - x.streams || y.year - x.year);
    const filterDefs = [['Все', tStr('filterAll')], ['Альбом', tStr('filterAlbums')], ['Сингл', tStr('filterSingles')], ['Мини-альбом', tStr('filterEps')], ['OST / Саундтрек', tStr('filterOst')], ['Сборник', tStr('filterComps')]];
    const filteredReleases = activeReleaseFilter === 'Все' ? releases : releases.filter(r => r.type === activeReleaseFilter);
    const shownReleases = activeArtistShowAllReleases ? filteredReleases : filteredReleases.slice(0, 4);
    const artistPlaylists = getArtistPlaylists(a), concerts = a.concerts || [], stories = a.stories || [], upcoming = concerts.filter(c => c.status !== 'Прошёл'), past = concerts.filter(c => c.status === 'Прошёл');
    const filteredConcerts = activeConcertFilter === 'Предстоящие' ? upcoming : activeConcertFilter === 'Прошедшие' ? past : concerts;
    const similarArtists = getSimilarArtists(a);

    const quickStatsHtml = `<div class="artist-quick-strip"><div class="stat-box"><div class="stat-num">${formatCompactCount(followers)}</div><div class="stat-lbl">${escapeHtml(tStr('followersLbl'))}</div></div><div class="stat-box"><div class="stat-num">${formatCompactCount(effectiveListeners)}</div><div class="stat-lbl">${escapeHtml(tStr('listenersLbl'))}</div></div><div class="stat-box"><div class="stat-num">${concerts.length}</div><div class="stat-lbl">${escapeHtml(tStr('concertsLbl'))}</div></div></div>`;
    const storiesHtml = `<div class="section-header"><h3 class="editorial-heading">${escapeHtml(tStr('storiesLbl'))}</h3><button class="btn-pill-outline" onclick="openStoryModal()">+ ${escapeHtml(tStr('storiesLbl'))}</button></div>` + (stories.length ? `<div class="stories-shelf">${stories.map((st, i) => {
        const src = getStoryMediaSrc(st), isVid = st.mediaType === 'video' || /\.(mp4|webm|mov|m4v)(\?|$)/i.test(src);
        const mediaEl = src ? (isVid ? `<video class="story-card-bg" src="${escapeAttr(src)}" muted playsinline preload="metadata"></video>` : `<div class="story-card-bg" style="background-image:url('${escapeAttr(src)}')"></div>`) : '';
        return `<div class="story-card" onclick="viewStory(${i})">${isVid ? '<span class="story-video-tag">▶ VIDEO</span>' : ''}${mediaEl}<div class="story-card-body"><div style="font-size:12px;font-weight:700">${escapeHtml(st.text)}</div><div style="font-size:10px;opacity:.8">${escapeHtml(st.createdAt || '')}</div></div></div>`;
    }).join('')}</div>` : `<div class="artist-card" style="margin-bottom:14px"><p style="color:var(--text-muted)">${escapeHtml(tStr('noStories'))}</p></div>`);

    let tabContent = '';
    if (activeArtistTab === 'music') {
        tabContent = `<div class="section-header"><h3 class="editorial-heading">${escapeHtml(tStr('topChart'))}</h3><span class="section-sub">${topTracks.length} / ${allArtistTracks.length}</span></div><button class="btn-cherry" style="width:100%;margin-bottom:10px" onclick="openPlaysModal()">+ ${escapeHtml(tStr('addPlays'))}</button><div class="chips-row period-row">${periodChipsHtml()}</div>${chartPeriod !== 'all' && !topTracks.length ? periodEmptyHtml() : ''}<div class="track-list">${topTracks.map((t, i) => `<div class="track-item ${currentTrack && currentTrack.id === t.id ? 'active' : ''}"><div class="track-rank">${i + 1}</div><div class="track-cover" style="${getCover(t) ? `background-image:url('${escapeAttr(getCover(t))}')` : ''}" onclick="playTrack(${t.id}, ${JSON.stringify(trackIds)}, ${escapeAttr(jsStringLiteral(queueLabel))})">${getCover(t) ? '' : '🍷'}</div><div class="track-info" onclick="playTrack(${t.id}, ${JSON.stringify(trackIds)}, ${escapeAttr(jsStringLiteral(queueLabel))})"><div class="track-title">${escapeHtml(t.title)}</div><div class="track-sub">${renderTrackArtistsHtml(t)} • ${escapeHtml(t.album)}</div></div><div class="track-right"><div class="streams-count">${periodPlays(t).toLocaleString()}</div><button class="icon-btn ${library.likedTracks.includes(Number(t.id)) ? 'liked' : ''}" onclick="toggleLikeTrack(${t.id})">♥</button><button class="icon-btn" onclick="openTrackPage(${t.id})">⋮</button></div></div>`).join('')}</div>${allArtistTracks.length > 10 ? `<button class="btn-show-all" onclick="activeArtistShowAllTracks=!activeArtistShowAllTracks;renderArtistPage()">${activeArtistShowAllTracks ? escapeHtml(tStr('reset')) : `${escapeHtml(tStr('allTracks'))} (${allArtistTracks.length})`}</button>` : ''}<div class="section-header"><h3 class="editorial-heading">${escapeHtml(tStr('albums'))}</h3><button class="btn-pill-outline" onclick="openNewReleaseModal()">+ ${escapeHtml(tStr('newRelease'))}</button></div><div class="chips-row">${filterDefs.map(([k, l]) => `<button class="chip-btn ${activeReleaseFilter === k ? 'active' : ''}" onclick="activeReleaseFilter='${k}';activeArtistShowAllReleases=false;renderArtistPage()">${escapeHtml(l)}</button>`).join('')}</div>${shownReleases.map(r => `<div class="release-row"><div class="release-row-main" onclick="openReleasePage(${escapeAttr(jsStringLiteral(r.key))},'artist')"><div class="release-cover" style="${r.cover ? `background-image:url('${escapeAttr(r.cover)}')` : ''}"></div><div style="min-width:0"><div style="font-weight:700">${escapeHtml(r.title)}</div><div class="track-sub">${escapeHtml(localizeReleaseType(r.type))} • ${r.year} • ${r.count} ${escapeHtml(tStr('relTracks'))}</div></div></div><button class="btn-pill-outline" onclick="openReleasePage(${escapeAttr(jsStringLiteral(r.key))},'artist')">›</button></div>`).join('')}${filteredReleases.length > 4 ? `<button class="btn-show-all" onclick="activeArtistShowAllReleases=!activeArtistShowAllReleases;renderArtistPage()">${activeArtistShowAllReleases ? escapeHtml(tStr('showLess')) : `${escapeHtml(tStr('allReleases'))} (${filteredReleases.length})`}</button>` : ''}<div class="section-header"><h3 class="editorial-heading">${escapeHtml(tStr('playlists'))}</h3><span class="section-sub">${artistPlaylists.length}</span></div><div class="h-scroll">${artistPlaylists.map((p, idx) => { const list = getPlaylistTracks(p); const bg = p.coverUrl ? `background-image:url('${escapeAttr(p.coverUrl)}')` : ''; return `<div class="playlist-card" onclick="openPlaylistPage(${idx})"><div class="playlist-cover ${p.kind || ''}" style="${bg}">${!p.coverUrl ? buildCollageCellsHtml(list.map(getCover).filter(Boolean)) : ''}<div class="playlist-cover-caption">${escapeHtml(p.title)}</div></div><div class="track-sub">${list.length} ${escapeHtml(tStr('relTracks'))}</div></div>`; }).join('')}</div>`;
    } else if (activeArtistTab === 'about') {
        tabContent = `<div class="about-card" onclick="openArtistEditor()"><div class="about-photo" style="${banner ? `background-image:url('${escapeAttr(banner)}');--banner-pos:${escapeAttr(a.bannerPosition || 'center 22%')}` : ''}">${banner ? '' : escapeHtml(a.name[0].toUpperCase())}</div><div class="about-rank-big">${escapeHtml(worldRank)} ${escapeHtml(tStr('charts'))}</div><div class="about-listeners-big">${effectiveListeners.toLocaleString()}</div><div style="font-size:12px;opacity:.85">${escapeHtml(tStr('exactListenersLbl'))}</div><div class="about-breakdown"><div>${escapeHtml(tStr('followersLbl'))}: <strong>${followers.toLocaleString()}</strong></div><div>${escapeHtml(tStr('tracks'))}: <strong>${allArtistTracks.length}</strong></div><div>${escapeHtml(tStr('concertsLbl'))}: <strong>${concerts.length}</strong></div></div><p style="margin-top:12px;font-size:14px;line-height:1.5;opacity:.92">${escapeHtml(a.bio || tStr('trackNoLyrics'))}</p></div>`;
    } else if (activeArtistTab === 'concerts') {
        tabContent = `<div class="concerts-summary"><div class="stat-box"><div class="stat-num">${concerts.length}</div><div class="stat-lbl">${escapeHtml(tStr('concertsLbl'))}</div></div><div class="stat-box"><div class="stat-num">${upcoming.length}</div><div class="stat-lbl">${escapeHtml(tStr('upcomingLbl'))}</div></div><div class="stat-box"><div class="stat-num">${past.length}</div><div class="stat-lbl">${escapeHtml(tStr('pastLbl'))}</div></div></div><div class="chips-row">${[['Все', tStr('filterAll')], ['Предстоящие', tStr('upcomingLbl')], ['Прошедшие', tStr('pastLbl')]].map(([k, l]) => `<button class="chip-btn ${activeConcertFilter === k ? 'active' : ''}" onclick="activeConcertFilter='${k}';renderArtistPage()">${escapeHtml(l)}</button>`).join('')}</div>${filteredConcerts.map(c => `<div class="gig-card"><div><div class="gig-badge">${escapeHtml(c.date || '')}</div><div style="font-weight:700">${escapeHtml(c.city || '')}</div><div class="track-sub">${escapeHtml(c.venue || '')}</div></div><button class="gig-status" onclick="toggleConcertStatus('${escapeAttr(c.id)}')">${escapeHtml(c.status === 'Прошёл' ? tStr('pastLbl') : tStr('upcomingLbl'))}</button></div>`).join('')}`;
    } else {
        tabContent = `<div class="similar-shelf">${similarArtists.map(s => { const av = getArtistAvatarFallback(s); return `<div class="similar-card" onclick="openArtistPage(${escapeAttr(jsStringLiteral(s.name))})"><div class="similar-avatar" style="${av ? `background-image:url('${escapeAttr(av)}');--avatar-pos:${escapeAttr(s.avatarPosition || 'center 20%')}` : ''}">${av ? '' : escapeHtml(s.name[0].toUpperCase())}</div><div style="font-family:var(--serif);font-size:13px;font-weight:700">${escapeHtml(s.name)} ${renderVerifiedBadge(s, { mini: true })}</div></div>`; }).join('')}</div>`;
    }
    wrap.innerHTML = `<div class="artist-hero"><div class="artist-hero-banner" style="${banner ? `background-image:url('${escapeAttr(banner)}');--banner-pos:${escapeAttr(a.bannerPosition || 'center 22%')}` : ''}"></div><div class="artist-hero-scrim"><div class="artist-hero-row"><div class="artist-banner-avatar" style="${avatar ? `background-image:url('${escapeAttr(avatar)}');--avatar-pos:${escapeAttr(a.avatarPosition || 'center 20%')}` : ''}">${avatar ? '' : escapeHtml(a.name[0].toUpperCase())}</div><div style="min-width:0"><div class="artist-banner-name">${escapeHtml(a.name)} ${renderVerifiedBadge(a, { onBanner: true })}</div><div class="listeners-meta" style="margin:6px 0 0">${formatCompactCount(followers)} ${escapeHtml(tStr('followersLbl'))} • ${formatCompactCount(effectiveListeners)} ${escapeHtml(tStr('listenersLbl'))}</div></div></div><div class="artist-controls"><div class="artist-controls-left">${playIds.length ? `<button class="shuffle-btn" onclick="playTrack(${playIds[Math.floor(Math.random() * playIds.length)]}, ${JSON.stringify(playIds)}, ${escapeAttr(jsStringLiteral(queueLabel))})">${SHUFFLE_SVG}</button>` : ''}<button class="follow-btn ${a.followed ? 'active' : ''}" onclick="toggleFollowArtist()">${a.followed ? '✓ ' + escapeHtml(tStr('followingLbl')) : '+ ' + escapeHtml(tStr('followLbl'))}</button></div>${playIds.length ? `<button class="play-circle-lg" onclick="playTrack(${playIds[0]}, ${JSON.stringify(playIds)}, ${escapeAttr(jsStringLiteral(queueLabel))})">▶</button>` : ''}</div></div></div>${quickStatsHtml}${storiesHtml}<div class="artist-tabs"><button class="artist-tab ${activeArtistTab === 'music' ? 'active' : ''}" onclick="setArtistTab('music')">${escapeHtml(tStr('tracks'))}</button><button class="artist-tab ${activeArtistTab === 'about' ? 'active' : ''}" onclick="setArtistTab('about')">${escapeHtml(tStr('moreDetailsLbl'))}</button><button class="artist-tab ${activeArtistTab === 'concerts' ? 'active' : ''}" onclick="setArtistTab('concerts')">${escapeHtml(tStr('concertsLbl'))} (${concerts.length})</button><button class="artist-tab ${activeArtistTab === 'related' ? 'active' : ''}" onclick="setArtistTab('related')">${escapeHtml(tStr('artists'))}</button></div>${tabContent}`;
}
async function toggleFollowArtist() { const a = ensureArtist(activeArtistName); a.followed = !a.followed; a.followersCount = Math.max(0, getArtistFollowers(a) + (a.followed ? 1 : -1)); saveData(); await syncCatalogToGitHub(); renderArtistPage(); renderArtistsGrid(); }
async function toggleConcertStatus(id) { const a = ensureArtist(activeArtistName), g = (a.concerts || []).find(c => c.id === id); if (!g) return; g.status = g.status === 'Предстоящий' ? 'Прошёл' : 'Предстоящий'; saveData(); await syncCatalogToGitHub(); renderArtistPage(); }
function openConcertModal() { document.getElementById('modal-sheet').innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><strong style="font-family:var(--serif);font-size:18px">+ ${escapeHtml(tStr('concertsLbl'))}</strong><button class="icon-btn" onclick="closeModal()">✕</button></div><div class="form-card" style="padding:0;border:none;background:transparent"><div class="form-group"><label>${escapeHtml(tStr('cityLbl'))}</label><input id="gig-city"></div><div class="form-group"><label>${escapeHtml(tStr('venueLbl'))}</label><input id="gig-venue"></div><div class="form-group"><label>${escapeHtml(tStr('dateLbl'))}</label><input id="gig-date" placeholder="2026-10-12"></div><div class="form-group"><label>${escapeHtml(tStr('statusLbl'))}</label><select id="gig-status"><option value="Предстоящий">${escapeHtml(tStr('upcomingLbl'))}</option><option value="Прошёл">${escapeHtml(tStr('pastLbl'))}</option></select></div><button class="btn-cherry" onclick="saveConcert()">${escapeHtml(tStr('publish'))}</button></div>`; document.getElementById('modal-backdrop').classList.add('open'); }
async function saveConcert() { const a = ensureArtist(activeArtistName); a.concerts = a.concerts || []; a.concerts.unshift({ id: 'gig-' + Date.now(), city: document.getElementById('gig-city').value.trim() || 'Moscow', venue: document.getElementById('gig-venue').value.trim() || 'Arena', date: document.getElementById('gig-date').value.trim() || '2026-12-01', status: document.getElementById('gig-status').value }); saveData(); await syncCatalogToGitHub(); closeModal(); renderArtistPage(); }
function openArtistEditor() {
    const a = ensureArtist(activeArtistName);
    document.getElementById('modal-sheet').innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><strong style="font-family:var(--serif);font-size:18px">${escapeHtml(a.name)}</strong><button class="icon-btn" onclick="closeModal()">✕</button></div><div class="form-card" style="padding:0;border:none;background:transparent"><div class="form-group"><label>${escapeHtml(tStr('artistNameLbl'))}</label><input id="ed-artist-name" value="${escapeAttr(a.name)}"></div><div class="form-group"><label>${escapeHtml(tStr('avatarLbl'))}</label><input id="ed-artist-avatar" value="${escapeAttr(a.avatarUrl || '')}"><input type="file" id="ed-artist-avatar-file" accept="image/*"><div class="upload-row"><button type="button" class="btn-pill-outline" onclick="uploadInputToGitHub('ed-artist-avatar-file','ed-artist-avatar','ed-avatar-status','artist')">⬆ GitHub</button><span class="upload-status" id="ed-avatar-status"></span></div></div><div class="form-group"><label>${escapeHtml(tStr('cropLbl'))}</label><select id="ed-artist-avatar-pos">${['center top','center 20%','center center','center 35%','center bottom'].map(v => `<option value="${v}" ${(a.avatarPosition || 'center 20%') === v ? 'selected' : ''}>${v}</option>`).join('')}</select></div><div class="form-group"><label>${escapeHtml(tStr('bannerLbl'))}</label><input id="ed-artist-banner" value="${escapeAttr(a.bannerUrl || '')}"><input type="file" id="ed-artist-banner-file" accept="image/*"><div class="upload-row"><button type="button" class="btn-pill-outline" onclick="uploadInputToGitHub('ed-artist-banner-file','ed-artist-banner','ed-banner-status','artist')">⬆ GitHub</button><span class="upload-status" id="ed-banner-status"></span></div></div><div class="form-group"><label>${escapeHtml(tStr('cropLbl'))}</label><select id="ed-artist-banner-pos">${['center top','center 22%','center center','center 40%','center bottom'].map(v => `<option value="${v}" ${(a.bannerPosition || 'center 22%') === v ? 'selected' : ''}>${v}</option>`).join('')}</select></div><div class="form-group"><label>${escapeHtml(tStr('badgeLbl'))}</label><input id="ed-artist-badge-icon" value="${escapeAttr(a.badgeIconUrl || '')}"></div><div class="form-group"><label>${escapeHtml(tStr('listenersLbl'))}</label><input type="number" id="ed-artist-listeners" value="${a.monthlyListeners || 0}"></div><div class="form-group"><label>${escapeHtml(tStr('followersLbl'))}</label><input type="number" id="ed-artist-followers" value="${getArtistFollowers(a)}"></div><div class="form-group"><label>${escapeHtml(tStr('bioLbl'))}</label><textarea id="ed-artist-bio" rows="3">${escapeHtml(a.bio || '')}</textarea></div><div class="form-group" style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" id="ed-artist-verified" ${a.verified ? 'checked' : ''} style="width:auto"><label for="ed-artist-verified" style="margin:0">${escapeHtml(tStr('verifiedLbl'))}</label></div><button class="btn-cherry" onclick="saveArtistEditor()">${escapeHtml(tStr('relSave'))}</button></div>`;
    document.getElementById('modal-backdrop').classList.add('open');
}
async function saveArtistEditor() {
    const a = ensureArtist(activeArtistName), oldName = a.name, newName = (document.getElementById('ed-artist-name').value || '').trim() || oldName;
    a.name = newName; let av = (document.getElementById('ed-artist-avatar').value || '').trim(), bn = (document.getElementById('ed-artist-banner').value || '').trim();
    const avFile = document.getElementById('ed-artist-avatar-file').files[0], bnFile = document.getElementById('ed-artist-banner-file').files[0];
    if (avFile) { try { av = await compressImageToDataUrl(avFile, 540, 0.8); } catch {} }
    if (bnFile) { try { bn = await compressImageToDataUrl(bnFile, 960, 0.78); } catch {} }
    a.avatarUrl = av; a.bannerUrl = bn; a.avatarPosition = document.getElementById('ed-artist-avatar-pos').value; a.bannerPosition = document.getElementById('ed-artist-banner-pos').value;
    a.badgeIconUrl = (document.getElementById('ed-artist-badge-icon').value || '').trim(); a.monthlyListeners = Math.max(0, parseInt(document.getElementById('ed-artist-listeners').value, 10) || 0);
    a.followersCount = Math.max(0, parseInt(document.getElementById('ed-artist-followers').value, 10) || 0); a.bio = document.getElementById('ed-artist-bio').value.trim(); a.verified = document.getElementById('ed-artist-verified').checked;
    if (oldName !== newName) {
        tracks.forEach(t => {
            if (t.artist === oldName) t.artist = newName;
            if (Array.isArray(t.featuredArtists)) t.featuredArtists = t.featuredArtists.map(f => f === oldName ? newName : f);
            t.releaseKeys = getTrackReleaseKeys(t).map(k => k.startsWith(`${oldName}__`) ? `${newName}__${k.slice(oldName.length + 2)}` : k);
        });
        activeArtistName = newName;
    }
    saveData(); await syncCatalogToGitHub(); closeModal(); renderArtistPage(); renderArtistsGrid(); renderCharts();
}

// Похожие артисты: сначала общие треки (фиты), затем близкие годы выхода и популярность.
function getSimilarArtists(a) {
    const info = x => { const list = tracks.filter(t => trackInvolvesArtist(t, x.name)); return { list, year: list.reduce((s, t) => s + (Number(t.year) || 2026), 0) / (list.length || 1), size: Math.log10(1 + list.reduce((s, t) => s + (Number(t.streams) || 0), 0)) }; };
    const base = info(a);
    return artists.filter(x => x.name.toLowerCase() !== a.name.toLowerCase()).map(x => {
        const i = info(x), collab = i.list.some(t => trackInvolvesArtist(t, a.name)) ? 10 : 0;
        return [x, collab + Math.max(0, 3 - Math.abs(i.year - base.year)) + Math.max(0, 3 - Math.abs(i.size - base.size))];
    }).sort((x, y) => y[1] - x[1]).map(x => x[0]);
}
// «It's …» и «… Radio» есть у каждого артиста с треками и собираются сами.
function getArtistPlaylists(a) {
    const byStreams = name => tracks.filter(t => trackInvolvesArtist(t, name)).sort((x, y) => y.streams - x.streams);
    const own = byStreams(a.name), auto = [];
    if (own.length) {
        const cover = getArtistAvatarFallback(a), seen = new Set(own.map(t => t.id));
        const others = [], pools = getSimilarArtists(a).map(x => byStreams(x.name).filter(t => !seen.has(t.id))).filter(p => p.length).slice(0, 6);
        for (let n = 0; n < 3; n++) pools.forEach(p => { const t = p[n]; if (t && !seen.has(t.id)) { seen.add(t.id); others.push(t); } });
        const radio = [];
        for (let n = 0; n < Math.max(Math.min(own.length, 15), others.length); n++) { if (n < 15 && own[n]) radio.push(own[n]); if (others[n]) radio.push(others[n]); }
        auto.push({ title: `It's ${a.name}`, kind: 'its', coverUrl: cover, trackIds: own.map(t => t.id) });
        auto.push({ title: `${a.name} Radio`, kind: 'radio', coverUrl: '', trackIds: radio.map(t => t.id) });
    }
    return [...auto, ...(a.playlists || []).filter(p => !p.isAuto)];
}
function getPlaylistTracks(p) { const byId = new Map(tracks.map(t => [t.id, t])); return (p.trackIds || []).map(id => byId.get(id)).filter(Boolean); }
