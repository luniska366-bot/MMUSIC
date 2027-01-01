// Прослушивания по периодам. Запись: { d: дата, p: 'd' | 'w' | 'm' | 'y', n: число,
// auto: настоящий запуск трека, g: автоматическая дневная прибавка, r: вошла в дневную норму,
// a: из суточного темпа этого артиста, k и ka: на сколько и чей темп подняла ручная запись }.
// Авто-прибавка: track.growth = { rate: сколько в день, step: убывание, unit: 'pct' | 'abs', last: дата }.
const PERIOD_DAYS = { w: 7, m: 30, y: 365 };
let chartPeriod = 'all', playsModalPeriod = 'd';

function toDayKey(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function dayKey(daysAgo = 0) { const d = new Date(); d.setDate(d.getDate() - daysAgo); return toDayKey(d); }
function nextDayKey(key) { const [y, m, d] = key.split('-').map(Number); return toDayKey(new Date(y, m - 1, d + 1)); }
function showDay(key) { return key.split('-').reverse().join('.'); }

// Записи старше месяца складываются по месяцам (нужны только для «Года»), старше года удаляются.
function compactPlays(list) {
    const recent = dayKey(PERIOD_DAYS.m + 1), oldest = dayKey(PERIOD_DAYS.y), months = new Map(), result = [];
    list.forEach(e => {
        if (e.d > recent) { result.push(e); return; }
        if (e.d <= oldest) return;
        const key = e.d.slice(0, 7), sum = months.get(key);
        if (sum) { sum.n += e.n; if (e.d > sum.d) sum.d = e.d; } else months.set(key, { d: e.d, p: 'y', n: e.n });
    });
    return [...months.values(), ...result];
}
function addPlays(t, period, n, flags = {}, date = dayKey()) {
    const list = Array.isArray(t.plays) ? t.plays : [];
    const same = list.find(e => e.d === date && e.p === period && Boolean(e.auto) === Boolean(flags.auto) && Boolean(e.g) === Boolean(flags.g) && Boolean(e.r) === Boolean(flags.r) && e.a === flags.a);
    const entry = same || { d: date, p: period, n: 0, ...flags };
    entry.n += n; if (!same) list.push(entry);
    t.plays = compactPlays(list); t.streams = (Number(t.streams) || 0) + n;
    return entry;
}

// Начисляет дневные прибавки за все пропущенные дни. Считается одинаково на всех устройствах.
function applyGrowth() {
    const today = dayKey(), records = releaseRecords(); let changed = applyPace();
    if (applyStageBoost()) changed = true;
    released(tracks).forEach(t => {
        const g = t.growth; if (!g) return;
        const boost = trackBoost(t, t.artist, records);
        for (let i = 0; i < 400 && g.last < today; i++) {
            g.last = nextDayKey(g.last); changed = true;
            // В тренде повтор растёт вместо убывания.
            if (boost.trend) [g.rate, g.up] = trendDay(g.rate, g.up, `g|${t.id}|${g.last}`);
            else { delete g.up; g.rate = g.unit === 'pct' ? g.rate * (1 - g.step / 100) : g.rate - g.step; }
            g.rate = Math.max(0, Math.round(g.rate));
            if (!g.rate) { delete t.growth; break; }
            addPlays(t, 'd', Math.round(g.rate * boost.viral), { g: 1 }, g.last);
        }
    });
    return changed;
}
function runGrowth() {
    releaseDue();
    if (applyGrowth()) { saveData(); refreshChartViews(); renderVinylShelf(); renderArtistsGrid(); }
    else if (updateCharts()) refreshChartViews(); // новые сутки без новых стримов
}

// «День» — последний день за неделю, для которого есть дневные цифры, иначе сегодня.
function chartDay() {
    const from = dayKey(PERIOD_DAYS.w), today = dayKey();
    let last = '';
    tracks.forEach(t => (t.plays || []).forEach(e => { if (e.p === 'd' && !e.auto && e.d > from && e.d <= today && e.d > last) last = e.d; }));
    return last || today;
}
function periodPlays(t, period = chartPeriod, day = chartDay()) {
    if (period === 'all') return Number(t.streams) || 0;
    const from = period === 'd' ? '' : dayKey(PERIOD_DAYS[period]);
    const fits = e => period === 'd' ? e.p === 'd' && e.d === day : e.d > from && (period === 'y' || e.p === 'd' || e.p === 'w' || (period === 'm' && e.p === 'm'));
    return (t.plays || []).reduce((s, e) => s + (fits(e) ? e.n : 0), 0);
}
function rankByPeriod(list) {
    const day = chartDay();
    return rankFor(list, chartPeriod, day);
}
function periodChipsHtml() {
    const items = [['all', 'periodAll'], ['d', 'periodDay'], ['w', 'periodWeek'], ['m', 'periodMonth'], ['y', 'periodYear']];
    const day = chartPeriod === 'd' ? `<span class="section-sub">${escapeHtml(showDay(chartDay()))}</span>` : '';
    return items.map(([k, key]) => `<button class="chip-btn ${chartPeriod === k ? 'active' : ''}" onclick="setChartPeriod('${k}')">${escapeHtml(tStr(key))}</button>`).join('') + day;
}
function periodEmptyHtml() { return `<div class="artist-card"><p style="color:var(--text-muted)">${escapeHtml(tStr('periodEmpty'))}</p></div>`; }
function refreshChartViews() {
    renderCharts();
    if (document.getElementById('view-artist').classList.contains('active') && activeArtistName) renderArtistPage();
}
function setChartPeriod(p) { chartPeriod = p; refreshChartViews(); }

// Окно «Добавить прослушивания»: для всех треков артиста или для одного трека.
function openPlaysModal(trackId = null) {
    const list = trackId ? tracks.filter(t => t.id === trackId) : tracks.filter(t => trackInvolvesArtist(t, activeArtistName)).sort((a, b) => b.streams - a.streams);
    const periods = { d: 'periodDay', w: 'periodWeek', m: 'periodMonth', y: 'periodYear' };
    const history = trackId && list[0] ? (list[0].plays || []).map((e, i) => [e, i]).filter(([e]) => !e.auto && !e.g && e.p !== 'y').reverse() : [];
    const growing = list.find(t => t.growth), g = growing && growing.growth;
    const growthLine = t => t.growth ? `<div class="form-hint">↻ ${t.growth.rate.toLocaleString()} ${escapeHtml(tStr('perDay'))} · −${t.growth.step.toLocaleString()}${t.growth.unit === 'pct' ? '%' : ''} <button type="button" class="chip-btn" onclick="event.preventDefault();stopGrowth(${t.id}, ${trackId})">${escapeHtml(tStr('stopGrowth'))}</button></div>` : '';
    document.getElementById('modal-sheet').innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><strong style="font-family:var(--serif);font-size:18px">${escapeHtml(tStr('addPlays'))}</strong><button class="icon-btn" onclick="closeModal()">✕</button></div>`
        + `<div class="chips-row period-row" id="plays-periods">${Object.entries(periods).map(([k, key]) => `<button class="chip-btn ${playsModalPeriod === k ? 'active' : ''}" data-p="${k}" onclick="setPlaysModalPeriod('${k}')">${escapeHtml(tStr(key))}</button>`).join('')}</div>`
        + `<div id="plays-daily" class="plays-daily" style="display:${playsModalPeriod === 'd' ? 'flex' : 'none'}"><label><input type="checkbox" id="plays-repeat" ${g ? 'checked' : ''}> ${escapeHtml(tStr('repeatDaily'))}</label><div class="plays-decline"><span>${escapeHtml(tStr('declinePerDay'))}</span><input class="plays-input" id="plays-step" inputmode="decimal" placeholder="0"><select id="plays-unit"><option value="pct" ${!g || g.unit === 'pct' ? 'selected' : ''}>%</option><option value="abs" ${g && g.unit === 'abs' ? 'selected' : ''}>${escapeHtml(tStr('unitPlays'))}</option></select></div></div>`
        + (list.length > 1 ? `<label class="release-row" style="gap:8px"><strong style="flex:1">${escapeHtml(tStr('eachTrack'))}</strong><input class="plays-input" id="plays-all" inputmode="numeric" placeholder="+0"></label>` : '')
        + list.map(t => `<label class="release-row" style="gap:8px"><div style="flex:1;min-width:0"><div class="track-title">${escapeHtml(t.title)}</div>${growthLine(t)}</div><input class="plays-input plays-track" data-id="${t.id}" inputmode="numeric" placeholder="+0"></label>`).join('')
        + (list.length ? `<button class="btn-cherry plays-save" onclick="savePlays()">${escapeHtml(tStr('relSave'))}</button>` : `<p style="color:var(--text-muted)">${escapeHtml(tStr('queueEmpty'))}</p>`)
        + history.map(([e, i]) => `<div class="release-row"><div style="flex:1">+${e.n.toLocaleString()} <span class="track-sub">${escapeHtml(tStr(periods[e.p]))} • ${escapeHtml(showDay(e.d))}</span></div><button class="icon-btn" onclick="removePlays(${trackId}, ${i})">✕</button></div>`).join('');
    document.getElementById('modal-backdrop').classList.add('open');
}
function setPlaysModalPeriod(p) {
    playsModalPeriod = p;
    document.querySelectorAll('#plays-periods .chip-btn').forEach(b => b.classList.toggle('active', b.dataset.p === p));
    document.getElementById('plays-daily').style.display = p === 'd' ? 'flex' : 'none';
}
async function afterPlaysChange() {
    saveData(); refreshChartViews(); renderVinylShelf(); renderArtistsGrid();
    if (document.getElementById('view-track').classList.contains('active') && currentViewedTrackId) openTrackPage(currentViewedTrackId);
    await syncCatalogToGitHub();
}
async function savePlays() {
    const digits = el => el ? parseInt(el.value.replace(/\D/g, ''), 10) || 0 : 0;
    const each = digits(document.getElementById('plays-all'));
    const repeat = playsModalPeriod === 'd' && document.getElementById('plays-repeat').checked;
    const stepText = document.getElementById('plays-step').value.trim().replace(',', '.'), unit = document.getElementById('plays-unit').value;
    let step = Math.max(0, parseFloat(stepText) || 0); if (unit === 'pct') step = Math.min(100, step);
    applyGrowth();
    let changed = false;
    document.querySelectorAll('#modal-sheet .plays-track').forEach(inp => {
        const n = each + digits(inp), t = tracks.find(x => x.id === Number(inp.dataset.id));
        if (!t) return;
        // Новое убывание можно задать и без новых прослушиваний.
        if (repeat && t.growth && stepText) { t.growth.step = step; t.growth.unit = unit; changed = true; }
        if (!n) return;
        const entry = addPlays(t, playsModalPeriod, n, repeat ? { r: 1 } : {}); changed = true;
        if (!repeat) {
            const raised = raisePace(t, n, playsModalPeriod);
            if (raised) { entry.k = (entry.k || 0) + raised.k; entry.ka = raised.key; }
            return;
        }
        if (t.growth) t.growth.rate += n; else t.growth = { rate: n, step, unit, last: dayKey() };
    });
    closeModal(); if (changed) await afterPlaysChange();
}
async function stopGrowth(id, modalTrackId) {
    const t = tracks.find(x => x.id === id); if (!t) return;
    delete t.growth; openPlaysModal(modalTrackId); await afterPlaysChange();
}
async function removePlays(trackId, index) {
    const t = tracks.find(x => x.id === trackId), e = t && (t.plays || [])[index]; if (!e) return;
    t.plays.splice(index, 1); t.streams = Math.max(0, (Number(t.streams) || 0) - e.n);
    if (e.r && t.growth) { t.growth.rate -= e.n; if (t.growth.rate <= 0) delete t.growth; }
    const p = e.k && t.pace && t.pace[e.ka]; if (p) p.r = Math.max(0, p.r - e.k);
    openPlaysModal(trackId); await afterPlaysChange();
}

// Новый артист без релизов.
function openNewArtistModal() {
    document.getElementById('modal-sheet').innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><strong style="font-family:var(--serif);font-size:18px">${escapeHtml(tStr('newArtist'))}</strong><button class="icon-btn" onclick="closeModal()">✕</button></div><div class="form-card" style="padding:0;border:none;background:transparent"><div class="form-group"><label>${escapeHtml(tStr('artistNameLbl'))}</label><input id="na-name"></div><div class="form-group"><label>${escapeHtml(tStr('coverLbl'))}</label><input id="na-photo"><input type="file" id="na-photo-file" accept="image/*"><div class="upload-row"><button type="button" class="btn-pill-outline" onclick="uploadInputToGitHub('na-photo-file','na-photo','na-photo-status','artist')">⬆ GitHub</button><span class="upload-status" id="na-photo-status"></span></div></div><div id="tags-artistCreate"></div><button class="btn-cherry" onclick="saveNewArtist()">${escapeHtml(tStr('createBtn'))}</button></div>`;
    document.getElementById('modal-backdrop').classList.add('open');
    initTagPicker('artistCreate');
}
async function saveNewArtist() {
    const name = document.getElementById('na-name').value.trim(); if (!name) return;
    if (artists.some(a => a.name.toLowerCase() === name.toLowerCase())) return alert(tStr('artistExists'));
    let photo = document.getElementById('na-photo').value.trim(); const file = document.getElementById('na-photo-file').files[0];
    if (file) { try { photo = await compressImageToDataUrl(file, 540, 0.8); } catch {} }
    const a = ensureArtist(name, photo); a.followersCount = 0; applyTags('artistCreate', a);
    saveData(); closeModal(); renderArtistsGrid(); openArtistPage(name);
    await syncCatalogToGitHub();
}

// Новый релиз из профиля артиста: хранится у артиста, пока в нём нет треков.
function openNewReleaseModal(trackId = null) {
    const source = trackId ? tracks.find(t => t.id === trackId) : null, artist = source ? source.artist : activeArtistName;
    const types = source ? ['Сингл', 'Альбом', 'Мини-альбом', 'OST / Саундтрек', 'Сборник'] : ['Альбом', 'Сингл', 'Мини-альбом', 'OST / Саундтрек', 'Сборник'];
    const mine = tracks.filter(t => trackInvolvesArtist(t, artist)).sort((a, b) => (b.id === trackId) - (a.id === trackId) || b.streams - a.streams);
    const picks = mine.map(t => { const cov = getCover(t); return `<label class="pick-row"><span class="group-thumb" style="${cov ? `background-image:url('${escapeAttr(cov)}')` : ''}"></span><span class="pick-text"><b>${escapeHtml(t.title)}</b><small>${escapeHtml(t.album)}</small></span><input type="checkbox" class="nr-track" value="${t.id}" ${t.id === trackId ? 'checked' : ''}></label>`; }).join('');
    openSheet(tStr('newRelease'), `<div class="form-card" style="padding:0;border:none;background:transparent"><div class="form-group"><label>${escapeHtml(tStr('releaseNameLbl'))}</label><input id="nr-title" value="${escapeAttr(source ? source.title : '')}"></div><div class="form-group"><label>${escapeHtml(tStr('releaseTypeLbl'))}</label><select id="nr-type">${types.map(v => `<option value="${v}">${escapeHtml(localizeReleaseType(v))}</option>`).join('')}</select></div><div class="form-group"><label>${escapeHtml(tStr('releaseYearLbl'))}</label><input type="number" id="nr-year" value="${new Date().getFullYear()}"></div><div class="form-group"><label>${escapeHtml(tStr('coverLbl'))}</label><input id="nr-cover"><input type="file" id="nr-cover-file" accept="image/*"><div class="upload-row"><button type="button" class="btn-pill-outline" onclick="uploadInputToGitHub('nr-cover-file','nr-cover','nr-cover-status','cover')">⬆ GitHub</button><span class="upload-status" id="nr-cover-status"></span></div></div>${mine.length ? `<div class="form-group"><label>${escapeHtml(tStr('tracks'))}</label><div class="drawer-nav pick-list">${picks}</div></div>` : ''}${releaseExtraHtml('nr', null, artist)}<div id="tags-releaseCreate"></div><label class="home-check"><input type="checkbox" id="nr-is-new"><span>${escapeHtml(tStr('homeIsNew'))}</span></label><button class="btn-cherry" onclick="saveNewRelease(${escapeAttr(jsStringLiteral(artist))})">${escapeHtml(tStr('createBtn'))}</button></div>`);
    initTagPicker('releaseCreate');
}
async function saveNewRelease(artistName) {
    const a = ensureArtist(artistName); let title = document.getElementById('nr-title').value.trim(); if (!title) return;
    const extra = readReleaseExtra('nr'); if (!extra) return;
    if (extra.deluxeOf === `${a.name}__${title}`) title += ' (Deluxe)';
    const key = `${a.name}__${title}`;
    if (getAllReleasesMap().has(key)) return alert(tStr('releaseExists'));
    let cover = document.getElementById('nr-cover').value.trim(); const file = document.getElementById('nr-cover-file').files[0];
    if (file) { try { cover = await compressImageToDataUrl(file, 720, 0.78); } catch {} }
    const order = [...document.querySelectorAll('.nr-track:checked')].map(c => Number(c.value));
    const rec = markNewRelease(applyTags('releaseCreate', { title, type: document.getElementById('nr-type').value, year: parseInt(document.getElementById('nr-year').value, 10) || new Date().getFullYear(), cover, order }), document.getElementById('nr-is-new').checked);
    applyReleaseExtra(rec, extra);
    if (extra.deluxeOf) linkDeluxe(rec, key, extra.deluxeOf);
    a.releases = [...(a.releases || []), rec];
    tracks.forEach(t => { if (order.includes(t.id)) t.releaseKeys = [...new Set([...getTrackReleaseKeys(t), key])]; });
    saveData(); closeModal(); activeArtistName = a.name; openReleasePage(key, 'artist');
    await syncCatalogToGitHub();
}
