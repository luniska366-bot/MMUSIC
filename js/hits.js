// «Стал хитом» и распределение суточных стримов артиста по его трекам.
// Хит у трека, релиза или артиста: hit = { mode: 'trend' | 'viral', badge, steps, last }.
const HIT_VIRAL = 6, HIT_TREND_STEP = 0.35, HIT_TREND_MAX = 4;

function hitFactor(hit) {
    if (!hit) return 1;
    return hit.mode === 'viral' ? HIT_VIRAL : Math.min(HIT_TREND_MAX, 1 + HIT_TREND_STEP * (hit.steps || 0));
}
function flameSvg() { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#ff5a1f" d="M12.6 2c.5 3.3-1 4.9-2.700 6.700C8 10.700 5.500 12.600 5.500 15.800A6.400 6.400 0 0 0 12 22a6.400 6.400 0 0 0 6.500-6.400c0-2.700-1.300-4.800-2.700-6.300-.2 1.500-.9 2.500-2 3 .7-3.900-.2-7.600-1.200-10.300z"/><path fill="#ffd23f" d="M12.100 12.500c-1.700 1.900-3 3-3 5a3 3 0 0 0 6 0c0-1.800-1.300-3.200-3-5z"/></svg>'; }
function hitBadge(obj) { return obj && obj.hit && obj.hit.badge ? `<span class="hit-badge" title="${escapeAttr(tStr('hitTitle'))}">${flameSvg()}</span>` : ''; }

// ---------- Блок выбора режима (в окне и в редакторах) ----------
const hitState = {};
function hitFieldHtml(scope) {
    const s = hitState[scope];
    const chip = (mode, key) => `<button type="button" class="chip-btn ${s.mode === mode ? 'active' : ''}" aria-pressed="${s.mode === mode}" onclick="setHitMode('${scope}','${mode}')">${escapeHtml(tStr(key))}</button>`;
    const note = s.mode === 'trend' ? 'hitTrendNote' : s.mode === 'viral' ? 'hitViralNote' : '';
    return `<div class="form-group hit-field"><label class="hit-label">${flameSvg()}<span>${escapeHtml(tStr('hitTitle'))}</span></label><div class="hit-modes">${chip('', 'hitOff')}${chip('trend', 'hitTrend')}${chip('viral', 'hitViral')}</div>${note ? `<div class="form-hint">${escapeHtml(tStr(note))}${s.kind === 'artist' ? ` ${escapeHtml(tStr('hitAllNote'))}` : ''}</div><label class="home-check"><input type="checkbox" ${s.badge ? 'checked' : ''} onchange="hitState['${scope}'].badge=this.checked"><span>${escapeHtml(tStr('hitBadge'))}</span></label>` : ''}</div>`;
}
function initHitField(scope, kind, obj) {
    const hit = obj && obj.hit;
    hitState[scope] = { kind, mode: hit ? hit.mode : '', badge: hit ? Boolean(hit.badge) : true };
    refreshHitField(scope);
}
function refreshHitField(scope) { const host = document.getElementById(`hit-${scope}`); if (host) host.innerHTML = hitFieldHtml(scope); }
function setHitMode(scope, mode) { hitState[scope].mode = mode; refreshHitField(scope); }
// prev — прежняя отметка: при том же режиме накопленный рост сохраняется.
function applyHit(scope, obj, prev = obj && obj.hit) {
    const s = hitState[scope]; if (!obj || !s) return obj;
    if (!s.mode) delete obj.hit;
    else obj.hit = prev && prev.mode === s.mode ? { ...prev, badge: s.badge } : { mode: s.mode, badge: s.badge, steps: 0, last: '' };
    return obj;
}

// ---------- Быстрое окно «Стал хитом» ----------
let hitTarget = null;
function hitObject(target) {
    if (target.kind === 'track') return tracks.find(t => t.id === target.id);
    if (target.kind === 'release') return findReleaseRecord(target.id);
    return artists.find(a => a.name === target.id);
}
function openHitSheet(kind, id) {
    if (kind === 'release') ensureReleaseRecords();
    hitTarget = { kind, id };
    const obj = hitObject(hitTarget); if (!obj) return;
    openSheet(kind === 'artist' ? obj.name : obj.title, `<div id="hit-sheet"></div><button class="btn-cherry sheet-wide" onclick="saveHitSheet()">${escapeHtml(tStr('relSave'))}</button>`);
    initHitField('sheet', kind, obj);
}
async function saveHitSheet() {
    const obj = hitTarget && hitObject(hitTarget); if (!obj) return;
    applyHit('sheet', obj); saveData(); closeModal(); refreshHitViews();
    await syncCatalogToGitHub();
}
function refreshHitViews() {
    renderCharts(); renderVinylShelf(); renderArtistsGrid();
    const active = id => document.getElementById(id).classList.contains('active');
    if (active('view-artist')) renderArtistPage();
    if (active('view-release')) renderReleasePage();
    if (active('view-track') && currentViewedTrackId) openTrackPage(currentViewedTrackId);
}

// ---------- Суточные стримы артиста ----------
function artistTracks(name) { return tracks.filter(t => trackInvolvesArtist(t, name)); }
// Вес трека: популярность (всего и за месяц) × свежесть. Фит получает половину.
function baseWeights(name, list) {
    const total = list.reduce((s, t) => s + (Number(t.streams) || 0), 0), month = list.map(t => periodPlays(t, 'm')), monthTotal = month.reduce((s, n) => s + n, 0);
    const year = new Date().getFullYear();
    return list.map((t, i) => {
        const all = total ? (Number(t.streams) || 0) / total : 1 / list.length, recent = monthTotal ? month[i] / monthTotal : all;
        const age = (t.year || year) < year ? Infinity : Math.max(0, (Date.now() - t.id) / 86400000);
        const popularity = Math.max(0.6 * all + 0.4 * recent, (age < 14 ? 0.6 : 0.1) / list.length);
        return popularity * (1 + Math.exp(-age / 21)) * (String(t.artist).toLowerCase() === name.toLowerCase() ? 1 : 0.5);
    });
}
// Целые числа, сумма которых точно равна total.
function splitTotal(total, weights) {
    const sum = weights.reduce((s, w) => s + w, 0), exact = weights.map(w => total * w / sum), result = exact.map(Math.floor);
    let rest = total - result.reduce((s, n) => s + n, 0);
    exact.map((x, i) => [x - result[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (rest > 0) { result[i]++; rest--; } });
    return result;
}
// Начисляет стримы и возвращает [[трек, сколько]] по убыванию.
function distributeArtistStreams(artist, entered) {
    const list = artistTracks(artist.name); if (!list.length || !(entered > 0)) return [];
    const today = dayKey(), records = releaseRecords(), used = new Set();
    const hitsOf = t => ({ own: [t, ...getTrackReleaseKeys(t).map(k => records.get(k))].filter(x => x && x.hit), artist: String(t.artist).toLowerCase() === artist.name.toLowerCase() && artist.hit ? artist : null });
    const found = list.map(hitsOf);
    // «Тренд» набирает один шаг за каждый день начислений.
    found.forEach(f => [...f.own, f.artist].forEach(x => { if (x) used.add(x); }));
    used.forEach(x => { if (x.hit.mode === 'trend' && x.hit.last !== today) x.hit = { ...x.hit, steps: (x.hit.steps || 0) + 1, last: today }; });
    const factors = found.map(f => Math.max(1, ...f.own.map(x => hitFactor(x.hit))) * hitFactor(f.artist && f.artist.hit));
    // Общий для всех треков множитель (хит артиста или всего каталога) увеличивает и общее число.
    const common = Math.min(...factors), total = Math.round(entered * common);
    const weights = baseWeights(artist.name, list).map((w, i) => w * (factors[i] / common) * (0.85 + Math.random() * 0.3));
    const parts = splitTotal(total, weights);
    list.forEach((t, i) => { if (parts[i]) addPlays(t, 'd', parts[i]); });
    return list.map((t, i) => [t, parts[i]]).sort((a, b) => b[1] - a[1]);
}
function openArtistStreamsModal() {
    const a = ensureArtist(activeArtistName), has = artistTracks(a.name).length;
    openSheet(tStr('dsButton'), has ? `<p class="form-hint">${escapeHtml(a.name)} • ${escapeHtml(tStr('dsHint'))}</p><div class="form-group"><label for="ds-total">${escapeHtml(tStr('dsTotal'))}</label><input class="plays-input ds-input" id="ds-total" inputmode="numeric" placeholder="0" oninput="formatStreamsInput(this)"></div><button class="btn-cherry sheet-wide" onclick="saveArtistStreams()">⚡ ${escapeHtml(tStr('dsSplit'))}</button><div id="ds-result"></div>` : `<p class="form-hint">${escapeHtml(tStr('queueEmpty'))}</p>`);
}
function formatStreamsInput(input) { const digits = input.value.replace(/\D/g, '').slice(0, 13); input.value = digits ? Number(digits).toLocaleString() : ''; }
async function saveArtistStreams() {
    const input = document.getElementById('ds-total'), entered = parseInt(input.value.replace(/\D/g, ''), 10) || 0;
    if (!entered) return input.focus();
    input.value = ''; // повторное нажатие не начислит дважды
    applyGrowth();
    const rows = distributeArtistStreams(ensureArtist(activeArtistName), entered), total = rows.reduce((s, x) => s + x[1], 0);
    saveData(); refreshHitViews();
    document.getElementById('ds-result').innerHTML = `<div class="section-header"><h3 class="editorial-heading">${escapeHtml(tStr('dsDone'))}</h3><span class="section-sub">+${total.toLocaleString()}</span></div>${rows.map(([t, n]) => `<div class="release-row ds-row"><span class="ds-name">${escapeHtml(t.title)}${hitBadge(t)}</span><strong>+${n.toLocaleString()}</strong></div>`).join('')}`;
    await syncCatalogToGitHub();
}
function artistManageHtml(a) {
    return `<div class="artist-manage"><button class="btn-cherry" onclick="openArtistStreamsModal()">⚡ ${escapeHtml(tStr('dsButton'))}</button><button class="btn-pill-outline ${a.hit ? 'is-hit' : ''}" onclick="openHitSheet('artist', ${escapeAttr(jsStringLiteral(a.name))})">${flameSvg()}<span>${escapeHtml(tStr('hitTitle'))}</span></button></div>`;
}
