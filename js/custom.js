// Акцентные цвета, темы, стиль интерфейса, скрытие кнопок и разделы настроек.
// Всё это хранится только на этом устройстве.
const ACCENTS = { cherry: '#74070e', rose: '#b0145a', violet: '#6d28d9', blue: '#1d4ed8', teal: '#0f6e6e', emerald: '#17693a', amber: '#a84b0c', graphite: '#3b4a5f' };

const BUTTON_GROUPS = [
    ['groupMini', [
        ['mini-shuffle', 'btnShuffle', '.player-bar [onclick="toggleShuffleMode()"]'],
        ['mini-repeat', 'btnRepeat', '.player-bar [onclick="toggleRepeatMode()"]'],
        ['mini-prev', 'btnPrev', '.player-bar [onclick="prevTrack()"]'],
        ['mini-next', 'btnNext', '.player-bar [onclick="nextTrack()"]'],
        ['mini-queue', 'queueTitle', '.player-bar [onclick="openQueueModal()"]'],
        ['mini-expand', 'btnExpand', '.player-sub-row [onclick="openNowPlaying()"]']
    ]],
    // visibility вместо display там, где важно не сдвинуть кнопку play и заголовок
    ['groupPlayer', [
        ['np-shuffle', 'btnShuffle', '#np-shuffle-btn', 'keep'],
        ['np-repeat', 'btnRepeat', '#np-repeat-btn', 'keep'],
        ['np-like', 'btnLike', '#np-like-btn'],
        ['np-lyrics', 'lyricsLbl', '#np-lyrics-toggle', 'keep'],
        ['np-details', 'moreDetailsLbl', '.np-action-chip[onclick="openCurrentTrackFromPlayer()"]'],
        ['np-artist', 'artistWord', '.np-action-chip[onclick="openCurrentArtistFromPlayer()"]'],
        ['np-playlist', 'trackAddPl', '.np-action-chip[onclick="addCurrentTrackToPlaylist()"]'],
        ['np-queue', 'queueTitle', '.np-action-chip[onclick="openQueueModal()"]'],
        ['np-sleep', 'sleepTimer', '#np-sleep-btn']
    ]],
    ['groupArtist', [
        ['artist-shuffle', 'btnShuffle', '#view-artist .shuffle-btn'],
        ['artist-follow', 'followLbl', '#view-artist .follow-btn'],
        ['artist-story', 'storiesLbl', '#view-artist [onclick="openStoryModal()"]'],
        ['artist-concert', 'concertsLbl', '#view-artist [onclick="openConcertModal()"]'],
        ['artist-edit', 'editProfile', '#view-artist .hero-icon-btn[onclick="openArtistEditor()"]']
    ]]
];

function hiddenButtons() { const list = safeJsonParse(localStorage.getItem(KEY_HIDDEN), []); return Array.isArray(list) ? list : []; }
function applyHiddenButtons() {
    const hidden = hiddenButtons(), all = BUTTON_GROUPS.flatMap(g => g[1]);
    let css = all.filter(b => hidden.includes(b[0])).map(b => `${b[2]} { ${b[3] ? 'visibility: hidden' : 'display: none'} !important; }`).join('\n');
    const chips = ['np-details', 'np-artist', 'np-playlist', 'np-queue', 'np-sleep'];
    if (chips.every(id => hidden.includes(id))) css += '\n.np-bottom-actions { display: none !important; }';
    let style = document.getElementById('hidden-buttons-style');
    if (!style) { style = document.createElement('style'); style.id = 'hidden-buttons-style'; document.head.appendChild(style); }
    style.textContent = css;
    if (hidden.includes('np-lyrics') && npLyricsOpen) toggleNowPlayingLyrics();
}
function toggleButtonVisibility(id) {
    const hidden = hiddenButtons();
    localStorage.setItem(KEY_HIDDEN, JSON.stringify(hidden.includes(id) ? hidden.filter(x => x !== id) : [...hidden, id]));
    applyHiddenButtons(); renderCustomUi();
}

function currentAccent() { const a = localStorage.getItem(KEY_ACCENT); return ACCENTS[a] ? a : 'cherry'; }
function applyAccent(name) {
    // Вишнёвый — исходная палитра приложения, для него ничего не переопределяется.
    if (name === 'cherry') delete document.body.dataset.accent; else document.body.dataset.accent = name;
}
async function setAccent(name) {
    localStorage.setItem(KEY_ACCENT, name); applyAccent(name);
    const wasOff = document.body.dataset.cherry === 'off';
    if (wasOff) applyCherryAccents('on');
    renderCustomUi();
    if (wasOff) await syncCatalogToGitHub();
}
function setThemeChoice(name) { applyTheme(name); renderSnow(); renderCustomUi(); syncCatalogToGitHub(); }
function setUiStyle(style) { localStorage.setItem(KEY_UI_STYLE, style); document.body.dataset.ui = style; renderCustomUi(); }
function toggleSnow() { localStorage.setItem(KEY_SNOW, localStorage.getItem(KEY_SNOW) === 'off' ? 'on' : 'off'); renderSnow(); renderCustomUi(); }

