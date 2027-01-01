// Музыкальные премии (v1.0): церемонии по годам, номинации и номинанты.
// Церемония: { id, year, title, style, statuette, nominations: [...] }.
// Номинация: { id, preset | name, type: 'artist' | 'track' | 'album', nominees: [] }.
// Номинант: имя артиста, id трека или ключ релиза «артист__название».
// Победитель: nomination.winner. После публикации (ceremony.published) итоги заморожены в nomination.snapshot,
// поэтому архив не меняется, даже если стримы выросли или трек удалён.
const AWARD_STYLES = { gold: 'awStyleGold', neon: 'awStyleNeon', crystal: 'awStyleCrystal', rock: 'awStyleRock' };
const AWARD_STATUETTES = { mic: 'awStMic', star: 'awStStar', cup: 'awStCup', disc: 'awStDisc' };
const AWARD_PRESETS = { artist: ['awCatArtist', 'artist'], song: ['awCatSong', 'track'], album: ['awCatAlbum', 'album'], newcomer: ['awCatNew', 'artist'], pop: ['awCatPop', 'artist'] };
const AWARD_TYPES = { artist: 'artists', track: 'tracks', album: 'albums' };
const NOMINEES_MIN = 2, NOMINEES_MAX = 10;
const peekedWinners = new Set(); // номинации, где интригу уже подсмотрели
let activeCeremonyId = null, awardForm = null, nomForm = null, nomineePick = null, statuetteSeq = 0, awardIdSeq = 0;

function awardId() { return Date.now() * 100 + (awardIdSeq++ % 100); }
function findCeremony(id = activeCeremonyId) { return awards.find(c => c.id === id); }
function findNomination(id) { return findCeremony()?.nominations.find(n => n.id === id); }
function sortedCeremonies() { return [...awards].sort((a, b) => b.year - a.year || b.id - a.id); }
function nominationName(n) { return n.preset && AWARD_PRESETS[n.preset] ? tStr(AWARD_PRESETS[n.preset][0]) : n.name || ''; }
function makeNomination(source) {
    return { id: awardId(), ...(source.preset ? { preset: source.preset } : { name: source.name }), type: source.type, nominees: [] };
}
function awardStyle(c) { return AWARD_STYLES[c.style] ? c.style : 'gold'; }

// ---------- Статуэтки ----------
function statuetteSvg(kind, style = 'gold') {
    const id = `aw-grad-${++statuetteSeq}`;
    const [light, dark] = kind === 'disc' ? ['#ffffff', '#8d97a8'] : { gold: ['#fff3b0', '#b8860b'], neon: ['#7df9ff', '#ff2bd6'], crystal: ['#ffffff', '#7fb2d9'], rock: ['#ffd23f', '#d7261e'] }[style];
    const fill = `url(#${id})`;
    const shapes = {
        mic: `<rect x="22" y="5" width="20" height="30" rx="10"/><path d="M15 25v2a17 17 0 0 0 34 0v-2h-5v2a12 12 0 0 1-24 0v-2z"/><path d="M29.5 43h5v9h-5z"/>`,
        star: `<path d="M32 3l6.5 13.5 14.5 2-10.500 10 2.5 14.500-13-7-13 7 2.500-14.500-10.500-10 14.500-2z"/><path d="M28 40h8l3 13H25z"/>`,
        cup: `<path d="M19 6h26v13c0 9-6 15-13 15s-13-6-13-15z"/><path d="M19 10H9c0 10 5 15 12 15v-5c-4 0-7-3-7-6h5zM45 10h10c0 10-5 15-12 15v-5c4 0 7-3 7-6h-5z"/><path d="M29 33h6v11l5 8H24l5-8z"/>`,
        disc: `<path fill-rule="evenodd" d="M32 3a25 25 0 1 1 0 50a25 25 0 0 1 0-50zm0 19a6 6 0 1 0 0 12a6 6 0 0 0 0-12z"/><path fill="none" stroke="#5d6678" stroke-width="1" d="M32 10a18 18 0 1 1 0 36a18 18 0 0 1 0-36zM32 15a13 13 0 1 1 0 26a13 13 0 0 1 0-26z"/>`
    };
    return `<svg class="statuette" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="12" y1="4" x2="52" y2="60"><stop offset="0" stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></linearGradient></defs><g fill="${fill}">${shapes[kind] || shapes.mic}<rect x="19" y="52" width="26" height="9" rx="2.5"/></g></svg>`;
}

