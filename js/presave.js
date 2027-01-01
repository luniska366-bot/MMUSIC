// Даты релизов, пресейвы и Deluxe-версии.
// Всё хранится в записи релиза: date 'ГГГГ-ММ-ДД', pre (ещё не вышел), presaves, deluxeOf (ключ оригинала).
// Будущий трек — тот, все релизы которого ещё в пререлизе: он не играет и не участвует в чартах.
const PRESAVE_BOOST = 3; // стартовых стримов за один пресейв

function preKeys() { return new Set(artists.flatMap(a => (a.releases || []).filter(r => r.pre).map(r => `${a.name}__${r.title}`))); }
function released(list) {
    const pre = preKeys(); if (!pre.size) return list;
    return list.filter(t => !getTrackReleaseKeys(t).every(k => pre.has(k)));
}
function isLocked(t) { return !released([t]).length; }

function formatDate(date) {
    const [y, m, d] = String(date).split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString(currentLang, { day: 'numeric', month: 'long', year: 'numeric' });
}
function isDeluxe(r) { return Boolean(r && r.deluxeOf); }
function deluxeBadge() { return '<span class="deluxe-badge">DELUXE</span>'; }
function releaseTitleHtml(r) { return isDeluxe(r) ? `${escapeHtml(r.title.replace(/\s*\(deluxe\)$/i, ''))} ${deluxeBadge()}` : escapeHtml(r.title); }
function deluxeVersionsOf(key) { return [...getAllReleasesMap().values()].filter(r => r.deluxeOf === key); }

// ---------- Обратный отсчёт (до полуночи даты релиза) ----------
function countdownParts(date) {
    const [y, m, d] = date.split('-').map(Number), left = Math.max(0, Math.floor((new Date(y, m - 1, d) - Date.now()) / 1000));
    return [['day', Math.floor(left / 86400)], ['hour', Math.floor(left / 3600) % 24], ['minute', Math.floor(left / 60) % 60], ['second', left % 60]];
}
function unitLabel(unit) {
    const part = new Intl.NumberFormat(currentLang, { style: 'unit', unit, unitDisplay: 'short' }).formatToParts(5).find(p => p.type === 'unit');
    return part ? part.value : unit[0];
}
function countdownCells(date) { return countdownParts(date).map(([unit, n]) => `<span class="cd-cell"><b>${String(n).padStart(2, '0')}</b><small>${escapeHtml(unitLabel(unit))}</small></span>`).join(''); }
function countdownHtml(date) { return `<div class="countdown" data-until="${escapeAttr(date)}">${countdownCells(date)}</div>`; }
setInterval(() => {
    document.querySelectorAll('.countdown[data-until]').forEach(el => { el.innerHTML = countdownCells(el.dataset.until); });
    if (document.querySelector('.countdown[data-until]') && artists.some(a => (a.releases || []).some(r => r.pre && r.date && r.date <= dayKey()))) releaseDue();
}, 1000);

// ---------- Выход релиза ----------
function doRelease(a, rec, date) {
    const key = `${a.name}__${rec.title}`, rel = getAllReleasesMap().get(key), locked = rel ? rel.tracks.filter(isLocked) : [];
    delete rec.pre; rec.date = date; rec.year = Number(date.slice(0, 4));
    markNewRelease(rec, true, Date.now());
    const fresh = locked.filter(t => t.boost !== key), total = Math.round((rec.presaves || 0) * PRESAVE_BOOST);
    if (!fresh.length) return;
    const parts = splitTotal(total, fresh.map((t, i) => 1 / (i + 1.5)));
    fresh.forEach((t, i) => { t.boost = key; t.year = rec.year; if (parts[i]) addPlays(t, 'd', parts[i], { g: 1 }, date); });
}
// Выпускает всё, чья дата уже наступила.
function releaseDue() {
    const today = dayKey(); let count = 0;
    artists.forEach(a => (a.releases || []).forEach(r => { if (r.pre && r.date && r.date <= today) { doRelease(a, r, r.date); count++; } }));
    if (count) { saveData(); refreshReleaseViews(); syncCatalogToGitHub(); }
    return count;
}
function refreshReleaseViews() {
    renderCharts(); renderVinylShelf(); renderArtistsGrid(); renderSearchResults();
    const active = id => document.getElementById(id).classList.contains('active');
    if (active('view-artist')) renderArtistPage();
    if (active('view-release')) renderReleasePage();
    if (active('view-track') && currentViewedTrackId) openTrackPage(currentViewedTrackId);
}
async function releaseNow(key) {
    const [artist] = splitReleaseKey(key), a = artists.find(x => x.name === artist), rec = findReleaseRecord(key);
    if (!a || !rec || !rec.pre || !confirm(`${tStr('presaveRelease')}: ${rec.title}?`)) return;
    doRelease(a, rec, dayKey()); saveData(); triggerPublishCelebration(); refreshReleaseViews();
    await syncCatalogToGitHub();
}

