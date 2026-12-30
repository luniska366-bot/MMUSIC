function runSplash() {
    const splash = document.getElementById('mmusic-splash'); if (!splash) return;
    const titleEl = document.getElementById('mmusic-splash-title');
    if (titleEl) titleEl.innerHTML = [...'MMusic'].map((ch, i) => `<span class="mmusic-letter" style="animation-delay:${(0.18 + i * 0.09).toFixed(2)}s">${ch}</span>`).join('');
    const particlesEl = document.getElementById('mmusic-splash-particles');
    if (particlesEl) {
        const glyphs = ['🍒', '♪', '♫', '🍒', '✦', '♪'];
        const items = [{ left: '10%', size: '24px', dur: '3.0s', delay: '0.0s' }, { left: '22%', size: '20px', dur: '3.4s', delay: '0.35s' }, { left: '36%', size: '26px', dur: '2.9s', delay: '0.15s' }, { left: '54%', size: '21px', dur: '3.3s', delay: '0.5s' }, { left: '70%', size: '25px', dur: '3.1s', delay: '0.25s' }, { left: '84%', size: '22px', dur: '3.5s', delay: '0.6s' }, { left: '92%', size: '18px', dur: '2.8s', delay: '0.4s' }, { left: '5%', size: '19px', dur: '3.2s', delay: '0.7s' }];
        particlesEl.innerHTML = items.map((it, idx) => `<span class="mmusic-particle" style="left:${it.left};--size:${it.size};--dur:${it.dur};--delay:${it.delay}">${glyphs[idx % glyphs.length]}</span>`).join('');
    }
    const hide = () => { splash.classList.add('hide'); setTimeout(() => splash.remove(), 700); };
    if (sessionStorage.getItem('mmusic_v094_splash_done')) { splash.remove(); return; }
    sessionStorage.setItem('mmusic_v094_splash_done', '1');
    setTimeout(hide, 2200); setTimeout(hide, 4200);
}

function normalizeAudioPath(raw) {
    const val = (raw || '').trim(); if (!val) return '';
    const blobMatch = val.match(/^https?:\/\/github\.com\/[^/]+\/[^/]+\/blob\/[^/]+\/(.+)$/i);
    if (blobMatch) return decodeURIComponent(blobMatch[1]).replace(/^\/+/, '');
    const rawMatch = val.match(/^https?:\/\/raw\.githubusercontent\.com\/[^/]+\/[^/]+\/[^/]+\/(.+)$/i);
    if (rawMatch && window.location.protocol.startsWith('http') && window.location.hostname.endsWith('github.io')) return decodeURIComponent(rawMatch[1]).replace(/^\/+/, '');
    return val;
}
function toAbsoluteArtworkUrl(raw) {
    const val = (raw || '').trim();
    if (!val) return '';
    if (/^(https?:|data:|blob:)/i.test(val)) return val;
    try { return new URL(val, window.location.href).href; } catch { return val; }
}
function renderVerifiedBadge(artist, opts = {}) {
    if (!artist || !artist.verified) return '';
    const cls = ['verified-badge', opts.onBanner ? 'on-banner' : '', opts.mini ? 'mini' : ''].filter(Boolean).join(' ');
    const customLogo = (artist.badgeIconUrl || '').trim();
    const label = opts.mini ? '' : tStr('verifiedLbl');
    const icon = customLogo ? `<img class="badge-logo-img" src="${escapeAttr(customLogo)}" alt="">` : VERIFIED_BADGE_SVG;
    return `<span class="${cls}">${icon}${label ? `<span>${escapeHtml(label)}</span>` : ''}</span>`;
}
function currentTheme() { return localStorage.getItem(KEY_THEME) || 'light'; }
function applyTheme(theme) {
    const name = theme === 'dark' || theme === 'xmas' || theme === 'autumn' || theme === 'summer' || theme === 'valentine' ? theme : 'light';
    // Christmas, Autumn, Summer и Valentine: тёмные темы со своими цветами, поэтому все тёмные стили продолжают работать.
    document.body.dataset.theme = name === 'light' ? 'light' : 'dark';
    document.body.dataset.season = name === 'xmas' || name === 'autumn' || name === 'summer' || name === 'valentine' ? name : '';
    renderLeaves();
    renderConfetti();
    renderPetals();
    localStorage.setItem(KEY_THEME, name);
    const label = document.getElementById('theme-status-label');
    if (label) label.textContent = name === 'xmas' ? XMAS_THEME_NAME : name === 'autumn' ? AUTUMN_THEME_NAME : name === 'summer' ? SUMMER_THEME_NAME : name === 'valentine' ? VALENTINE_THEME_NAME : tStr(name === 'dark' ? 'darkTheme' : 'lightTheme');
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', { light: '#5D0914', dark: '#120608', xmas: '#16392c', autumn: '#12100E', summer: '#071E18', valentine: '#180710' }[name]);
}
// Редкий едва заметный листопад, только в теме Autumn.
function renderLeaves() {
    const layer = document.getElementById('leaf-layer'); if (!layer) return;
    if (document.body.dataset.season !== 'autumn') { layer.innerHTML = ''; return; }
    if (layer.children.length) return;
    const kinds = ['red', 'orange', 'gold'];
    layer.innerHTML = Array.from({ length: 12 }, (_, i) => {
        const dur = 16 + (i * 7) % 13;
        return `<span style="left:${(i * 31.3) % 96}%;--s:${13 + (i * 5) % 12}px;--o:${(0.22 + ((i * 11) % 22) / 100).toFixed(2)};--dx:${(i % 2 ? 1 : -1) * (24 + (i % 4) * 14)}px;background-image:url('assets/autumn/leaf-${kinds[i % 3]}.svg');animation-duration:${dur}s;animation-delay:-${(i * 19) % dur}s"></span>`;
    }).join('');
}
// Лёгкое карнавальное конфетти, только в теме Summer.
function renderConfetti() {
    const layer = document.getElementById('confetti-layer'); if (!layer) return;
    if (document.body.dataset.season !== 'summer') { layer.innerHTML = ''; return; }
    if (layer.children.length) return;
    const colors = ['#FFDF00', '#FFCC00', '#FFE98A', '#FFCC00', '#00B84D'];
    layer.innerHTML = Array.from({ length: 26 }, (_, i) => {
        const dur = 14 + (i * 7) % 12, size = 4 + (i * 3) % 4, round = i % 3 === 0;
        return `<span style="left:${(i * 37.7) % 98}%;--s:${size}px;--h:${round ? size : size * 2}px;--r:${round ? '50%' : '1px'};--c:${colors[i % colors.length]};--o:${(0.3 + ((i * 11) % 35) / 100).toFixed(2)};--dx:${(i % 2 ? 1 : -1) * (14 + (i % 4) * 10)}px;animation-duration:${dur}s;animation-delay:-${(i * 19) % dur}s"></span>`;
    }).join('');
}
// Плавные лепестки роз и сердечки разного размера, только в теме Valentine.
function renderPetals() {
    const layer = document.getElementById('petal-layer'); if (!layer) return;
    if (document.body.dataset.season !== 'valentine') { layer.innerHTML = ''; return; }
    if (layer.children.length) return;
    const kinds = ['petal-1', 'heart-soft', 'petal-2'];
    layer.innerHTML = Array.from({ length: 20 }, (_, i) => {
        const dur = 15 + (i * 7) % 13;
        return `<span style="left:${(i * 33.1) % 96}%;--s:${9 + (i * 5) % 16}px;--o:${(0.25 + ((i * 11) % 36) / 100).toFixed(2)};--dx:${(i % 2 ? 1 : -1) * (18 + (i % 4) * 12)}px;background-image:url('assets/valentine/${kinds[i % 3]}.svg');animation-duration:${dur}s;animation-delay:-${(i * 19) % dur}s"></span>`;
    }).join('');
}
async function toggleTheme() { applyTheme(document.body.dataset.theme === 'dark' ? 'light' : 'dark'); await syncCatalogToGitHub(); }