// ---------- Номинанты ----------
function trackPeakRank(t) {
    const board = chartBoards['charts:all:all'];
    const peak = Math.min(...[t.peakRank, board && board.k[String(t.id)]].filter(Boolean));
    return Number.isFinite(peak) ? peak : 0;
}
function bestPeak(list) { const peaks = list.map(trackPeakRank).filter(Boolean); return peaks.length ? Math.min(...peaks) : 0; }
function sumStreams(list) { return list.reduce((s, t) => s + (Number(t.streams) || 0), 0); }
function artistNominee(a) {
    const list = released(tracks).filter(t => trackInvolvesArtist(t, a.name));
    return { ref: a.name, title: a.name, sub: '', cover: getArtistAvatarFallback(a), streams: sumStreams(list), peak: bestPeak(list) };
}
function trackNominee(t) { return { ref: t.id, title: t.title, sub: t.artist, cover: getCover(t), streams: Number(t.streams) || 0, peak: trackPeakRank(t) }; }
function albumNominee(r) { const list = released(r.tracks); return { ref: r.key, title: r.title, sub: r.artist, cover: r.cover, streams: sumStreams(list), peak: bestPeak(list) }; }
// Все, кого можно номинировать: по убыванию стримов.
function nomineeCandidates(type) {
    syncPeakRanks();
    const list = type === 'artist' ? artists.map(artistNominee)
        : type === 'track' ? released(tracks).map(trackNominee)
        : [...getAllReleasesMap().values()].filter(r => r.type !== 'Сингл' && !r.pre && r.tracks.length).map(albumNominee);
    return list.sort((a, b) => b.streams - a.streams);
}
// Удалённые из каталога номинанты просто не показываются.
function resolveNominees(n) {
    const byRef = new Map(nomineeCandidates(n.type).map(x => [String(x.ref), x]));
    return (n.nominees || []).map(ref => byRef.get(String(ref))).filter(Boolean);
}
function nomineeStats(x) { return `${x.streams.toLocaleString()} ${tStr('playsWord')}${x.peak ? ` • ${tStr('peakTag')} #${x.peak}` : ''}`; }
function nomineeThumb(x, type) { return `<span class="group-thumb ${type === 'artist' ? 'aw-round' : ''}" ${coverStyle(x.cover)}>${x.cover ? '' : '🍒'}</span>`; }

// Переименование артиста и релиза не должно терять номинантов и награды.
function renameAwardRefs(type, rename) {
    awards.forEach(c => c.nominations.forEach(n => {
        if (n.type === type) {
            n.nominees = [...new Set(n.nominees.map(rename))];
            if (n.winner !== undefined) n.winner = rename(n.winner);
            (n.snapshot || []).forEach(x => { x.ref = rename(x.ref); if (type === 'artist') x.title = rename(x.title); });
        }
        if (type === 'artist') (n.snapshot || []).forEach(x => { x.artists = (x.artists || []).map(rename); if (x.sub) x.sub = rename(x.sub); });
    }));
}

// ---------- Итоги ----------
// Кто из артистов стоит за номинантом (фиты трека тоже получают награду).
function nomineeArtists(type, ref) {
    if (type === 'artist') return [ref];
    if (type === 'album') return [splitReleaseKey(ref)[0]];
    const t = tracks.find(x => String(x.id) === String(ref));
    return t ? [t.artist, ...getTrackFeats(t)] : [];
}
function ceremonyNominees(c, n) {
    const live = resolveNominees(n);
    if (!c.published || !n.snapshot) return live;
    const byRef = new Map(live.map(x => [String(x.ref), x]));
    return n.snapshot.map(x => ({ ...x, cover: byRef.get(String(x.ref))?.cover || '' }));
}
function findWinner(n, list) { return n.winner === undefined ? undefined : list.find(x => String(x.ref) === String(n.winner)); }
function publishedWins() {
    return sortedCeremonies().filter(c => c.published).flatMap(c => c.nominations.filter(n => n.winner !== undefined).map(n => ({ c, n, x: (n.snapshot || []).find(x => String(x.ref) === String(n.winner)) })));
}
// Честная симуляция без случайности: 70% — стримы, 30% — пик в чарте.
function pickByCharts(list) {
    const maxStreams = Math.max(1, ...list.map(x => x.streams));
    const peakValue = x => x.peak ? 1 / x.peak : 0, maxPeak = Math.max(...list.map(peakValue)) || 1;
    const score = x => 0.7 * x.streams / maxStreams + 0.3 * peakValue(x) / maxPeak;
    return [...list].sort((a, b) => score(b) - score(a) || b.streams - a.streams)[0];
}
function celebrateAward() {
    const layer = document.createElement('div'); layer.className = 'aw-confetti'; layer.setAttribute('aria-hidden', 'true');
    const colors = ['#ffd45e', '#ff4fd8', '#5fe3ff', '#ff6a1f', '#ffffff', '#b8860b'];
    layer.innerHTML = Array.from({ length: 90 }, (_, i) => `<i style="left:${(Math.random() * 100).toFixed(1)}%;background:${colors[i % colors.length]};--dx:${Math.round(Math.random() * 120 - 60)}px;--rot:${Math.round(Math.random() * 900 - 450)}deg;animation-delay:${(Math.random() * 0.5).toFixed(2)}s;animation-duration:${(1.8 + Math.random() * 1.2).toFixed(2)}s"></i>`).join('');
    document.body.appendChild(layer);
    setTimeout(() => layer.remove(), 3800);
}
async function setWinner(nomId, ref) {
    const c = findCeremony(), n = findNomination(nomId); if (!n || c.published) return;
    const x = resolveNominees(n).find(v => String(v.ref) === ref); if (!x) return;
    n.winner = x.ref; peekedWinners.add(n.id);
    renderCeremony(); celebrateAward();
    await saveAwards();
}
// Без nomId — все номинации, где победителя ещё нет.
async function autoWinners(nomId = null) {
    const c = findCeremony(); if (!c || c.published) return;
    let done = 0;
    c.nominations.filter(n => !nomId || n.id === nomId).forEach(n => {
        const list = resolveNominees(n);
        if (list.length < NOMINEES_MIN || (!nomId && findWinner(n, list))) return;
        n.winner = pickByCharts(list).ref; peekedWinners.delete(n.id); done++;
    });
    if (!done) return;
    renderCeremony(); if (!c.intrigue) celebrateAward();
    await saveAwards();
}
function peekWinner(nomId) {
    if (peekedWinners.has(nomId)) peekedWinners.delete(nomId);
    else { peekedWinners.add(nomId); celebrateAward(); }
    renderCeremony();
}
async function setIntrigue(on) {
    const c = findCeremony(); if (!c) return;
    c.intrigue = on; c.nominations.forEach(n => peekedWinners.delete(n.id));
    renderCeremony(); await saveAwards();
}
async function publishCeremony() {
    const c = findCeremony(); if (!c || c.published) return;
    const results = c.nominations.map(n => { const list = resolveNominees(n); return { n, list, winner: list.length >= NOMINEES_MIN && findWinner(n, list) }; });
    const missing = results.filter(r => !r.winner).length;
    if (missing === results.length) return alert(tStr('awNeedWinner'));
    if (!confirm(`${tStr('awPublishAsk')}${missing ? ` ${tStr('awNoWinner')}: ${missing}.` : ''}`)) return;
    results.forEach(({ n, list, winner }) => {
        if (!winner) delete n.winner;
        n.snapshot = list.map(x => ({ ref: x.ref, title: x.title, sub: x.sub, streams: x.streams, peak: x.peak, artists: nomineeArtists(n.type, x.ref) }));
    });
    c.published = dayKey();
    renderCeremony(); celebrateAward(); refreshHitViews();
    await saveAwards();
}
async function unpublishCeremony() {
    const c = findCeremony(); if (!c || !confirm(tStr('awUnpublishAsk'))) return;
    delete c.published; c.nominations.forEach(n => { delete n.snapshot; peekedWinners.delete(n.id); });
    renderCeremony(); refreshHitViews();
    await saveAwards();
}

// ---------- Награды в каталоге и профиле ----------
function awardLine(w) { return `${tStr('awWinner')}: ${nominationName(w.n)} — ${w.c.title}`; }
function winsOf(obj) {
    if (!obj) return [];
    const type = obj.key ? 'album' : obj.id !== undefined && obj.artist ? 'track' : '';
    const ref = String(type === 'album' ? obj.key : obj.id);
    return type ? publishedWins().filter(w => w.n.type === type && String(w.n.winner) === ref) : [];
}
// Значок статуэтки на карточке трека или альбома.
function cupBadge(obj) {
    const wins = winsOf(obj); if (!wins.length) return '';
    const label = escapeAttr(wins.map(awardLine).join('\n'));
    return `<span class="aw-cup" role="img" aria-label="${label}" title="${label}">${statuetteSvg(wins[0].c.statuette, 'gold')}${wins.length > 1 ? `<b>${wins.length}</b>` : ''}</span>`;
}
function awardRowHtml(c, title, sub) {
    return `<button type="button" class="aw-honor aw-${awardStyle(c)}" onclick="openCeremony(${c.id})">${statuetteSvg(c.statuette, awardStyle(c))}<span class="aw-card-text"><b>${escapeHtml(title)}</b>${sub ? `<span>${escapeHtml(sub)}</span>` : ''}</span></button>`;
}
// Блок на странице трека или релиза.
function winsBlockHtml(obj) { return winsOf(obj).map(w => awardRowHtml(w.c, awardLine(w), '')).join(''); }
// Номинации артиста видны сразу, победы — только после публикации итогов.
function artistAwardsHtml(a) {
    const name = a.name.toLowerCase(), wins = [], noms = [];
    sortedCeremonies().forEach(c => c.nominations.forEach(n => {
        const mine = (c.published && n.snapshot ? n.snapshot : n.nominees.map(ref => ({ ref }))).filter(x => {
            const live = nomineeArtists(n.type, x.ref);
            return (live.length ? live : x.artists || []).some(v => String(v).toLowerCase() === name);
        });
        mine.forEach(x => {
            const t = n.type === 'track' ? tracks.find(v => String(v.id) === String(x.ref)) : null;
            const work = n.type === 'artist' ? '' : x.title || (t ? t.title : splitReleaseKey(String(x.ref))[1] || '');
            const entry = { c, n, work };
            noms.push(entry);
            if (c.published && String(n.winner) === String(x.ref)) wins.push(entry);
        });
    }));
    if (!noms.length) return '';
    const winRows = wins.map(w => awardRowHtml(w.c, awardLine(w), `${w.work ? `${w.work} • ` : ''}${w.c.year}`)).join('');
    const nomRows = noms.map(w => awardRowHtml(w.c, `${nominationName(w.n)} — ${w.c.title}`, w.work)).join('');
    return `<div class="aw-honors"><div class="section-header"><h3 class="editorial-heading">${escapeHtml(tStr('awHonors'))}</h3><span class="section-sub">${escapeHtml(tStr('awWins'))}: ${wins.length} • ${escapeHtml(tStr('awNomCount'))}: ${noms.length}</span></div>${winRows}<details><summary class="btn-pill-outline">${escapeHtml(tStr('awAllNoms'))} (${noms.length})</summary>${nomRows}</details></div>`;
}

async function saveAwards() { saveData(); await syncCatalogToGitHub(); }

// ---------- Список церемоний ----------
function openAwards() { renderAwards(); showView('awards'); }
function renderAwards() {
    const box = document.getElementById('awards-content'); if (!box) return;
    const card = c => `<button type="button" class="aw-card aw-${awardStyle(c)}" onclick="openCeremony(${c.id})">${statuetteSvg(c.statuette, awardStyle(c))}<span class="aw-card-text"><small>${c.year}${c.published ? ` • ✓ ${escapeHtml(tStr('awPublished'))}` : ''}</small><b>${escapeHtml(c.title)}</b><span>${escapeHtml(tStr('awNomCount'))}: ${c.nominations.length}</span></span></button>`;
    const open = sortedCeremonies().filter(c => !c.published), done = sortedCeremonies().filter(c => c.published);
    const archive = done.length ? `<div class="section-header"><h3 class="editorial-heading">${escapeHtml(tStr('awArchive'))}</h3><span class="section-sub">${done.length}</span></div>${done.map(card).join('')}` : '';
    box.innerHTML = `<button type="button" class="btn-cherry sheet-wide" onclick="openCeremonyForm()">＋ ${escapeHtml(tStr('awNew'))}</button>${open.map(card).join('')}${archive}${awards.length ? '' : `<div class="note-card home-empty">${escapeHtml(tStr('awEmpty'))}</div>`}`;
}

// ---------- Страница церемонии ----------
function openCeremony(id) { activeCeremonyId = id; renderCeremony(); showView('ceremony'); }
function renderCeremony() {
    const box = document.getElementById('ceremony-content'), c = findCeremony(); if (!box) return;
    if (!c) { box.innerHTML = ''; return; }
    const style = awardStyle(c), locked = Boolean(c.published);
    const blocks = c.nominations.map(n => {
        const list = ceremonyNominees(c, n), ready = locked || list.length >= NOMINEES_MIN, winner = findWinner(n, list);
        const hidden = Boolean(winner) && !locked && c.intrigue && !peekedWinners.has(n.id);
        const rows = list.map(x => {
            const won = winner === x && !hidden;
            const make = !locked && ready && !won ? `<button type="button" class="btn-pill-outline aw-make" data-ref="${escapeAttr(String(x.ref))}" onclick="setWinner(${n.id}, this.dataset.ref)">${escapeHtml(tStr('awMakeWinner'))}</button>` : '';
            return `<div class="group-row aw-row ${won ? 'aw-winner' : ''}">${nomineeThumb(x, n.type)}<div class="track-info"><div class="track-title">${escapeHtml(x.title)}</div><div class="track-sub">${x.sub ? `${escapeHtml(x.sub)} • ` : ''}${escapeHtml(nomineeStats(x))}</div>${won ? `<div class="aw-winner-tag">${escapeHtml(tStr('awWinner'))}</div>` : ''}${make}</div>${won ? `<span class="aw-row-cup">${statuetteSvg(c.statuette, 'gold')}</span>` : ''}</div>`;
        }).join('');
        const tools = locked ? '' : `<button type="button" class="icon-btn" aria-label="${escapeAttr(tStr('awEditNom'))}" onclick="openNominationForm(${n.id})">${uiIcon('edit')}</button><button type="button" class="icon-btn" aria-label="${escapeAttr(tStr('awRemoveNom'))}" onclick="removeNomination(${n.id})">${uiIcon('trash')}</button>`;
        const spoiler = winner && !locked && c.intrigue ? `<button type="button" class="aw-spoiler ${hidden ? '' : 'open'}" onclick="peekWinner(${n.id})">${hidden ? '🤫' : '🙈'} ${escapeHtml(tStr(hidden ? 'awPeek' : 'awHide'))}</button>` : '';
        const actions = locked ? '' : `<div class="aw-nom-actions"><button type="button" class="btn-pill-outline" onclick="openNomineePicker(${n.id})">＋ ${escapeHtml(tStr('awPick'))}</button>${ready ? `<button type="button" class="btn-pill-outline" onclick="autoWinners(${n.id})">📈 ${escapeHtml(tStr('awAuto'))}</button>` : ''}</div>`;
        return `<div class="group-card aw-nom aw-${style}-line"><div class="aw-nom-head"><div class="track-info"><div class="aw-nom-title">${escapeHtml(nominationName(n))}</div><div class="track-sub ${ready ? '' : 'aw-need'}">${escapeHtml(tStr(AWARD_TYPES[n.type]))} • ${list.length}/${NOMINEES_MAX}${ready ? '' : ` • ${escapeHtml(tStr('awRange'))}`}</div></div>${tools}</div>${spoiler}${rows}${actions}</div>`;
    }).join('');
    const results = locked
        ? `<div class="note-card aw-results">✓ ${escapeHtml(tStr('awPublished'))} • ${escapeHtml(showDay(c.published))}<button type="button" class="btn-pill-outline" onclick="unpublishCeremony()">${escapeHtml(tStr('awUnpublish'))}</button></div>`
        : c.nominations.length ? `<div class="form-card aw-control"><label class="home-check"><input type="checkbox" ${c.intrigue ? 'checked' : ''} onchange="setIntrigue(this.checked)"><span>🤫 ${escapeHtml(tStr('awIntrigue'))}</span></label><button type="button" class="btn-pill-outline" onclick="autoWinners()">📈 ${escapeHtml(tStr('awAutoAll'))}</button><div class="form-hint">${escapeHtml(tStr('awAutoHint'))}</div><button type="button" class="btn-cherry" onclick="publishCeremony()">🏆 ${escapeHtml(tStr('awPublish'))}</button></div>` : '';
    box.innerHTML = `<div class="aw-hero aw-${style}">${statuetteSvg(c.statuette, style)}<small>${c.year} • ${escapeHtml(tStr(AWARD_STYLES[style]))}</small><h2>${escapeHtml(c.title)}</h2><div class="aw-hero-actions"><button type="button" onclick="openCeremonyForm(${c.id})">${uiIcon('edit')}<span>${escapeHtml(tStr('awEdit'))}</span></button><button type="button" onclick="removeCeremony(${c.id})">${uiIcon('trash')}<span>${escapeHtml(tStr('awDelete'))}</span></button></div></div>${results}<div class="section-header"><h3 class="editorial-heading">${escapeHtml(tStr('awNoms'))}</h3><span class="section-sub">${c.nominations.length}</span></div>${blocks || `<div class="note-card home-empty">${escapeHtml(tStr('awNoNoms'))}</div>`}${locked ? '' : `<button type="button" class="btn-cherry sheet-wide" onclick="openNominationForm()">＋ ${escapeHtml(tStr('awAddNom'))}</button>`}`;
}

// ---------- Создание и редактирование церемонии ----------
function defaultCeremonyTitle(year) { return `MMusic Music Awards ${year}`; }
function openCeremonyForm(id = null) {
    const c = id ? findCeremony(id) : null, last = sortedCeremonies()[0];
    const year = c ? c.year : last ? Math.max(last.year + 1, new Date().getFullYear()) : new Date().getFullYear();
    awardForm = { id, year, title: c ? c.title : defaultCeremonyTitle(year), style: c ? awardStyle(c) : 'gold', statuette: c ? c.statuette : 'mic', sourceId: last ? last.id : null };
    const sources = !c && last ? `<div class="form-group"><label>${escapeHtml(tStr('awCopyFrom'))}</label><select id="aw-source" onchange="awardForm.sourceId=Number(this.value)||null;renderCeremonySource()">${sortedCeremonies().map(x => `<option value="${x.id}">${x.year} — ${escapeHtml(x.title)}</option>`).join('')}<option value="">${escapeHtml(tStr('awNoCopy'))}</option></select></div>` : '';
    openSheet(tStr(c ? 'awEdit' : 'awNew'), `<div class="form-card aw-form"><div class="form-group"><label>${escapeHtml(tStr('awYear'))}</label><input type="number" id="aw-year" min="1900" max="2999" value="${year}" oninput="setAwardYear(this.value)"></div><div class="form-group"><label>${escapeHtml(tStr('awName'))}</label><input type="text" id="aw-title" maxlength="60" value="${escapeAttr(awardForm.title)}"></div><div class="form-group"><label>${escapeHtml(tStr('awStyle'))}</label><div class="aw-options" id="aw-styles"></div></div><div class="form-group"><label>${escapeHtml(tStr('awStatuette'))}</label><div class="aw-options four" id="aw-statuettes"></div></div>${sources}<div id="aw-source-list"></div><button type="button" class="btn-cherry" onclick="saveCeremony()">${escapeHtml(tStr(c ? 'relSave' : 'createBtn'))}</button></div>`);
    renderCeremonyOptions(); renderCeremonySource();
}
// Название по умолчанию следует за годом, своё название не меняется.
function setAwardYear(value) {
    const input = document.getElementById('aw-title'), year = parseInt(value, 10);
    if (year && input.value === defaultCeremonyTitle(awardForm.year)) input.value = defaultCeremonyTitle(year);
    if (year) awardForm.year = year;
}
function renderCeremonyOptions() {
    document.getElementById('aw-styles').innerHTML = Object.entries(AWARD_STYLES).map(([k, key]) => `<button type="button" class="aw-option aw-${k} ${awardForm.style === k ? 'active' : ''}" aria-pressed="${awardForm.style === k}" onclick="setAwardOption('style','${k}')">${escapeHtml(tStr(key))}</button>`).join('');
    document.getElementById('aw-statuettes').innerHTML = Object.entries(AWARD_STATUETTES).map(([k, key]) => `<button type="button" class="aw-option aw-${awardForm.style} ${awardForm.statuette === k ? 'active' : ''}" aria-pressed="${awardForm.statuette === k}" onclick="setAwardOption('statuette','${k}')">${statuetteSvg(k, awardForm.style)}<span>${escapeHtml(tStr(key))}</span></button>`).join('');
}
function setAwardOption(field, value) { awardForm[field] = value; renderCeremonyOptions(); }
// Номинации новой церемонии: прошлогодние отмечены, остальные стандартные можно добавить.
function renderCeremonySource() {
    const box = document.getElementById('aw-source-list'); if (!box || awardForm.id) return;
    const source = awards.find(c => c.id === awardForm.sourceId), copied = source ? source.nominations : [];
    const used = new Set(copied.map(n => n.preset).filter(Boolean));
    const row = (attr, name, checked) => `<label class="home-check aw-check"><input type="checkbox" class="aw-nom-choice" ${attr} ${checked ? 'checked' : ''}><span>${escapeHtml(name)}</span></label>`;
    box.innerHTML = `<div class="form-group"><label>${escapeHtml(tStr('awNoms'))}</label>${copied.map((n, i) => row(`data-copy="${i}"`, nominationName(n), true)).join('')}${Object.keys(AWARD_PRESETS).filter(k => !used.has(k)).map(k => row(`data-preset="${k}"`, tStr(AWARD_PRESETS[k][0]), !source)).join('')}</div>`;
}
async function saveCeremony() {
    const year = parseInt(document.getElementById('aw-year').value, 10);
    if (!year || year < 1900 || year > 2999) return document.getElementById('aw-year').focus();
    const data = { year, title: document.getElementById('aw-title').value.trim() || defaultCeremonyTitle(year), style: awardForm.style, statuette: awardForm.statuette };
    let c = awardForm.id ? findCeremony(awardForm.id) : null;
    if (c) Object.assign(c, data);
    else {
        const source = awards.find(x => x.id === awardForm.sourceId);
        const nominations = [...document.querySelectorAll('.aw-nom-choice:checked')].map(box => box.dataset.preset
            ? makeNomination({ preset: box.dataset.preset, type: AWARD_PRESETS[box.dataset.preset][1] })
            : makeNomination(source.nominations[Number(box.dataset.copy)]));
        c = { id: awardId(), ...data, nominations };
        awards.push(c);
    }
    closeModal(); renderAwards(); openCeremony(c.id);
    await saveAwards();
}
async function removeCeremony(id) {
    const c = findCeremony(id); if (!c || !confirm(`${tStr('awDeleteAsk')} «${c.title}»`)) return;
    awards = awards.filter(x => x.id !== id);
    openAwards(); refreshHitViews();
    await saveAwards();
}

// ---------- Номинации ----------
function openNominationForm(id = null) {
    const n = id ? findNomination(id) : null;
    nomForm = { id, preset: n ? n.preset || '' : '', type: n ? n.type : 'artist' };
    const used = new Set(findCeremony().nominations.map(x => x.preset));
    const free = Object.keys(AWARD_PRESETS).filter(k => !used.has(k));
    const presets = !n && free.length ? `<div class="form-group"><label>${escapeHtml(tStr('awTemplates'))}</label><div class="chips-row aw-chips">${free.map(k => `<button type="button" class="chip-btn" onclick="addPresetNomination('${k}')">＋ ${escapeHtml(tStr(AWARD_PRESETS[k][0]))}</button>`).join('')}</div></div>` : '';
    openSheet(tStr(n ? 'awEditNom' : 'awAddNom'), `<div class="form-card aw-form">${presets}<div class="form-group"><label>${escapeHtml(tStr('awNomName'))}</label><input type="text" id="aw-nom-name" maxlength="60" value="${escapeAttr(n ? nominationName(n) : '')}"></div><div class="form-group"><label>${escapeHtml(tStr('awNomType'))}</label><div class="chips-row aw-chips" id="aw-types"></div></div><button type="button" class="btn-cherry" onclick="saveNomination()">${escapeHtml(tStr(n ? 'relSave' : 'createBtn'))}</button></div>`);
    renderNominationTypes();
}
function renderNominationTypes() {
    document.getElementById('aw-types').innerHTML = Object.entries(AWARD_TYPES).map(([k, key]) => segmentButton(nomForm.type === k, tStr(key), `setNominationType('${k}')`)).join('');
}
function setNominationType(type) { nomForm.type = type; renderNominationTypes(); }
async function addPresetNomination(preset) {
    findCeremony().nominations.push(makeNomination({ preset, type: AWARD_PRESETS[preset][1] }));
    closeModal(); renderCeremony();
    await saveAwards();
}
async function saveNomination() {
    const name = document.getElementById('aw-nom-name').value.trim(); if (!name) return document.getElementById('aw-nom-name').focus();
    const n = nomForm.id && findNomination(nomForm.id);
    if (!n) findCeremony().nominations.push(makeNomination({ name, type: nomForm.type }));
    else {
        if (n.type !== nomForm.type && n.nominees.length && !confirm(tStr('awTypeAsk'))) return;
        if (n.type !== nomForm.type) { n.type = nomForm.type; n.nominees = []; delete n.winner; }
        if (name !== nominationName(n)) { delete n.preset; n.name = name; }
    }
    closeModal(); renderCeremony();
    await saveAwards();
}
async function removeNomination(id) {
    const c = findCeremony(), n = findNomination(id);
    if (!n || !confirm(`${tStr('awRemoveNom')} «${nominationName(n)}»?`)) return;
    c.nominations = c.nominations.filter(x => x.id !== id);
    renderCeremony();
    await saveAwards();
}

// ---------- Окно выбора номинантов ----------
function openNomineePicker(id) {
    const n = findNomination(id); if (!n) return;
    const candidates = nomineeCandidates(n.type), known = new Set(candidates.map(x => String(x.ref)));
    nomineePick = { id, type: n.type, candidates, query: '', selected: new Set(n.nominees.map(String).filter(ref => known.has(ref))) };
    document.getElementById('tag-sheet').innerHTML = `<div class="sheet-head"><strong>${escapeHtml(nominationName(n))}</strong><button type="button" class="drawer-close" aria-label="Close" onclick="closeTagSheet()">✕</button></div><input type="search" class="tag-search" placeholder="🔍 ${escapeAttr(tStr('awSearch'))}" oninput="nomineePick.query=this.value;renderNomineeList()"><div class="tag-scroll" id="aw-pick-list"></div><div class="tag-foot"><div class="tag-count" id="aw-pick-count" aria-live="polite"></div><button type="button" class="btn-cherry" id="aw-pick-save" onclick="saveNominees()">${escapeHtml(tStr('relSave'))}</button></div>`;
    renderNomineeList(); renderNomineeCount();
    document.getElementById('tag-backdrop').classList.add('open');
}
function renderNomineeList() {
    const p = nomineePick, q = p.query.trim().toLowerCase(), full = p.selected.size >= NOMINEES_MAX;
    const rows = p.candidates.filter(x => `${x.title} ${x.sub}`.toLowerCase().includes(q)).map(x => {
        const on = p.selected.has(String(x.ref));
        return `<label class="tag-row aw-pick-row ${!on && full ? 'disabled' : ''}">${nomineeThumb(x, p.type)}<span class="pick-text"><b>${escapeHtml(x.title)}</b><small>${x.sub ? `${escapeHtml(x.sub)} • ` : ''}${escapeHtml(nomineeStats(x))}</small></span><input type="checkbox" data-ref="${escapeAttr(String(x.ref))}" ${on ? 'checked' : ''} ${!on && full ? 'disabled' : ''} onchange="toggleNominee(this)"></label>`;
    }).join('');
    document.getElementById('aw-pick-list').innerHTML = rows || `<p class="form-hint">${escapeHtml(tagUi('nothing'))}</p>`;
}
function toggleNominee(box) {
    const p = nomineePick, scroll = document.getElementById('aw-pick-list'), top = scroll.scrollTop;
    if (box.checked && p.selected.size < NOMINEES_MAX) p.selected.add(box.dataset.ref); else p.selected.delete(box.dataset.ref);
    renderNomineeList(); renderNomineeCount(); scroll.scrollTop = top;
}
// Сохранить можно пустой список или от 2 до 10 номинантов.
function renderNomineeCount() {
    const size = nomineePick.selected.size;
    document.getElementById('aw-pick-count').textContent = `${tStr('awSelected')}: ${size}/${NOMINEES_MAX} • ${tStr('awRange')}`;
    document.getElementById('aw-pick-save').disabled = size > 0 && size < NOMINEES_MIN;
}
async function saveNominees() {
    const p = nomineePick, n = p && findNomination(p.id); if (!n) return;
    // Порядок: сначала прежние номинанты, затем новые по убыванию стримов.
    const kept = n.nominees.filter(ref => p.selected.has(String(ref))), have = new Set(kept.map(String));
    n.nominees = [...kept, ...p.candidates.filter(x => p.selected.has(String(x.ref)) && !have.has(String(x.ref))).map(x => x.ref)];
    if (n.winner !== undefined && !p.selected.has(String(n.winner))) delete n.winner;
    closeTagSheet(); renderCeremony();
    await saveAwards();
}
function refreshAwardViews() {
    const banner = document.getElementById('aw-banner-icon');
    if (banner) banner.innerHTML = statuetteSvg('mic', 'gold');
    if (document.getElementById('view-awards').classList.contains('active')) renderAwards();
    if (document.getElementById('view-ceremony').classList.contains('active')) renderCeremony();
}