// ---------- Пресейвы ----------
function hasPresaved(key) { return (library.presaved || []).includes(key); }
async function togglePresave(key) {
    const rec = findReleaseRecord(key); if (!rec || !rec.pre) return;
    const on = hasPresaved(key);
    library.presaved = on ? library.presaved.filter(k => k !== key) : [...(library.presaved || []), key];
    rec.presaves = Math.max(0, (rec.presaves || 0) + (on ? -1 : 1));
    saveData(); refreshReleaseViews(); await syncCatalogToGitHub();
}
function openPresaveAdd(key) {
    const rec = findReleaseRecord(key); if (!rec) return;
    const quick = [1000, 10000, 100000, 1000000].map(n => `<button type="button" class="chip-btn" onclick="document.getElementById('presave-n').value=${n}">+${shortNumber(n)}</button>`).join('');
    openSheet(tStr('presaveAdd'), `<p class="form-hint">${escapeHtml(rec.title)}</p><div class="chips-row">${quick}</div><input class="plays-input ds-input" id="presave-n" inputmode="numeric" placeholder="+0"><button class="btn-cherry sheet-wide" onclick="savePresaveAdd(${escapeAttr(jsStringLiteral(key))})">${escapeHtml(tStr('relSave'))}</button>`);
}
async function savePresaveAdd(key) {
    const rec = findReleaseRecord(key), n = parseInt(document.getElementById('presave-n').value.replace(/\D/g, ''), 10) || 0; if (!rec) return;
    rec.presaves = (rec.presaves || 0) + n; saveData(); closeModal(); refreshReleaseViews();
    await syncCatalogToGitHub();
}
function presaveButtonHtml(key) {
    const k = escapeAttr(jsStringLiteral(key)), on = hasPresaved(key);
    return `<button type="button" class="presave-btn ${on ? 'done' : ''}" aria-pressed="${on}" onclick="event.stopPropagation();togglePresave(${k})">${on ? '✓ ' : ''}${escapeHtml(tStr(on ? 'presaveDone' : 'presaveBtn'))}</button>`;
}
function presaveCountHtml(r) { return `<div class="presave-count">${escapeHtml(tStr('presaveCount'))}: <b>${(r.presaves || 0).toLocaleString()}</b></div>`; }

// Карточка ожидаемого релиза (Главная и профиль артиста).
function presaveCardHtml(r, backTo) {
    const open = `openReleasePage(${escapeAttr(jsStringLiteral(r.key))},'${backTo}')`;
    return `<div class="presave-card"><div class="presave-head" onclick="${open}"><div class="presave-cover" ${coverStyle(r.cover)}>${r.cover ? '' : '💿'}</div><div class="presave-text"><span class="presave-kicker">${escapeHtml(tStr('soon'))} • ${escapeHtml(formatDate(r.date))}</span><div class="presave-title">${releaseTitleHtml(r)}</div><div class="track-sub">${escapeHtml(r.artist)} • ${escapeHtml(localizeReleaseType(r.type))}</div></div></div>${countdownHtml(r.date)}${presaveButtonHtml(r.key)}${presaveCountHtml(r)}</div>`;
}
function upcomingReleases(list = [...getAllReleasesMap().values()]) { return list.filter(r => r.pre).sort((a, b) => String(a.date).localeCompare(String(b.date))); }
function presaveBlockHtml(list, titleKey, backTo) {
    return list.length ? `<div class="section-header"><h2 class="editorial-heading">${escapeHtml(tStr(titleKey))}</h2></div><div class="presave-shelf">${list.map(r => presaveCardHtml(r, backTo)).join('')}</div>` : '';
}
function renderPresaveShelf() {
    const box = document.getElementById('presave-shelf');
    if (box) box.innerHTML = presaveBlockHtml(upcomingReleases(), 'presaveShowcase', 'home');
}

