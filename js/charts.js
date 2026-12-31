// Рейтинговые плейлисты и динамика мест.
// Настройка списка: uiPrefs.chartLists[key] = { on, by: 'day' | 'total' }.
// Снимок чарта: chartBoards[key] = { d: день, r: id по местам, p: прошлые места, s: кто бывал раньше, k: { id: пик } }.
// Списки id хранятся строками, чтобы каталог не разрастался.
const KEY_CHARTS = 'mmusic_charts_v1';
const CHART_PERIODS = ['all', 'd', 'w', 'm', 'y'];
let chartBoards = safeJsonParse(localStorage.getItem(KEY_CHARTS), null) || {};
let chartsReady = false; // снимки делаются только после загрузки каталога и начисления стримов

function chartCfg(key) {
    const c = (uiPrefs.chartLists || {})[key];
    return { on: c ? Boolean(c.on) : key === 'top50', by: (c && c.by) || 'day' };
}
function setChartCfg(key, patch) { uiPrefs.chartLists = { ...uiPrefs.chartLists, [key]: { ...chartCfg(key), ...patch } }; }

function rankFor(list, period, day = chartDay()) {
    return released(list).map(t => [t, periodPlays(t, period, day)]).filter(x => period === 'all' || x[1] > 0)
        .sort((a, b) => b[1] - a[1] || b[0].streams - a[0].streams || a[0].id - b[0].id).map(x => x[0]);
}
// Сортировка рейтингового плейлиста: по стримам за сутки или за всё время. Треки без суточных стримов не выпадают.
function chartSort(list, by, day = chartDay()) {
    const value = t => by === 'day' ? periodPlays(t, 'd', day) : Number(t.streams) || 0;
    return released(list).sort((a, b) => value(b) - value(a) || b.streams - a.streams || a.id - b.id);
}

// ---------- Плейлисты ----------
function customChartKey(id) { return id === 'top50' ? 'top50' : `pl:${id}`; }
function artistListKey(artistName, p) { return `art:${artistName.toLowerCase()}|${p.kind || p.title}`; }
function top50Tracks() { return chartSort(tracks, chartCfg('top50').by).slice(0, HOME_LIMITS.top); }
// Порядок треков плейлиста: чарт сортируется, обычный плейлист остаётся как есть.
function orderedList(key, list) { const c = chartCfg(key); return c.on ? chartSort(list, c.by) : list; }
function chartListFor(key) {
    if (key === 'top50') return top50Tracks();
    if (key.startsWith('pl:')) { const pl = customPlaylists.find(p => `pl:${p.id}` === key); return pl ? orderedList(key, getPlaylistTracks(pl)) : []; }
    const name = key.slice(4, key.indexOf('|')), a = artists.find(x => x.name.toLowerCase() === name);
    const p = a && getArtistPlaylists(a).find(x => artistListKey(a.name, x) === key);
    return p ? orderedList(key, getPlaylistTracks(p)) : [];
}

// ---------- Снимки ----------
const splitIds = s => s ? String(s).split(',') : [];
function touchBoard(key, list) {
    if (!list.length) return false;
    const today = dayKey(), ids = list.map(t => String(t.id)), joined = ids.join(',');
    let b = chartBoards[key];
    if (b && (b.d > today || (b.d === today && b.r === joined))) return false;
    if (!b) b = chartBoards[key] = { d: today, r: joined, p: null, s: '', k: {} };
    else {
        const last = new Set(splitIds(b.r));
        b.s = [...new Set([...splitIds(b.s), ...splitIds(b.p)])].filter(id => !last.has(id)).join(',');
        b.p = b.r; b.r = joined; b.d = today;
    }
    ids.forEach((id, i) => { if (!b.k[id] || i + 1 < b.k[id]) b.k[id] = i + 1; });
    return true;
}
function persistCharts() { try { localStorage.setItem(KEY_CHARTS, JSON.stringify(chartBoards)); } catch {} }
// Пересчитывает все чарты; true — если что-то изменилось.
function updateCharts() {
    if (!chartsReady) return false;
    refreshSmartPlaylists();
    const day = chartDay(); let changed = false;
    const touch = (key, list) => { if (touchBoard(key, list)) changed = true; };
    CHART_PERIODS.forEach(period => {
        const all = rankFor(tracks, period, day);
        touch(`charts:all:${period}`, all);
        touch(`charts:ost:${period}`, all.filter(t => t.releaseType === 'OST / Саундтрек'));
        artists.forEach(a => touch(`artist:${a.name.toLowerCase()}:${period}`, all.filter(t => trackInvolvesArtist(t, a.name))));
    });
    const keys = new Set(['top50', ...customPlaylists.map(p => `pl:${p.id}`), ...Object.keys(uiPrefs.chartLists || {})]);
    keys.forEach(key => { if (chartCfg(key).on) touch(key, chartListFor(key)); });
    if (changed) persistCharts();
    return changed;
}
// Снимки из каталога: берём более свежие; за тот же день — если каталог изменился на сервере.
function mergeCharts(raw, takeSameDay) {
    const remote = typeof raw === 'string' ? safeJsonParse(raw, null) : raw; if (!remote) return;
    Object.entries(remote).forEach(([key, b]) => {
        const own = chartBoards[key];
        if (!own || b.d > own.d || (takeSameDay && b.d === own.d)) chartBoards[key] = b;
    });
    persistCharts();
}
function renameChartArtist(oldName, newName) {
    const from = oldName.toLowerCase(), to = newName.toLowerCase(); if (from === to) return;
    [chartBoards, uiPrefs.chartLists || {}].forEach(store => Object.keys(store).forEach(key => {
        const next = key.startsWith(`artist:${from}:`) ? `artist:${to}:${key.slice(from.length + 8)}` : key.startsWith(`art:${from}|`) ? `art:${to}|${key.slice(from.length + 5)}` : '';
        if (next) { store[next] = store[key]; delete store[key]; }
    }));
}

