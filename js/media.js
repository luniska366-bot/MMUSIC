/* Media Session API (v0.9.4 fix) */
function syncMediaSession(track) {
    if (!('mediaSession' in navigator)) return;
    try {
        if (!track) {
            navigator.mediaSession.metadata = null;
            navigator.mediaSession.playbackState = 'none';
            return;
        }
        const feats = getTrackFeats(track);
        const artistStr = feats.length ? `${track.artist} feat. ${feats.join(', ')}` : (track.artist || 'MMusic');
        const albumStr = (track.album || '').trim() || `MMusic v${APP_VERSION}`;
        const covRaw = getCover(track) || uiPrefs.headerLogoUrl || 'icon.png';
        const covUrl = toAbsoluteArtworkUrl(covRaw);
        const artwork = covUrl ? [
            { src: covUrl, sizes: '96x96', type: 'image/jpeg' },
            { src: covUrl, sizes: '256x256', type: 'image/jpeg' },
            { src: covUrl, sizes: '512x512', type: 'image/jpeg' }
        ] : [];
        navigator.mediaSession.metadata = new MediaMetadata({
            title: track.title || 'Track',
            artist: artistStr,
            album: albumStr,
            artwork
        });
        navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
        updateMediaSessionPosition();
    } catch {}
}
function updateMediaSessionPosition() {
    if (!('mediaSession' in navigator) || typeof navigator.mediaSession.setPositionState !== 'function') return;
    try {
        if (Number.isFinite(audioEl.duration) && audioEl.duration > 0) {
            navigator.mediaSession.setPositionState({
                duration: audioEl.duration,
                playbackRate: audioEl.playbackRate || 1,
                position: Math.min(audioEl.currentTime || 0, audioEl.duration)
            });
        }
    } catch {}
}
function setupMediaSessionHandlers() {
    if (!('mediaSession' in navigator)) return;
    const handlers = {
        play: () => { if (!currentTrack && tracks.length) playTrack(tracks[0].id); else if (audioEl.src) audioEl.play().catch(() => {}); },
        pause: () => { audioEl.pause(); },
        previoustrack: () => prevTrack(),
        nexttrack: () => nextTrack(),
        seekto: details => {
            if (!Number.isFinite(audioEl.duration) || audioEl.duration <= 0) return;
            const target = typeof details.seekTime === 'number' ? details.seekTime : 0;
            audioEl.currentTime = Math.max(0, Math.min(audioEl.duration, target));
            updateMediaSessionPosition();
        },
        stop: () => { audioEl.pause(); audioEl.currentTime = 0; isPlaying = false; syncNowPlayingUi(); syncMediaSession(currentTrack); }
    };
    Object.entries(handlers).forEach(([action, fn]) => { try { navigator.mediaSession.setActionHandler(action, fn); } catch {} });
}

/* Dynamic Cover Palette for Now Playing (v0.9.4 fix) */
function resetNowPlayingPalette() {
    const sheet = document.getElementById('now-playing-sheet');
    if (!sheet) return;
    const isCherry = document.body.dataset.cherry !== 'off';
    sheet.style.setProperty('--np-color-1', isCherry ? 'var(--accent-bright)' : '#58484c');
    sheet.style.setProperty('--np-color-2', isCherry ? 'var(--cherry-deep)' : '#2d2427');
    sheet.style.setProperty('--np-color-dark', isCherry ? '#170306' : '#110d0e');
}
function extractCoverPalette(coverUrl) {
    return new Promise(resolve => {
        const fallback = { c1: 'var(--accent-bright)', c2: 'var(--cherry-deep)', dark: '#170306' };
        if (!coverUrl) return resolve(fallback);
        if (coverPaletteCache.has(coverUrl)) return resolve(coverPaletteCache.get(coverUrl));
        const img = new Image();
        if (!coverUrl.startsWith('data:') && !coverUrl.startsWith('blob:')) img.crossOrigin = 'anonymous';
        const timer = setTimeout(() => resolve(fallback), 1600);
        img.onload = () => {
            clearTimeout(timer);
            try {
                const canvas = document.createElement('canvas');
                canvas.width = 24; canvas.height = 24;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, 24, 24);
                const data = ctx.getImageData(0, 0, 24, 24).data;
                let rSum = 0, gSum = 0, bSum = 0, count = 0;
                let satR = 0, satG = 0, satB = 0, satCount = 0;
                for (let i = 0; i < data.length; i += 4) {
                    const a = data[i + 3]; if (a < 128) continue;
                    const r = data[i], g = data[i + 1], b = data[i + 2];
                    rSum += r; gSum += g; bSum += b; count++;
                    const max = Math.max(r, g, b), min = Math.min(r, g, b);
                    if (max - min > 36) { satR += r; satG += g; satB += b; satCount++; }
                }
                if (!count) return resolve(fallback);
                const avgR = rSum / count, avgG = gSum / count, avgB = bSum / count;
                const vibR = satCount ? satR / satCount : avgR;
                const vibG = satCount ? satG / satCount : avgG;
                const vibB = satCount ? satB / satCount : avgB;
                const clamp = v => Math.max(0, Math.min(255, Math.round(v)));
                const pal = {
                    c1: `rgb(${clamp(vibR * 1.06 + 14)}, ${clamp(vibG * 1.04 + 10)}, ${clamp(vibB * 1.04 + 10)})`,
                    c2: `rgb(${clamp(avgR * 0.72)}, ${clamp(avgG * 0.72)}, ${clamp(avgB * 0.72)})`,
                    dark: `rgb(${clamp(avgR * 0.22)}, ${clamp(avgG * 0.20)}, ${clamp(avgB * 0.22)})`
                };
                coverPaletteCache.set(coverUrl, pal);
                resolve(pal);
            } catch { resolve(fallback); }
        };
        img.onerror = () => { clearTimeout(timer); resolve(fallback); };
        img.src = coverUrl;
    });
}
async function applyNowPlayingPalette(coverUrl) {
    const token = ++paletteRequestToken;
    const sheet = document.getElementById('now-playing-sheet');
    if (!sheet) return;
    if (!coverUrl) { resetNowPlayingPalette(); return; }
    const pal = await extractCoverPalette(coverUrl);
    if (token !== paletteRequestToken) return;
    sheet.style.setProperty('--np-color-1', pal.c1);
    sheet.style.setProperty('--np-color-2', pal.c2);
    sheet.style.setProperty('--np-color-dark', pal.dark);
}