function renderSnow() {
    const layer = document.getElementById('snow-layer');
    const on = document.body.dataset.season === 'xmas' && localStorage.getItem(KEY_SNOW) !== 'off';
    if (!on) { layer.innerHTML = ''; return; }
    if (layer.children.length) return;
    layer.innerHTML = Array.from({ length: 34 }, (_, i) => {
        const dur = 9 + (i * 7) % 11;
        return `<span style="left:${(i * 29.7) % 100}%;--s:${3 + (i * 3) % 6}px;--o:${(0.3 + ((i * 13) % 40) / 100).toFixed(2)};--dx:${(i % 2 ? 1 : -1) * (12 + (i % 5) * 9)}px;animation-duration:${dur}s;animation-delay:-${(i * 17) % dur}s"></span>`;
    }).join('');
}

function themePreview(kind, extra = '') {
    return `<span class="preview preview-${kind}" aria-hidden="true">${extra}<i class="pv-head"></i><i class="pv-row"></i><i class="pv-row"></i><i class="pv-player"><b></b></i></span>`;
}
function renderCustomUi() {
    const themes = document.getElementById('theme-cards'); if (!themes) return;
    const card = (active, onclick, preview, label) => `<button type="button" class="theme-card ${active ? 'active' : ''}" aria-pressed="${active}" onclick="${onclick}">${preview}<span class="theme-card-name">${escapeHtml(label)}</span></button>`;
    const theme = currentTheme(), style = document.body.dataset.ui;
    themes.innerHTML = card(theme === 'dark', "setThemeChoice('dark')", themePreview('dark'), tStr('darkTheme'))
        + card(theme === 'light', "setThemeChoice('light')", themePreview('light'), tStr('lightTheme'))
        + card(theme === 'xmas', "setThemeChoice('xmas')", themePreview('xmas', '<em>❄</em><em>❄</em><em>🎄</em>'), XMAS_THEME_NAME)
        + card(theme === 'autumn', "setThemeChoice('autumn')", themePreview('autumn', '<u></u><u></u>'), AUTUMN_THEME_NAME)
        + card(theme === 'summer', "setThemeChoice('summer')", themePreview('summer', '<u></u><u></u><u></u>'), SUMMER_THEME_NAME)
        + card(theme === 'valentine', "setThemeChoice('valentine')", themePreview('valentine', '<u></u><u></u><u></u>'), VALENTINE_THEME_NAME);
    document.getElementById('style-cards').innerHTML = card(style !== 'festive', "setUiStyle('standard')", themePreview('standard'), tStr('uiStandard'))
        + card(style === 'festive', "setUiStyle('festive')", themePreview('festive', '<u></u><em>🎁</em>'), tStr('uiFestive'));
    document.getElementById('accent-grid').innerHTML = Object.entries(ACCENTS).map(([name, color]) => {
        const active = currentAccent() === name && document.body.dataset.cherry !== 'off';
        return `<button type="button" class="accent-dot ${active ? 'active' : ''}" style="--dot:${color}" onclick="setAccent('${name}')" aria-label="${name}" aria-pressed="${active}">${active ? '✓' : ''}</button>`;
    }).join('');
    document.getElementById('snow-row').style.display = theme === 'xmas' ? 'flex' : 'none';
    document.getElementById('snow-switch').setAttribute('aria-checked', localStorage.getItem(KEY_SNOW) !== 'off');
    const hidden = hiddenButtons();
    document.getElementById('button-toggles').innerHTML = BUTTON_GROUPS.map(([group, list]) => `<div class="set-group">${escapeHtml(tStr(group))}</div>` + list.map(([id, key]) =>
        `<div class="set-switch-row"><span>${escapeHtml(tStr(key).replace(/^\+\s*/, ''))}</span><button type="button" class="switch" role="switch" aria-checked="${!hidden.includes(id)}" aria-label="${escapeAttr(tStr(key))}" onclick="toggleButtonVisibility('${id}')"></button></div>`).join('')).join('');
}

function openSettingsSection(name) {
    const view = document.getElementById('view-settings');
    view.querySelector('.set-root').style.display = name ? 'none' : 'block';
    view.querySelectorAll('.set-page').forEach(p => p.classList.toggle('active', p.dataset.sec === name));
    renderCustomUi();
    window.scrollTo(0, 0);
}

function initCustomUi() {
    applyAccent(currentAccent());
    document.body.dataset.ui = localStorage.getItem(KEY_UI_STYLE) === 'festive' ? 'festive' : 'standard';
    applyHiddenButtons(); renderSnow();
}
