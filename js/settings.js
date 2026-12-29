const SHUFFLE_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>`;
const VERIFIED_BADGE_SVG = `<svg class="badge-svg" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path fill="#C80C1F" d="M12 1.2l2.5 2.4 3.4-.5 1.1 3.3 3.1 1.5-.8 3.3 1.7 3-2.5 2.4.5 3.4-3.3 1.1-1.5 3.1-3.3-.8-3 1.7-2.4-2.5-3.4.5-1.1-3.3-3.1-1.5.8-3.3-1.7-3 2.5-2.4-.5-3.4 3.3-1.1 1.5-3.1 3.3.8 3-1.7z"/><path d="M7.3 12.4l3 3 6.5-6.9" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

let ghConfig = safeJsonParse(localStorage.getItem(KEY_GH), null) || { owner: 'luniska366-bot', repo: 'MMUSIC', branch: 'main', token: '', syncCatalog: true };
const savedLang = localStorage.getItem(KEY_LANG);
let currentLang = SUPPORTED_LANGS.includes(savedLang) ? savedLang : 'ru';

function tStr(key) { return (I18N[currentLang] && I18N[currentLang][key]) || EN_BASE[key] || key; }
function applyLanguage(lang) {
    currentLang = SUPPORTED_LANGS.includes(lang) ? lang : 'ru';
    localStorage.setItem(KEY_LANG, currentLang);
    document.documentElement.lang = currentLang;
    document.documentElement.dir = currentLang === 'ar' ? 'rtl' : 'ltr';
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const k = el.dataset.i18n;
        if (k === 'inboxFix1' || k === 'inboxFix2' || k === 'inboxFix3') el.innerHTML = tStr(k);
        else el.textContent = tStr(k);
    });
    const searchInp = document.getElementById('home-search-input');
    if (searchInp) searchInp.placeholder = tStr('searchPlaceholder');
    const langLbl = document.getElementById('lang-status-label');
    if (langLbl) langLbl.textContent = tStr('langLabel');
    document.querySelectorAll('#lang-switch-grid .lang-btn').forEach(btn => btn.classList.toggle('active', btn.dataset.lang === currentLang));
    if (!currentTrack) {
        document.getElementById('player-title').textContent = tStr('pickTrack');
        document.getElementById('player-artist').textContent = `MMusic v${APP_VERSION}`;
    }
    applyTheme(document.body.dataset.theme || 'light');
    applyGlass(document.body.dataset.glass || 'on');
    applyCherryAccents(document.body.dataset.cherry || 'on');
    applyCelebrateUi();
    syncNowPlayingUi();
    updateSleepUi();
    if (document.getElementById('view-home').classList.contains('active')) renderCharts();
    if (document.getElementById('view-artist').classList.contains('active') && activeArtistName) renderArtistPage();
    if (document.getElementById('view-release').classList.contains('active') && activeReleaseKey) renderReleasePage();
    if (document.getElementById('view-track').classList.contains('active') && currentTrack) openTrackPage(currentTrack.id);
    if (document.getElementById('view-charts').classList.contains('active')) renderChartsTab();
    if (document.getElementById('view-library').classList.contains('active')) renderLibrary();
    if (document.getElementById('view-history').classList.contains('active')) renderHistory();
    if (document.getElementById('view-profile').classList.contains('active')) renderProfileStats();
}
async function setLanguage(lang) { applyLanguage(lang); await syncCatalogToGitHub(); }

function applyGlass(mode) {
    const isOff = mode === 'off';
    document.body.dataset.glass = isOff ? 'off' : 'on';
    localStorage.setItem(KEY_GLASS, isOff ? 'off' : 'on');
    const label = document.getElementById('glass-status-label'), btn = document.getElementById('glass-toggle-btn');
    if (label) label.textContent = isOff ? tStr('glassOff') : tStr('glassOn');
    if (btn) btn.textContent = isOff ? tStr('enableGlass') : tStr('disableGlass');
}
async function toggleGlass() { applyGlass(document.body.dataset.glass === 'off' ? 'on' : 'off'); await syncCatalogToGitHub(); }

