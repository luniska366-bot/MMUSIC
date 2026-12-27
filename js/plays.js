// Прослушивания по периодам. Запись: { d: дата, p: 'd' | 'w' | 'm', n: число, auto?: 1 }.
const PERIOD_DAYS = { w: 7, m: 30 };
let chartPeriod = 'all', playsModalPeriod = 'd';

function dayKey(daysAgo = 0) {
    const d = new Date(); d.setDate(d.getDate() - daysAgo);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function addPlays(t, period, n, auto = false) {
    const oldest = dayKey(PERIOD_DAYS.m), today = dayKey();
    const list = (Array.isArray(t.plays) ? t.plays : []).filter(e => e.d > oldest);
    const same = list.find(e => e.d === today && e.p === period && Boolean(e.auto) === auto);
    if (same) same.n += n; else list.push(auto ? { d: today, p: period, n, auto: 1 } : { d: today, p: period, n });
    t.plays = list; t.streams = (Number(t.streams) || 0) + n;
}
// «День» — последний день за неделю, для которого вносили дневные цифры, иначе сегодня.
function chartDay() {
    const from = dayKey(PERIOD_DAYS.w), today = dayKey();
    let last = '';
    tracks.forEach(t => (t.plays || []).forEach(e => { if (e.p === 'd' && !e.auto && e.d > from && e.d <= today && e.d > last) last = e.d; }));
    return last || today;
}
function periodPlays(t, period = chartPeriod, day = chartDay()) {
    if (period === 'all') return Number(t.streams) || 0;
    const from = period === 'd' ? '' : dayKey(PERIOD_DAYS[period]);
    const fits = e => period === 'd' ? e.p === 'd' && e.d === day : e.d > from && (e.p === 'd' || e.p === 'w' || period === 'm');
    return (t.plays || []).reduce((s, e) => s + (fits(e) ? e.n : 0), 0);
}
function rankByPeriod(list) {
    const day = chartDay();
    return list.map(t => [t, periodPlays(t, chartPeriod, day)]).filter(x => chartPeriod === 'all' || x[1] > 0).sort((a, b) => b[1] - a[1]).map(x => x[0]);
}
function periodChipsHtml() {
    const items = [['all', 'periodAll'], ['d', 'periodDay'], ['w', 'periodWeek'], ['m', 'periodMonth']];
    const day = chartPeriod === 'd' ? `<span class="section-sub">${escapeHtml(chartDay().split('-').reverse().join('.'))}</span>` : '';
    return items.map(([k, key]) => `<button class="chip-btn ${chartPeriod === k ? 'active' : ''}" onclick="setChartPeriod('${k}')">${escapeHtml(tStr(key))}</button>`).join('') + day;
}
function periodEmptyHtml() { return `<div class="artist-card"><p style="color:var(--text-muted)">${escapeHtml(tStr('periodEmpty'))}</p></div>`; }
function refreshChartViews() {
    renderCharts();
    if (document.getElementById('view-charts').classList.contains('active')) renderChartsTab();
    if (document.getElementById('view-artist').classList.contains('active') && activeArtistName) renderArtistPage();
}
function setChartPeriod(p) { chartPeriod = p; refreshChartViews(); }

// Окно «Добавить прослушивания»: для всех треков сразу или для одного.
function openPlaysModal(trackId = null) {
    const list = trackId ? tracks.filter(t => t.id === trackId) : [...tracks].sort((a, b) => b.streams - a.streams);
    const periods = [['d', 'periodDay'], ['w', 'periodWeek'], ['m', 'periodMonth']];
    const history = trackId && list[0] ? (list[0].plays || []).map((e, i) => [e, i]).filter(([e]) => !e.auto).reverse() : [];
    const names = { d: 'periodDay', w: 'periodWeek', m: 'periodMonth' };
    document.getElementById('modal-sheet').innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><strong style="font-family:var(--serif);font-size:18px">${escapeHtml(tStr('addPlays'))}</strong><button class="icon-btn" onclick="closeModal()">✕</button></div>`
        + `<div class="chips-row" id="plays-periods">${periods.map(([k, key]) => `<button class="chip-btn ${playsModalPeriod === k ? 'active' : ''}" data-p="${k}" onclick="setPlaysModalPeriod('${k}')">${escapeHtml(tStr(key))}</button>`).join('')}</div>`
        + list.map(t => `<label class="release-row" style="gap:8px"><div style="flex:1;min-width:0"><div class="track-title">${escapeHtml(t.title)}</div><div class="track-sub">${escapeHtml(t.artist)}</div></div><input class="plays-input" data-id="${t.id}" inputmode="numeric" placeholder="+0"></label>`).join('')
        + `<button class="btn-cherry plays-save" onclick="savePlays()">${escapeHtml(tStr('relSave'))}</button>`
        + history.map(([e, i]) => `<div class="release-row"><div style="flex:1">+${e.n.toLocaleString()} <span class="track-sub">${escapeHtml(tStr(names[e.p]))} • ${escapeHtml(e.d.split('-').reverse().join('.'))}</span></div><button class="icon-btn" onclick="removePlays(${trackId}, ${i})">✕</button></div>`).join('');
    document.getElementById('modal-backdrop').classList.add('open');
}
function setPlaysModalPeriod(p) { playsModalPeriod = p; document.querySelectorAll('#plays-periods .chip-btn').forEach(b => b.classList.toggle('active', b.dataset.p === p)); }
async function afterPlaysChange() {
    saveData(); refreshChartViews(); renderVinylShelf(); renderArtistsGrid();
    if (document.getElementById('view-track').classList.contains('active') && currentViewedTrackId) openTrackPage(currentViewedTrackId);
    await syncCatalogToGitHub();
}
async function savePlays() {
    let changed = false;
    document.querySelectorAll('#modal-sheet .plays-input').forEach(inp => {
        const n = parseInt(inp.value.replace(/\D/g, ''), 10), t = tracks.find(x => x.id === Number(inp.dataset.id));
        if (t && n > 0) { addPlays(t, playsModalPeriod, n); changed = true; }
    });
    closeModal(); if (changed) await afterPlaysChange();
}
async function removePlays(trackId, index) {
    const t = tracks.find(x => x.id === trackId), e = t && (t.plays || [])[index]; if (!e) return;
    t.plays.splice(index, 1); t.streams = Math.max(0, (Number(t.streams) || 0) - e.n);
    openPlaysModal(trackId); await afterPlaysChange();
}