// ---------- Поля «дата / пререлиз / Deluxe» в формах ----------
function releaseExtraHtml(prefix, rec, withDeluxe) {
    const originals = withDeluxe ? [...getAllReleasesMap().values()].filter(r => r.type !== 'Сингл' && !r.deluxeOf && !r.pre && (withDeluxe === true || r.artist.toLowerCase() === String(withDeluxe).toLowerCase())) : [];
    const select = originals.length ? `<label class="home-check"><input type="checkbox" onchange="document.getElementById('${prefix}-deluxe-box').hidden=!this.checked;if(!this.checked)document.getElementById('${prefix}-deluxe').value=''"><span>${escapeHtml(tStr('deluxeIs'))}</span></label><div class="form-group" id="${prefix}-deluxe-box" hidden><select id="${prefix}-deluxe"><option value="">—</option>${originals.map(r => `<option value="${escapeAttr(r.key)}">${escapeHtml(`${r.artist} — ${r.title}`)}</option>`).join('')}</select></div>` : '';
    return `<div class="form-group"><label for="${prefix}-date">${escapeHtml(tStr('relDate'))}</label><input type="date" id="${prefix}-date" value="${escapeAttr((rec && rec.date) || '')}"></div><label class="home-check"><input type="checkbox" id="${prefix}-pre" ${rec && rec.pre ? 'checked' : ''}><span>${escapeHtml(tStr('presaveMode'))}</span></label>${select}`;
}
// null — форму сохранять нельзя (подсказка уже показана).
function readReleaseExtra(prefix) {
    const el = id => document.getElementById(`${prefix}-${id}`);
    const date = el('date').value, pre = el('pre').checked, deluxeOf = el('deluxe') ? el('deluxe').value : '';
    const problem = pre && !date ? 'presaveNeedDate' : pre && date <= dayKey() ? 'presaveFuture' : '';
    if (problem) { alert(tStr(problem)); el('date').focus(); return null; }
    return { date, pre, deluxeOf };
}
function applyReleaseExtra(rec, extra) {
    if (extra.date) { rec.date = extra.date; rec.year = Number(extra.date.slice(0, 4)); } else delete rec.date;
    if (extra.pre) { rec.pre = true; rec.presaves = rec.presaves || 0; delete rec.isNew; delete rec.newAt; }
    else delete rec.pre;
    return rec;
}
// Deluxe подтягивает треки оригинала: это те же треки, поэтому стримы у них общие.
function linkDeluxe(rec, key, originalKey) {
    const original = getAllReleasesMap().get(originalKey); if (!original) return;
    rec.deluxeOf = originalKey; rec.cover = rec.cover || original.cover; rec.type = original.type;
    const ids = original.tracks.map(t => t.id);
    rec.order = [...ids, ...(rec.order || []).filter(id => !ids.includes(id))];
    original.tracks.forEach(t => { t.releaseKeys = [...new Set([...getTrackReleaseKeys(t), key])]; });
}
function openDeluxeModal(originalKey) {
    const original = getAllReleasesMap().get(originalKey); if (!original) return;
    openSheet(tStr('deluxeCreate'), `<div class="form-card" style="padding:0;border:none;background:transparent"><div class="form-group"><label>${escapeHtml(tStr('releaseNameLbl'))}</label><input id="dx-title" value="${escapeAttr(`${original.title} (Deluxe)`)}"></div><div class="form-group"><label>${escapeHtml(tStr('coverLbl'))}</label><input id="dx-cover" value="${escapeAttr(original.cover || '')}"><input type="file" id="dx-cover-file" accept="image/*"><div class="upload-row"><button type="button" class="btn-pill-outline" onclick="uploadInputToGitHub('dx-cover-file','dx-cover','dx-cover-status','cover')">⬆ GitHub</button><span class="upload-status" id="dx-cover-status"></span></div></div>${releaseExtraHtml('dx', null, false)}<button class="btn-cherry" onclick="saveDeluxe(${escapeAttr(jsStringLiteral(originalKey))})">${escapeHtml(tStr('createBtn'))}</button></div>`);
}
async function saveDeluxe(originalKey) {
    const original = getAllReleasesMap().get(originalKey), title = document.getElementById('dx-title').value.trim();
    if (!original || !title) return;
    const extra = readReleaseExtra('dx'); if (!extra) return;
    const a = ensureArtist(original.artist), key = `${a.name}__${title}`;
    if (getAllReleasesMap().has(key)) return alert(tStr('releaseExists'));
    let cover = document.getElementById('dx-cover').value.trim(); const file = document.getElementById('dx-cover-file').files[0];
    if (file) { try { cover = await compressImageToDataUrl(file, 720, 0.78); } catch {} }
    const rec = applyReleaseExtra({ title, type: original.type, year: new Date().getFullYear(), cover, order: [], genres: original.genres.length ? [...original.genres] : undefined, moods: original.moods.length ? [...original.moods] : undefined }, extra);
    linkDeluxe(rec, key, originalKey);
    a.releases = [...(a.releases || []), rec];
    saveData(); closeModal(); openReleasePage(key, activeReleaseBack);
    await syncCatalogToGitHub();
}
// Ссылки между версиями и пресейвы следуют за переименованием релиза или артиста.
function renameReleaseKeys(rename) {
    renameAwardRefs('album', rename);
    artists.forEach(a => (a.releases || []).forEach(r => { if (r.deluxeOf) r.deluxeOf = rename(r.deluxeOf); }));
    library.presaved = (library.presaved || []).map(rename);
    tracks.forEach(t => { if (t.boost) t.boost = rename(t.boost); });
}
function deluxeLinksHtml(rel) {
    const link = (r, key) => `<button type="button" class="deluxe-link" onclick="openReleasePage(${escapeAttr(jsStringLiteral(r.key))},activeReleaseBack)">${deluxeBadge()}<span>${escapeHtml(tStr(key))}: <b>${escapeHtml(r.title)}</b>${r.pre ? ` • ${escapeHtml(tStr('soon'))}` : ''}</span><span class="group-chevron">›</span></button>`;
    const original = rel.deluxeOf && getAllReleasesMap().get(rel.deluxeOf);
    return (original ? link(original, 'deluxeOriginal') : '') + deluxeVersionsOf(rel.key).map(r => link(r, 'deluxeAvail')).join('');
}
