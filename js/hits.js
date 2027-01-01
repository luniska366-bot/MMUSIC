// «Стал хитом» и распределение суточных стримов артиста по его трекам.
// Хит у трека, релиза или артиста: hit = { mode: 'trend' | 'viral', badge, x }.
// Тренд: суточный темп растёт на 10–25% каждый день (не больше чем в HIT_TREND_MAX раз).
// Вирусный хит: темп умножается на x (2–4), пока отметку не снимут.
const HIT_TREND_MAX = 10, PACE_SPREAD = 0.1;
function flameSvg() { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#ff5a1f" d="M12.6 2c.5 3.3-1 4.9-2.700 6.700C8 10.700 5.500 12.600 5.500 15.800A6.400 6.400 0 0 0 12 22a6.400 6.400 0 0 0 6.500-6.400c0-2.700-1.300-4.800-2.700-6.300-.2 1.500-.9 2.500-2 3 .7-3.900-.2-7.600-1.200-10.300z"/><path fill="#ffd23f" d="M12.100 12.500c-1.700 1.900-3 3-3 5a3 3 0 0 0 6 0c0-1.800-1.300-3.200-3-5z"/></svg>'; }
// Рядом с огоньком хита — статуэтка за победу в премии.
function hitBadge(obj) { return (obj && obj.hit && obj.hit.badge ? `<span class="hit-badge" title="${escapeAttr(tStr('hitTitle'))}">${flameSvg()}</span>` : '') + cupBadge(obj); }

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
    else obj.hit = prev && prev.mode === s.mode ? { ...prev, badge: s.badge } : { mode: s.mode, badge: s.badge, ...(s.mode === 'viral' ? { x: Math.round((2.5 + Math.random()) * 10) / 10 } : {}) };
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
function artistTracks(name) { return released(tracks).filter(t => trackInvolvesArtist(t, name)); }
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

// ---------- Суточный темп ----------
// Хранится в самом треке, чтобы не расходиться с его стримами при обновлении каталога:
// track.pace = { 'имя артиста': { r: в сутки без вирусного множителя, up: во сколько вырос в тренде, last: дата } }.
const paceKey = name => String(name || '').toLowerCase();
// Одинаковое «случайное» число 0..1 на всех устройствах.
function dayRandom(seed) { let h = 2166136261; for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
// Отметки, действующие на трек: свои, его релизов и артиста.
function trackBoost(t, artistName, records = releaseRecords()) {
    const artist = artists.find(a => paceKey(a.name) === paceKey(artistName));
    const hits = [t, ...getTrackReleaseKeys(t).map(k => records.get(k)), artist].map(x => x && x.hit).filter(Boolean);
    return { trend: hits.some(h => h.mode === 'trend'), viral: Math.max(1, ...hits.map(h => h.mode === 'viral' ? h.x || 3 : 1)) };
}
// Один день тренда: возвращает новые темп и накопленный рост.
function trendDay(rate, up = 1, seed) {
    const k = Math.min(HIT_TREND_MAX / up, 1.1 + 0.15 * dayRandom(seed));
    return [rate * Math.max(1, k), up * Math.max(1, k)];
}
const paceTracks = name => tracks.filter(t => t.pace && t.pace[paceKey(name)]);
// Сколько стримов в сутки артист собирает автоматически (с учётом хитов и ежедневных повторов треков).
function artistPace(name) {
    const records = releaseRecords(), key = paceKey(name);
    return Math.round(artistTracks(name).reduce((s, t) => {
        const own = t.pace && t.pace[key], repeat = t.growth && paceKey(t.artist) === key ? t.growth.rate : 0;
        return own || repeat ? s + ((own ? own.r : 0) + repeat) * trackBoost(t, name, records).viral : s;
    }, 0));
}
function shortNumber(n) { return n >= 1e9 ? `${+(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `${+(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${+(n / 1e3).toFixed(1)}K` : String(n); }
function paceText(name) { return `${tStr('dsAuto')}: ~${shortNumber(artistPace(name))} ${tStr('perDay')}`; }
// Новые треки артиста получают равную долю темпа, общий темп при этом не меняется.
function sharePace(name) {
    const key = paceKey(name), have = paceTracks(name); if (!have.length) return false;
    const fresh = artistTracks(name).filter(t => paceKey(t.artist) === key && !(t.pace && t.pace[key])); if (!fresh.length) return false;
    const total = have.reduce((s, t) => s + t.pace[key].r, 0), keep = have.length / (have.length + fresh.length);
    have.forEach(t => { t.pace[key].r *= keep; });
    fresh.forEach(t => { t.pace = { ...t.pace, [key]: { r: total * (1 - keep) / fresh.length, up: 1, last: dayKey(1) } }; });
    return true;
}
// Автоначисление за все пропущенные дни.
function applyPace() {
    const today = dayKey(), records = releaseRecords(); let changed = false;
    artists.forEach(a => { if (sharePace(a.name)) changed = true; });
    released(tracks).forEach(t => Object.entries(t.pace || {}).forEach(([key, p]) => {
        if (p.last >= today) return;
        const boost = trackBoost(t, key, records);
        for (let i = 0; i < 400 && p.last < today; i++) {
            p.last = nextDayKey(p.last); changed = true;
            const seed = `${t.id}|${key}|${p.last}`;
            if (boost.trend) [p.r, p.up] = trendDay(p.r, p.up, `t|${seed}`); else p.up = 1;
            const n = Math.round(p.r * boost.viral * (1 - PACE_SPREAD + 2 * PACE_SPREAD * dayRandom(seed)));
            if (n > 0) addPlays(t, 'd', n, { g: 1, a: key }, p.last);
        }
    }));
    return changed;
}
// Ручные прослушивания поднимают темп трека. Возвращает, на сколько и кому.
function raisePace(t, n, period) {
    const names = [t.artist, ...getTrackFeats(t)].map(paceKey), key = names.find(k => paceTracks(k).length); if (!key) return null;
    const k = n / ({ d: 1, w: 7, m: 30, y: 365 }[period] || 1) / trackBoost(t, key).viral;
    const p = (t.pace && t.pace[key]) || { r: 0, up: 1, last: dayKey() };
    p.r += k; t.pace = { ...t.pace, [key]: p };
    return { key, k };
}
// Убирает сегодняшнее начисление темпа этого артиста (перед тем как задать новое число).
function dropTodayPace(key) {
    const today = dayKey();
    tracks.forEach(t => {
        const mine = e => e.a === key && e.d === today, n = (t.plays || []).reduce((s, e) => s + (mine(e) ? e.n : 0), 0);
        if (n) { t.plays = t.plays.filter(e => !mine(e)); t.streams = Math.max(0, (Number(t.streams) || 0) - n); }
    });
}
// Задаёт новый суточный темп, начисляет его за сегодня и возвращает [[трек, сколько]] по убыванию.
function setArtistPace(artist, entered) {
    const list = artistTracks(artist.name), key = paceKey(artist.name), today = dayKey(), records = releaseRecords();
    if (!list.length) return [];
    dropTodayPace(key);
    const boosts = list.map(t => trackBoost(t, key, records));
    // Ежедневные повторы отдельных треков уже входят в темп, второй раз их не начисляем.
    const repeats = list.reduce((s, t, i) => s + (t.growth && paceKey(t.artist) === key ? Math.round(t.growth.rate * boosts[i].viral) : 0), 0);
    const weights = baseWeights(artist.name, list).map((w, i) => w * boosts[i].viral * (boosts[i].trend ? 1.2 : 1) * (0.85 + Math.random() * 0.3));
    const parts = splitTotal(Math.max(0, entered - repeats), weights);
    list.forEach((t, i) => {
        const up = (t.pace && t.pace[key] && t.pace[key].up) || 1;
        if (entered) t.pace = { ...t.pace, [key]: { r: parts[i] / boosts[i].viral, up, last: today } };
        else if (t.pace) { delete t.pace[key]; if (!Object.keys(t.pace).length) delete t.pace; }
        if (parts[i]) addPlays(t, 'd', parts[i], { a: key });
    });
    return list.map((t, i) => [t, parts[i]]).sort((a, b) => b[1] - a[1]);
}
function openArtistStreamsModal() {
    const a = ensureArtist(activeArtistName), has = artistTracks(a.name).length;
    openSheet(tStr('dsButton'), has ? `<p class="form-hint">${escapeHtml(a.name)} • ${escapeHtml(tStr('dsHint'))}</p><div class="form-group"><label for="ds-total">${escapeHtml(tStr('dsTotal'))}</label><input class="plays-input ds-input" id="ds-total" inputmode="numeric" placeholder="0" oninput="formatStreamsInput(this)"></div><p class="form-hint" id="ds-pace">${escapeHtml(paceText(a.name))}</p><button class="btn-cherry sheet-wide" onclick="saveArtistStreams()">⚡ ${escapeHtml(tStr('dsSplit'))}</button><div id="ds-result"></div>` : `<p class="form-hint">${escapeHtml(tStr('queueEmpty'))}</p>`);
}
function formatStreamsInput(input) { const digits = input.value.replace(/\D/g, '').slice(0, 13); input.value = digits ? Number(digits).toLocaleString() : ''; }
async function saveArtistStreams() {
    const input = document.getElementById('ds-total'), entered = parseInt(input.value.replace(/\D/g, ''), 10) || 0;
    if (!input.value) return input.focus(); // 0 отключает автоначисление
    input.value = '';
    applyGrowth();
    const artist = ensureArtist(activeArtistName), rows = setArtistPace(artist, entered), total = rows.reduce((s, x) => s + x[1], 0);
    saveData(); refreshHitViews();
    document.getElementById('ds-pace').textContent = paceText(artist.name);
    document.getElementById('ds-result').innerHTML = `<div class="section-header"><h3 class="editorial-heading">${escapeHtml(tStr('dsDone'))}</h3><span class="section-sub">+${total.toLocaleString()}</span></div>${rows.map(([t, n]) => `<div class="release-row ds-row"><span class="ds-name">${escapeHtml(t.title)}${hitBadge(t)}</span><strong>+${n.toLocaleString()}</strong></div>`).join('')}`;
    await syncCatalogToGitHub();
}
function artistManageHtml(a) {
    return `<div class="artist-manage"><button class="btn-cherry" onclick="openArtistStreamsModal()">⚡ ${escapeHtml(tStr('dsButton'))}</button><button class="btn-pill-outline ${a.hit ? 'is-hit' : ''}" onclick="openHitSheet('artist', ${escapeAttr(jsStringLiteral(a.name))})">${flameSvg()}<span>${escapeHtml(tStr('hitTitle'))}</span></button>${artistPace(a.name) ? `<div class="form-hint" style="flex-basis:100%;margin:0">${escapeHtml(paceText(a.name))}</div>` : ''}</div>`;
}