function applyHeaderLogo() {
    const img = document.getElementById('header-logo-img'), splashImg = document.getElementById('splash-logo-img'), input = document.getElementById('setting-header-logo'), src = (uiPrefs.headerLogoUrl || '').trim();
    if (input) input.value = src;
    [img, splashImg].forEach(el => { if (!el) return; if (!src) { el.style.display = 'none'; return; } el.style.display = 'inline-block'; el.src = src; });
}
async function saveHeaderLogoSettings() {
    let url = (document.getElementById('setting-header-logo').value || '').trim();
    const file = document.getElementById('setting-header-logo-file').files[0];
    if (file) { try { url = await compressImageToDataUrl(file, 256, 0.85); } catch {} }
    uiPrefs.headerLogoUrl = url; localStorage.setItem(KEY_UI, JSON.stringify(uiPrefs)); applyHeaderLogo(); await syncCatalogToGitHub();
    alert(tStr('logoSavedAlert'));
}

function sanitizeArtistsList(rawArtists) {
    if (!Array.isArray(rawArtists)) return [];
    return rawArtists.map(a => ({
        ...a,
        followersCount: Number.isFinite(Number(a.followersCount)) ? Number(a.followersCount) : Math.max(120, Math.round((Number(a.monthlyListeners) || 0) * 0.35)),
        stories: Array.isArray(a.stories) ? a.stories : [],
        avatarPosition: a.avatarPosition || 'center 20%',
        bannerPosition: a.bannerPosition || 'center 22%',
        playlists: Array.isArray(a.playlists) ? a.playlists.map(p => { const pCopy = { ...p }; if (pCopy.isAuto) pCopy.coverUrl = (a.avatarUrl || a.bannerUrl || '').trim(); return pCopy; }) : []
    }));
}
function normalizeTrackReleases(t) {
    const mainAlbum = (t.album || 'Single').trim();
    const primaryKey = `${t.artist}__${mainAlbum}`;
    const list = Array.isArray(t.releaseKeys) ? t.releaseKeys.map(k => String(k || '').trim()).filter(Boolean) : [];
    if (!list.includes(primaryKey)) list.unshift(primaryKey);
    return { ...t, id: Number(t.id), album: mainAlbum, releaseKeys: [...new Set(list)], featuredArtists: Array.isArray(t.featuredArtists) ? t.featuredArtists : [] };
}
function migrateStorage() {
    let t = safeJsonParse(localStorage.getItem(KEY_TRACKS), null), a = safeJsonParse(localStorage.getItem(KEY_ARTISTS), null);
    return { tracks: t || [], artists: a || [] };
}