function applyCherryAccents(mode) {
    const isOff = mode === 'off';
    document.body.dataset.cherry = isOff ? 'off' : 'on';
    localStorage.setItem(KEY_CHERRY, isOff ? 'off' : 'on');
    const label = document.getElementById('cherry-status-label'), btn = document.getElementById('cherry-toggle-btn');
    if (label) label.textContent = isOff ? tStr('cherryOff') : tStr('cherryOn');
    if (btn) btn.textContent = isOff ? tStr('enableCherry') : tStr('disableCherry');
}
async function toggleCherryAccents() { applyCherryAccents(document.body.dataset.cherry === 'off' ? 'on' : 'off'); await syncCatalogToGitHub(); }

let uiPrefs = safeJsonParse(localStorage.getItem(KEY_UI), null) || { headerLogoUrl: 'assets/logo-header.jpg', celebrateOnAdd: true };
if (uiPrefs.celebrateOnAdd === undefined) uiPrefs.celebrateOnAdd = true;
function applyCelebrateUi() {
    const on = Boolean(uiPrefs.celebrateOnAdd);
    const lbl = document.getElementById('celebrate-status-label'), btn = document.getElementById('celebrate-toggle-btn');
    if (lbl) lbl.textContent = on ? tStr('celebrateOn') : tStr('celebrateOff');
    if (btn) btn.textContent = on ? tStr('disableCelebrate') : tStr('enableCelebrate');
}
async function toggleCelebrateAnim() {
    uiPrefs.celebrateOnAdd = !uiPrefs.celebrateOnAdd;
    localStorage.setItem(KEY_UI, JSON.stringify(uiPrefs));
    applyCelebrateUi();
    await syncCatalogToGitHub();
}
function triggerPublishCelebration() {
    if (!uiPrefs.celebrateOnAdd) return;
    const layer = document.getElementById('celebrate-layer'); if (!layer) return;
    const icons = ['🍒', '♥', '♫', '♪', '🍒', '💖'];
    layer.innerHTML = Array.from({ length: 18 }, (_, i) => {
        const left = (4 + ((i * 5.3) % 92)).toFixed(1);
        const sz = (22 + (i % 4) * 7) + 'px';
        const dur = (1.4 + (i % 5) * 0.22).toFixed(2) + 's';
        const delay = ((i % 6) * 0.08).toFixed(2) + 's';
        const dx = ((i % 2 === 0 ? 1 : -1) * (16 + (i % 3) * 14)) + 'px';
        const rot = ((i % 2 === 0 ? 1 : -1) * (14 + (i % 3) * 10)) + 'deg';
        return `<span class="celebrate-item" style="left:${left}%;--sz:${sz};--dur:${dur};--delay:${delay};--dx:${dx};--rot:${rot}">${icons[i % icons.length]}</span>`;
    }).join('');
    setTimeout(() => { layer.innerHTML = ''; }, 2800);
}

function loadGitHubInputs() {
    const o = document.getElementById('gh-owner'); if (!o) return;
    o.value = ghConfig.owner || ''; document.getElementById('gh-repo').value = ghConfig.repo || '';
    document.getElementById('gh-branch').value = ghConfig.branch || 'main';
    document.getElementById('gh-token').value = ghConfig.token || '';
    document.getElementById('gh-sync-catalog').checked = Boolean(ghConfig.syncCatalog);
}
function saveGitHubConfig() {
    ghConfig = { owner: (document.getElementById('gh-owner').value || '').trim(), repo: (document.getElementById('gh-repo').value || '').trim(), branch: (document.getElementById('gh-branch').value || 'main').trim() || 'main', token: (document.getElementById('gh-token').value || '').trim(), syncCatalog: Boolean(document.getElementById('gh-sync-catalog').checked) };
    localStorage.setItem(KEY_GH, JSON.stringify(ghConfig));
    alert(tStr('ghSavedAlert'));
}
function clearGitHubToken() { ghConfig.token = ''; localStorage.setItem(KEY_GH, JSON.stringify(ghConfig)); loadGitHubInputs(); alert(tStr('tokenRemovedAlert')); }