// ---------- Отображение ----------
function moveHtml(key, id) {
    const b = chartBoards[key]; if (!b) return '';
    const sid = String(id), now = splitIds(b.r).indexOf(sid); if (now < 0) return '';
    const was = b.p ? splitIds(b.p).indexOf(sid) : now;
    if (was < 0) return splitIds(b.s).includes(sid) ? '<span class="mv mv-re">RE</span>' : '<span class="mv mv-new">NEW</span>';
    const delta = was - now;
    return delta > 0 ? `<span class="mv mv-up">▲ +${delta}</span>` : delta < 0 ? `<span class="mv mv-down">▼ -${-delta}</span>` : '<span class="mv mv-same">—</span>';
}
function peakHtml(key, id, known) {
    const b = chartBoards[key], peak = Math.min(...[b && b.k[String(id)], known].filter(Boolean));
    return Number.isFinite(peak) ? `<span class="peak-pill">${escapeHtml(tStr('peakTag'))} #${peak}</span>` : '';
}
// Номер и динамика для строки списка.
function rankCellHtml(cls, pos, key, id) { return `<div class="${cls} has-move"><span>${key ? '#' : ''}${pos}</span>${key ? moveHtml(key, id) : ''}</div>`; }

// ---------- Переключатель ----------
function chartSwitchHtml(key) {
    const c = chartCfg(key), k = escapeAttr(jsStringLiteral(key));
    const chip = (by, label) => `<button type="button" class="chip-btn ${c.by === by ? 'active' : ''}" aria-pressed="${c.by === by}" onclick="changeChartList(${k},{by:'${by}'})">${escapeHtml(tStr(label))}</button>`;
    return `<div class="chart-switch"><label class="home-check"><input type="checkbox" ${c.on ? 'checked' : ''} onchange="changeChartList(${k},{on:this.checked})"><span>${escapeHtml(tStr('chartMode'))}</span></label>${c.on ? `<div class="chips-row">${chip('day', 'periodDay')}${chip('total', 'periodAll')}</div>` : ''}</div>`;
}
async function changeChartList(key, patch) {
    setChartCfg(key, patch); saveData(); renderEditorial();
    const active = id => document.getElementById(id).classList.contains('active');
    if (active('view-collection')) renderCollection();
    if (active('view-playlist')) openPlaylistPage(activePlaylistIdx);
    if (active('view-library')) renderLibrary();
    await syncCatalogToGitHub();
}
// То же в окнах редактирования плейлиста (применяется по кнопке «Сохранить»).
function chartFieldHtml(key, prefix) {
    const c = key ? chartCfg(key) : { on: false, by: 'day' };
    return `<label class="home-check"><input type="checkbox" id="${prefix}-chart" ${c.on ? 'checked' : ''}><span>${escapeHtml(tStr('chartMode'))}</span></label><div class="form-group"><select id="${prefix}-chart-by"><option value="day" ${c.by === 'day' ? 'selected' : ''}>${escapeHtml(tStr('periodDay'))}</option><option value="total" ${c.by === 'total' ? 'selected' : ''}>${escapeHtml(tStr('periodAll'))}</option></select></div>`;
}
function applyChartField(key, prefix) {
    const box = document.getElementById(`${prefix}-chart`); if (!box) return;
    setChartCfg(key, { on: box.checked, by: document.getElementById(`${prefix}-chart-by`).value });
}
