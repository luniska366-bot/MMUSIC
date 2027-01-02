// Музыкальные премии (v1.0): церемонии по годам, номинации и номинанты.
// Церемония: { id, year, title, style, statuette, nominations: [...] }.
// Номинация: { id, preset | name, type: 'artist' | 'track' | 'album', nominees: [] }.
// Номинант: имя артиста, id трека или ключ релиза «артист__название».
// Шоу: ceremony.lineup [{ id, artist, trackIds, slot, done, gain }], hosts [имена], guests [{ name, status }], showDate.
// Победитель: nomination.winner. После публикации (ceremony.published) итоги заморожены в nomination.snapshot,
// поэтому архив не меняется, даже если стримы выросли или трек удалён.
// Темы сцены: названия одинаковы на всех языках.
const AWARD_STYLES = { gold: 'Grammy Gold', midnight: 'Midnight Clock', neon: 'MTV Neon', velvet: 'Crimson Oscar', emerald: 'Emerald Gala', crystal: 'Crystal Diamond', sunset: 'Sunset Coachella', amethyst: 'Royal Amethyst' };
// Стили прежних версий открываются в ближайшей из новых тем.
const AWARD_STYLE_ALIASES = { rock: 'sunset', cosmic: 'amethyst', rosegold: 'velvet' };
const SHOW_BADGES = { open: 'OPENING', main: 'MAIN SHOW', head: 'HEADLINER' };
const AWARD_STATUETTES = { mic: 'awStMic', star: 'awStStar', cup: 'awStCup', disc: 'awStDisc', note: 'awStNote', clock: 'awStClock', hourglass: 'awStHourglass', gramophone: 'awStGramophone', wingsGold: 'awStWingsGold', wingsSilver: 'awStWingsSilver', diamond: 'awStDiamond', bolt: 'awStBolt', flame: 'awStFlame' };
// Порядок выхода и прибавка к суточным стримам за выступление.
const SHOW_SLOTS = { open: ['awSlotOpen', 0.12], main: ['awSlotMain', 0.1], head: ['awSlotHead', 0.15] };
const GUEST_STATUSES = { vip: 'awGuestVip', presenter: 'awGuestPresenter', carpet: 'awGuestCarpet' };
const MEDLEY_MAX = 5, STAGE_BOOST_DAYS = 7;
const AWARD_PRESETS = { artist: ['awCatArtist', 'artist'], song: ['awCatSong', 'track'], album: ['awCatAlbum', 'album'], newcomer: ['awCatNew', 'artist'], pop: ['awCatPop', 'artist'] };
const AWARD_TYPES = { artist: 'artists', track: 'tracks', album: 'albums' };
const NOMINEES_MIN = 2, NOMINEES_MAX = 10;
const peekedWinners = new Set(); // номинации, где интригу уже подсмотрели
let ceremonyTab = 'noms', openNoms = new Set(), lineupForm = null, peoplePick = null;
let activeCeremonyId = null, awardForm = null, nomForm = null, nomineePick = null, statuetteSeq = 0, awardIdSeq = 0;

function awardId() { return Date.now() * 100 + (awardIdSeq++ % 100); }
function findCeremony(id = activeCeremonyId) { return awards.find(c => c.id === id); }
function findNomination(id) { return findCeremony()?.nominations.find(n => n.id === id); }
function sortedCeremonies() { return [...awards].sort((a, b) => b.year - a.year || b.id - a.id); }
function nominationName(n) { return n.preset && AWARD_PRESETS[n.preset] ? tStr(AWARD_PRESETS[n.preset][0]) : n.name || ''; }
function makeNomination(source) {
    return { id: awardId(), ...(source.preset ? { preset: source.preset } : { name: source.name }), type: source.type, nominees: [] };
}
function awardStyle(c) { const style = AWARD_STYLE_ALIASES[c.style] || c.style; return AWARD_STYLES[style] ? style : 'gold'; }

// ---------- Статуэтки ----------
function statuetteSvg(kind, style = 'gold') {
    const id = `aw-grad-${++statuetteSeq}`;
    const metal = { disc: ['#ffffff', '#8d97a8'], wingsSilver: ['#ffffff', '#8d97a8'], wingsGold: ['#fff3b0', '#b8860b'], diamond: ['#ffffff', '#54b7e8'] }[kind];
    const [light, dark] = metal || { gold: ['#fff3b0', '#b8860b'], midnight: ['#f1dcb4', '#8f6f45'], neon: ['#7df9ff', '#ff007f'], velvet: ['#ffe7ad', '#b07a24'], emerald: ['#fbf0cd', '#b99a55'], crystal: ['#ffffff', '#8fb9d8'], sunset: ['#ffd36e', '#ff3d8b'], amethyst: ['#ffffff', '#a99ac4'] }[style] || ['#fff3b0', '#b8860b'];
    const fill = `url(#${id})`;
    const shapes = {
        mic: `<rect x="22" y="5" width="20" height="30" rx="10"/><path d="M15 25v2a17 17 0 0 0 34 0v-2h-5v2a12 12 0 0 1-24 0v-2z"/><path d="M29.5 43h5v9h-5z"/>`,
        star: `<path d="M32 3l6.5 13.5 14.5 2-10.500 10 2.5 14.500-13-7-13 7 2.500-14.500-10.500-10 14.500-2z"/><path d="M28 40h8l3 13H25z"/>`,
        cup: `<path d="M19 6h26v13c0 9-6 15-13 15s-13-6-13-15z"/><path d="M19 10H9c0 10 5 15 12 15v-5c-4 0-7-3-7-6h5zM45 10h10c0 10-5 15-12 15v-5c4 0 7-3 7-6h-5z"/><path d="M29 33h6v11l5 8H24l5-8z"/>`,
        note: `<path d="M26 10l24-6v31a8 7 0 1 1-5-6.500V15l-14 3.500V42a8 7 0 1 1-5-6.500z"/>`,
        clock: `<path fill-rule="evenodd" d="M32 5a23 23 0 1 1 0 46a23 23 0 0 1 0-46zm0 5a18 18 0 1 0 0 36a18 18 0 0 0 0-36z"/><path d="M30 14h4v13l9 6-2.500 3.500L30 29z"/><circle cx="32" cy="28" r="3"/><path d="M27 1h10v5H27z"/>`,
        hourglass: `<path d="M16 3h32v5H16zM16 47h32v5H16z"/><path d="M19 8h26c0 11-6 15-9 19.500 3 4.500 9 8.500 9 19.500H19c0-11 6-15 9-19.500C25 23 19 19 19 8zm6 5c1 5 4 7 7 11 3-4 6-6 7-11zm7 20c-3 4-6 6-7 10h14c-1-4-4-6-7-10z" fill-rule="evenodd"/>`,
        gramophone: `<path d="M8 4c12 2 24 6 34 3l4 20c-12 2-18 10-22 14z"/><path d="M24 40c-2 4 0 7 4 7h4v-4h-4c-1 0-1-1 0-2z"/><path d="M14 43h36v9H14z"/><circle cx="46" cy="40" r="3"/>`,
        wingsGold: `<path d="M30 30C24 12 12 8 2 6c1 8 3 11 8 13-3 0-5 0-6-1 1 7 5 10 10 11-2 1-4 1-6 0 3 7 10 9 16 8-1 2-3 3-5 3 5 3 10 1 11-3z"/><path d="M34 30C40 12 52 8 62 6c-1 8-3 11-8 13 3 0 5 0 6-1-1 7-5 10-10 11 2 1 4 1 6 0-3 7-10 9-16 8 1 2 3 3 5 3-5 3-10 1-11-3z"/><circle cx="32" cy="22" r="5"/><path d="M29 30h6l2 22H27z"/>`,
        diamond: `<path d="M18 6h28l13 15-27 31L5 21z"/><path fill="none" stroke="#2c6f99" stroke-width="1.4" d="M5 21h54M18 6l6 15 8 31 8-31 6-15M24 21l8-15 8 15"/>`,
        bolt: `<path d="M36 1L12 31h15l-5 22 30-33H36l8-19z"/>`,
        flame: `<path d="M34 1c3 11-6 14-9 22-2-3-2-6-1-9-7 6-11 13-11 21 0 10 8 17 19 17s19-7 19-18c0-8-4-13-8-18 0 5-2 7-4 8 3-9-1-17-5-23z"/><path fill="#fff3b0" opacity=".85" d="M32 27c-5 7-9 10-9 16a9 8 0 0 0 18 0c0-6-5-9-9-16z"/>`,
        disc: `<path fill-rule="evenodd" d="M32 3a25 25 0 1 1 0 50a25 25 0 0 1 0-50zm0 19a6 6 0 1 0 0 12a6 6 0 0 0 0-12z"/><path fill="none" stroke="#5d6678" stroke-width="1" d="M32 10a18 18 0 1 1 0 36a18 18 0 0 1 0-36zM32 15a13 13 0 1 1 0 26a13 13 0 0 1 0-26z"/>`
    };
    return `<svg class="statuette" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="12" y1="4" x2="52" y2="60"><stop offset="0" stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></linearGradient></defs><g fill="${fill}">${shapes[kind === 'wingsSilver' ? 'wingsGold' : kind] || shapes.mic}<rect x="19" y="52" width="26" height="9" rx="2.5"/></g></svg>`;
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
    if (type === 'artist') awards.forEach(c => {
        (c.lineup || []).forEach(e => { e.artist = rename(e.artist); });
        if (c.hosts) c.hosts = c.hosts.map(rename);
        (c.guests || []).forEach(g => { g.name = rename(g.name); });
    });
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
const CROWN_SVG = '<svg class="aw-crown" viewBox="0 0 24 18" aria-hidden="true"><path d="M2 5l5 4 5-8 5 8 5-4-2 11H4z" fill="currentColor"/></svg>';
function openCeremony(id) {
    if (id !== activeCeremonyId) { ceremonyTab = 'noms'; openNoms = new Set(findCeremony(id)?.nominations.slice(0, 1).map(n => n.id) || []); }
    activeCeremonyId = id; renderCeremony(); showView('ceremony');
}
function setCeremonyTab(tab) { ceremonyTab = tab; renderCeremony(); }
function toggleNomination(id) { if (!openNoms.delete(id)) openNoms.add(id); renderCeremony(); }
function heroHtml(c) {
    const style = awardStyle(c), performers = new Set((c.lineup || []).map(e => e.artist)).size;
    const stats = [[c.nominations.length, 'awNoms'], [performers, 'awLineupArtists'], [(c.guests || []).length, 'awGuests']]
        .map(([n, key]) => `<span><b>${n}</b>${escapeHtml(tStr(key))}</span>`).join('');
    return `<div class="aw-hero"><div class="aw-beams" aria-hidden="true"><i></i><i></i><i></i><i></i></div><div class="aw-dial" aria-hidden="true"></div><div class="aw-hero-bar"><button type="button" class="aw-theme-btn" onclick="openAwardLook(${c.id})">🎨 ${escapeHtml(tStr('awTheme'))}</button><span class="aw-hero-tools"><button type="button" class="aw-icon" aria-label="${escapeAttr(tStr('awEdit'))}" onclick="openCeremonyForm(${c.id})">${uiIcon('edit')}</button><button type="button" class="aw-icon" aria-label="${escapeAttr(tStr('awDelete'))}" onclick="removeCeremony(${c.id})">${uiIcon('trash')}</button></span></div><div class="aw-trophy">${statuetteSvg(c.statuette, style)}</div><div class="aw-year">${c.year}</div><h2>${escapeHtml(c.title)}</h2><small>${escapeHtml(AWARD_STYLES[style])}${c.published ? ` • ✓ ${escapeHtml(tStr('awPublished'))}` : ''}</small><div class="aw-stats">${stats}</div></div>`;
}
function nominationHtml(c, n) {
    const locked = Boolean(c.published), list = ceremonyNominees(c, n), ready = locked || list.length >= NOMINEES_MIN, winner = findWinner(n, list);
    const hidden = Boolean(winner) && !locked && c.intrigue && !peekedWinners.has(n.id), open = openNoms.has(n.id);
    const rows = list.map(x => {
        const won = winner === x && !hidden;
        const make = !locked && ready && !won ? `<button type="button" class="aw-btn aw-make" data-ref="${escapeAttr(String(x.ref))}" onclick="setWinner(${n.id}, this.dataset.ref)">${escapeHtml(tStr('awMakeWinner'))}</button>` : '';
        return `<div class="aw-nominee ${won ? 'aw-winner' : ''}">${won ? CROWN_SVG : ''}${nomineeThumb(x, n.type)}<div class="aw-info"><b>${escapeHtml(x.title)}</b><small>${x.sub ? `${escapeHtml(x.sub)} • ` : ''}${escapeHtml(nomineeStats(x))}</small>${won ? `<span class="aw-winner-tag">${escapeHtml(tStr('awWinner'))}</span>` : ''}${make}</div>${won ? `<span class="aw-row-cup">${statuetteSvg(c.statuette, awardStyle(c))}</span>` : ''}</div>`;
    }).join('');
    // В шапке свёрнутой категории победитель виден сразу, но интрига не раскрывается.
    const peek = hidden ? '<span class="aw-peek">🤫</span>' : winner ? `<span class="aw-peek">${CROWN_SVG}<em>${escapeHtml(winner.title)}</em></span>` : '';
    const tools = locked ? '' : `<span class="aw-cat-tools"><button type="button" class="aw-icon" aria-label="${escapeAttr(tStr('awEditNom'))}" onclick="openNominationForm(${n.id})">${uiIcon('edit')}</button><button type="button" class="aw-icon" aria-label="${escapeAttr(tStr('awRemoveNom'))}" onclick="removeNomination(${n.id})">${uiIcon('trash')}</button></span>`;
    const spoiler = winner && !locked && c.intrigue ? `<button type="button" class="aw-spoiler ${hidden ? '' : 'open'}" onclick="peekWinner(${n.id})">${hidden ? '🤫' : '🙈'} ${escapeHtml(tStr(hidden ? 'awPeek' : 'awHide'))}</button>` : '';
    const actions = locked ? '' : `<div class="aw-actions"><button type="button" class="aw-btn" onclick="openNomineePicker(${n.id})">＋ ${escapeHtml(tStr('awPick'))}</button>${ready ? `<button type="button" class="aw-btn" onclick="autoWinners(${n.id})">📈 ${escapeHtml(tStr('awAuto'))}</button>` : ''}${tools}</div>`;
    return `<section class="aw-box aw-cat ${open ? 'open' : ''} ${winner && !hidden ? 'decided' : ''}"><button type="button" class="aw-cat-head" aria-expanded="${open}" onclick="toggleNomination(${n.id})"><span class="aw-info"><b>${escapeHtml(nominationName(n))}</b><small class="${ready ? '' : 'aw-need'}">${escapeHtml(tStr(AWARD_TYPES[n.type]))} • ${list.length}/${NOMINEES_MAX}${ready ? '' : ` • ${escapeHtml(tStr('awRange'))}`}</small>${peek}</span><span class="aw-chevron" aria-hidden="true">⌄</span></button>${open ? `<div class="aw-cat-body">${spoiler}<div class="aw-nominees">${rows}</div>${actions}</div>` : ''}</section>`;
}
function nomsTabHtml(c) {
    const locked = Boolean(c.published);
    const results = locked
        ? `<div class="aw-box aw-results">✓ ${escapeHtml(tStr('awPublished'))} • ${escapeHtml(showDay(c.published))}<button type="button" class="aw-btn" onclick="unpublishCeremony()">${escapeHtml(tStr('awUnpublish'))}</button></div>`
        : c.nominations.length ? `<div class="aw-box aw-control"><label class="home-check"><input type="checkbox" ${c.intrigue ? 'checked' : ''} onchange="setIntrigue(this.checked)"><span>🤫 ${escapeHtml(tStr('awIntrigue'))}</span></label><div class="aw-actions"><button type="button" class="aw-btn" onclick="autoWinners()">📈 ${escapeHtml(tStr('awAutoAll'))}</button><button type="button" class="aw-btn primary" onclick="publishCeremony()">🏆 ${escapeHtml(tStr('awPublish'))}</button></div><small class="aw-hint">${escapeHtml(tStr('awAutoHint'))}</small></div>` : '';
    const blocks = c.nominations.map(n => nominationHtml(c, n)).join('');
    return `${results}${blocks ? `<div class="aw-grid">${blocks}</div>` : `<div class="aw-box aw-empty">${escapeHtml(tStr('awNoNoms'))}</div>`}${locked ? '' : `<button type="button" class="aw-btn primary aw-wide" onclick="openNominationForm()">＋ ${escapeHtml(tStr('awAddNom'))}</button>`}`;
}
function renderCeremony() {
    const box = document.getElementById('ceremony-content'), c = findCeremony(); if (!box) return;
    if (!c) { box.innerHTML = ''; return; }
    const tabs = [['noms', '🏆', 'awTabNoms'], ['show', '🎤', 'awShow'], ['people', '🎙', 'awTabPeople']];
    const panel = { noms: nomsTabHtml, show: showTabHtml, people: peopleTabHtml }[ceremonyTab] || nomsTabHtml;
    box.innerHTML = `<div class="aw-stage aw-${awardStyle(c)}">${heroHtml(c)}<div class="aw-body"><div class="aw-tabs" role="tablist">${tabs.map(([k, icon, key]) => `<button type="button" role="tab" aria-selected="${ceremonyTab === k}" class="${ceremonyTab === k ? 'active' : ''}" onclick="setCeremonyTab('${k}')"><i aria-hidden="true">${icon}</i>${escapeHtml(tStr(key))}</button>`).join('')}</div><div class="aw-panel" role="tabpanel">${panel(c)}</div></div></div>`;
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
    document.getElementById('aw-styles').innerHTML = Object.entries(AWARD_STYLES).map(([k, name]) => `<button type="button" class="aw-swatch aw-${k} ${awardForm.style === k ? 'active' : ''}" aria-pressed="${awardForm.style === k}" onclick="setAwardOption('style','${k}')"><span class="aw-swatch-scene" aria-hidden="true"><span class="aw-beams"><i></i><i></i><i></i><i></i></span><span class="aw-dial"></span>${statuetteSvg(awardForm.statuette, k)}<span class="aw-swatch-cards"><u></u><u></u></span></span><b>${escapeHtml(name)}</b></button>`).join('');
    document.getElementById('aw-statuettes').innerHTML = Object.entries(AWARD_STATUETTES).map(([k, key]) => `<button type="button" class="aw-option aw-${awardForm.style} ${awardForm.statuette === k ? 'active' : ''}" aria-pressed="${awardForm.statuette === k}" onclick="setAwardOption('statuette','${k}')">${statuetteSvg(k, awardForm.style)}<span>${escapeHtml(tStr(key))}</span></button>`).join('');
}
function setAwardOption(field, value) { awardForm[field] = value; renderCeremonyOptions(); renderLookPreview(); }
// Окно «Оформление»: стиль сцены и статуэтку можно менять в любой момент.
function openAwardLook(id) {
    const c = findCeremony(id); if (!c) return;
    awardForm = { id, style: awardStyle(c), statuette: c.statuette, title: c.title };
    openSheet(tStr('awLook'), `<div class="form-card aw-form"><div id="aw-preview"></div><div class="form-group"><label>${escapeHtml(tStr('awStyle'))}</label><div class="aw-options" id="aw-styles"></div></div><div class="form-group"><label>${escapeHtml(tStr('awStatuette'))}</label><div class="aw-options four" id="aw-statuettes"></div></div><button type="button" class="btn-cherry" onclick="saveAwardLook()">${escapeHtml(tStr('relSave'))}</button></div>`);
    renderCeremonyOptions(); renderLookPreview();
}
function renderLookPreview() {
    const box = document.getElementById('aw-preview'); if (!box) return;
    box.innerHTML = `<div class="aw-stage aw-mini aw-${awardForm.style}"><div class="aw-hero"><div class="aw-beams" aria-hidden="true"><i></i><i></i><i></i><i></i></div><div class="aw-dial" aria-hidden="true"></div><div class="aw-trophy">${statuetteSvg(awardForm.statuette, awardForm.style)}</div><h2>${escapeHtml(awardForm.title)}</h2></div></div>`;
}
async function saveAwardLook() {
    const c = findCeremony(awardForm.id); if (!c) return;
    c.style = awardForm.style; c.statuette = awardForm.statuette;
    closeModal(); renderCeremony(); refreshHitViews();
    await saveAwards();
}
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
    if (c) { Object.assign(c, data); syncGigs(c); }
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
    syncGigs({ ...c, lineup: [] }); dropStageBoost((c.lineup || []).map(e => e.id));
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
    const added = makeNomination({ preset, type: AWARD_PRESETS[preset][1] });
    findCeremony().nominations.push(added); openNoms.add(added.id);
    closeModal(); renderCeremony();
    await saveAwards();
}
async function saveNomination() {
    const name = document.getElementById('aw-nom-name').value.trim(); if (!name) return document.getElementById('aw-nom-name').focus();
    const n = nomForm.id && findNomination(nomForm.id);
    if (!n) { const added = makeNomination({ name, type: nomForm.type }); findCeremony().nominations.push(added); openNoms.add(added.id); }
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
    openNoms.add(n.id); closeTagSheet(); renderCeremony();
    await saveAwards();
}
function refreshAwardViews() {
    const banner = document.getElementById('aw-banner-icon');
    if (banner) banner.innerHTML = statuetteSvg('mic', 'gold');
    if (document.getElementById('view-awards').classList.contains('active')) renderAwards();
    if (document.getElementById('view-ceremony').classList.contains('active')) renderCeremony();
}

// ---------- Шоу и лайн-ап ----------
function showPerson(name) { return artists.find(a => a.name.toLowerCase() === String(name).toLowerCase()); }
function personThumb(name) {
    const a = showPerson(name), av = a ? getArtistAvatarFallback(a) : '';
    return `<span class="group-thumb aw-round" ${coverStyle(av)}>${av ? '' : escapeHtml(String(name).charAt(0).toUpperCase())}</span>`;
}
function entryTracks(e) { return e.trackIds.map(id => tracks.find(t => t.id === id)).filter(Boolean); }
function entrySetlist(e) { const names = entryTracks(e).map(t => t.title); return names.length ? `${names.length > 1 ? `${tStr('awMedley')}: ` : ''}${names.join(' + ')}` : ''; }
function sortedLineup(c) { const order = Object.keys(SHOW_SLOTS); return [...(c.lineup || [])].sort((a, b) => order.indexOf(a.slot) - order.indexOf(b.slot)); }

// Каждое выступление в лайн-апе — запись в концертах артиста. Функция приводит концерты в соответствие с лайн-апом.
function syncGigs(c) {
    const wanted = new Map((c.lineup || []).map(e => [`aw-${e.id}`, e]));
    artists.forEach(a => {
        if (a.concerts) a.concerts = a.concerts.filter(g => g.award !== c.id || (wanted.get(g.id) && wanted.get(g.id).artist === a.name));
    });
    wanted.forEach((e, id) => {
        const a = showPerson(e.artist); if (!a) return;
        const gig = { id, award: c.id, city: c.title, venue: [tStr(SHOW_SLOTS[e.slot][0]), entrySetlist(e)].filter(Boolean).join(' • '), date: c.showDate || String(c.year), status: e.done ? 'Прошёл' : 'Предстоящий' };
        const old = (a.concerts || []).find(g => g.id === id);
        if (old) Object.assign(old, gig); else a.concerts = [gig, ...(a.concerts || [])];
    });
}

// Буст после выступления: прибавка к суточным стримам, затухающая за неделю.
function applyStageBoost() {
    const today = dayKey(); let changed = false;
    released(tracks).forEach(t => {
        if (!t.stage) return;
        t.stage.forEach(s => {
            while (s.left > 0 && s.last < today) {
                s.last = nextDayKey(s.last);
                addPlays(t, 'd', Math.max(1, Math.round(s.rate * s.left / STAGE_BOOST_DAYS)), { g: 1 }, s.last);
                s.left--; changed = true;
            }
        });
        t.stage = t.stage.filter(s => s.left > 0);
        if (!t.stage.length) delete t.stage;
    });
    return changed;
}
// Уже начисленные стримы остаются, прекращается только будущая прибавка.
function dropStageBoost(entryIds) {
    const ids = new Set(entryIds);
    tracks.forEach(t => { if (!t.stage) return; t.stage = t.stage.filter(s => !ids.has(s.id)); if (!t.stage.length) delete t.stage; });
}
async function performEntry(ceremonyId, entryId) {
    const c = findCeremony(ceremonyId), e = c && (c.lineup || []).find(x => x.id === entryId); if (!e || e.done) return;
    if (!confirm(`${tStr('awPerformAsk')} (${e.artist})`)) return;
    applyStageBoost();
    let gain = 0;
    released(entryTracks(e)).forEach(t => {
        const daily = periodPlays(t, 'd', chartDay()) || Math.round((Number(t.streams) || 0) / 365);
        const rate = Math.max(1, Math.round(daily * SHOW_SLOTS[e.slot][1]));
        t.stage = [...(t.stage || []), { id: e.id, rate, left: STAGE_BOOST_DAYS, last: dayKey(1) }];
        gain += rate;
    });
    e.done = dayKey(); e.gain = gain;
    applyStageBoost(); syncGigs(c); celebrateAward();
    saveData(); refreshHitViews();
    if (document.getElementById('view-ceremony').classList.contains('active')) renderCeremony();
    await syncCatalogToGitHub();
}

function showTabHtml(c) {
    const lineup = sortedLineup(c);
    const acts = Object.entries(SHOW_SLOTS).map(([slot, [key]]) => {
        const list = lineup.filter(e => e.slot === slot); if (!list.length) return '';
        const rows = list.map((e, i) => `<div class="aw-box aw-act">${personThumb(e.artist)}<button type="button" class="aw-act-name" onclick="openLineupForm(${e.id})"><b>${escapeHtml(e.artist)}</b><small>${escapeHtml(entrySetlist(e) || '—')}</small></button><div class="aw-act-tools">${list.length > 1 ? `<button type="button" class="aw-icon" aria-label="${escapeAttr(tStr('moveUp'))}" ${i === 0 ? 'disabled' : ''} onclick="moveAct(${e.id}, -1)">${uiIcon('up')}</button><button type="button" class="aw-icon" aria-label="${escapeAttr(tStr('moveDown'))}" ${i === list.length - 1 ? 'disabled' : ''} onclick="moveAct(${e.id}, 1)">${uiIcon('down')}</button>` : ''}<button type="button" class="aw-icon" aria-label="${escapeAttr(tStr('awRemove'))}" onclick="removeAct(${e.id})">${uiIcon('trash')}</button></div>${e.done ? `<div class="aw-done">✓ ${escapeHtml(tStr('awPerformed'))}${e.gain ? ` • +${e.gain.toLocaleString()} ${escapeHtml(tStr('perDay'))}` : ''}</div>` : `<button type="button" class="aw-btn aw-perform" onclick="performEntry(${c.id}, ${e.id})">🎤 ${escapeHtml(tStr('awPerform'))}</button>`}</div>`).join('');
        return `<div class="aw-slot aw-slot-${slot}"><div class="aw-badge">${SHOW_BADGES[slot]}</div><small>${escapeHtml(tStr(key))}</small>${rows}</div>`;
    }).join('');
    return `<div class="aw-poster"><small>MMUSIC LIVE • ${c.year}</small><h3>${escapeHtml(c.title)}</h3><label>${escapeHtml(tStr('dateLbl'))}<input type="date" value="${escapeAttr(c.showDate || '')}" onchange="setShowDate(this.value)"></label>${acts || `<div class="aw-box aw-empty">${escapeHtml(tStr('awNoActs'))}</div>`}<button type="button" class="aw-btn primary aw-wide" onclick="openLineupForm()">＋ ${escapeHtml(tStr('awAddAct'))}</button>${lineup.length ? `<small class="aw-hint">${escapeHtml(tStr('awBoostHint'))}</small>` : ''}</div>`;
}
function portraitHtml(name, caption) {
    const a = showPerson(name), av = a ? getArtistAvatarFallback(a) : '';
    return `<figure class="aw-portrait"><span class="aw-photo" ${coverStyle(av)}>${av ? '' : escapeHtml(String(name).charAt(0).toUpperCase())}</span><figcaption><b>${escapeHtml(name)}</b>${caption ? `<small>${escapeHtml(caption)}</small>` : ''}</figcaption></figure>`;
}
function peopleTabHtml(c) {
    const hosts = c.hosts || [], guests = c.guests || [];
    const head = (key, count, kind) => `<div class="aw-head"><h3>${escapeHtml(tStr(key))}${count ? ` <small>${count}</small>` : ''}</h3><button type="button" class="aw-btn" onclick="openPeoplePicker('${kind}')">＋ ${escapeHtml(tStr('awChoose'))}</button></div>`;
    const empty = key => `<div class="aw-box aw-empty">${escapeHtml(tStr(key))}</div>`;
    const hostCards = hosts.map(name => `<div class="aw-box aw-host">${portraitHtml(name, `🎙 ${tStr(showPerson(name) ? 'awHost' : 'awHostInvited')}`)}</div>`).join('');
    const groups = Object.entries(GUEST_STATUSES).map(([status, key]) => {
        const list = guests.filter(g => g.status === status); if (!list.length) return '';
        return `<div class="aw-guest-group">${escapeHtml(tStr(key))} • ${list.length}</div><div class="aw-guests">${list.map(g => portraitHtml(g.name, '')).join('')}</div>`;
    }).join('');
    return `${head('awHosts', hosts.length, 'hosts')}${hosts.length ? `<div class="aw-hosts">${hostCards}</div>` : empty('awNoHosts')}${head('awRedCarpet', guests.length, 'guests')}${guests.length ? `<div class="aw-carpet">${groups}</div>` : empty('awNoGuests')}`;
}
async function setShowDate(value) {
    const c = findCeremony(); if (!c) return;
    c.showDate = value; syncGigs(c); await saveAwards();
}

// ---------- Окно выступления ----------
function openLineupForm(entryId = null) {
    const c = findCeremony(), e = entryId ? c.lineup.find(x => x.id === entryId) : null;
    if (!artists.length) return;
    const names = artists.map(a => a.name).sort((a, b) => a.localeCompare(b));
    lineupForm = { id: entryId, artist: e ? e.artist : names[0], slot: e ? e.slot : (c.lineup || []).length ? 'main' : 'open', selected: new Set(e ? e.trackIds : []) };
    // Исполнителя прошедшего выступления менять нельзя: буст уже начислен.
    const locked = Boolean(e && e.done);
    openSheet(tStr(e ? 'awEditAct' : 'awAddAct'), `<div class="form-card aw-form"><div class="form-group"><label>${escapeHtml(tStr('artistWord'))}</label><select id="aw-act-artist" ${locked ? 'disabled' : ''} onchange="lineupForm.artist=this.value;lineupForm.selected.clear();renderActTracks()">${names.map(n => `<option value="${escapeAttr(n)}" ${n === lineupForm.artist ? 'selected' : ''}>${escapeHtml(n)}</option>`).join('')}</select></div><div class="form-group"><label>${escapeHtml(tStr('awOrder'))}</label><div class="chips-row aw-chips" id="aw-slots"></div></div><div class="form-group"><label id="aw-act-count"></label><div class="drawer-nav pick-list" id="aw-act-tracks"></div></div><button type="button" class="btn-cherry" id="aw-act-save" onclick="saveAct()">${escapeHtml(tStr(e ? 'relSave' : 'createBtn'))}</button></div>`);
    renderActSlots(); renderActTracks(locked);
}
function renderActSlots() { document.getElementById('aw-slots').innerHTML = Object.entries(SHOW_SLOTS).map(([k, [key]]) => segmentButton(lineupForm.slot === k, tStr(key), `lineupForm.slot='${k}';renderActSlots()`)).join(''); }
function renderActTracks(locked = Boolean(document.getElementById('aw-act-artist').disabled)) {
    const list = released(tracks).filter(t => trackInvolvesArtist(t, lineupForm.artist)).sort((a, b) => b.streams - a.streams);
    document.getElementById('aw-act-tracks').innerHTML = list.map(t => { const on = lineupForm.selected.has(t.id), off = locked || (!on && lineupForm.selected.size >= MEDLEY_MAX); return `<label class="pick-row"><span class="group-thumb" ${coverStyle(getCover(t))}></span><span class="pick-text"><b>${escapeHtml(t.title)}</b><small>${t.streams.toLocaleString()} ${escapeHtml(tStr('playsWord'))}</small></span><input type="checkbox" value="${t.id}" ${on ? 'checked' : ''} ${off ? 'disabled' : ''} onchange="toggleActTrack(this)"></label>`; }).join('');
    renderActCount(list.length);
}
function toggleActTrack(box) {
    const id = Number(box.value), scroll = document.getElementById('aw-act-tracks'), top = scroll.scrollTop;
    if (box.checked) lineupForm.selected.add(id); else lineupForm.selected.delete(id);
    renderActTracks(); scroll.scrollTop = top;
}
// Если у артиста есть треки, нужно выбрать хотя бы один.
function renderActCount(available) {
    document.getElementById('aw-act-count').textContent = `${tStr('awSetlist')} • ${lineupForm.selected.size}/${MEDLEY_MAX}`;
    document.getElementById('aw-act-save').disabled = available > 0 && !lineupForm.selected.size;
}
async function saveAct() {
    const c = findCeremony(), f = lineupForm; if (!c) return;
    const data = { artist: f.artist, slot: f.slot, trackIds: [...f.selected] };
    const e = f.id && c.lineup.find(x => x.id === f.id);
    if (e) Object.assign(e, data); else c.lineup = [...(c.lineup || []), { id: awardId(), ...data }];
    syncGigs(c); closeModal(); renderCeremony();
    await saveAwards();
}
async function moveAct(id, delta) {
    const c = findCeremony(), list = sortedLineup(c), i = list.findIndex(e => e.id === id), j = i + delta;
    if (i < 0 || !list[j] || list[j].slot !== list[i].slot) return;
    [list[i], list[j]] = [list[j], list[i]];
    c.lineup = list; renderCeremony(); await saveAwards();
}
async function removeAct(id) {
    const c = findCeremony(), e = c.lineup.find(x => x.id === id);
    if (!e || !confirm(`${tStr('awRemoveAct')} (${e.artist})`)) return;
    c.lineup = c.lineup.filter(x => x.id !== id);
    dropStageBoost([id]); syncGigs(c); renderCeremony();
    await saveAwards();
}

// ---------- Ведущие и гости ----------
function openPeoplePicker(kind) {
    const c = findCeremony(); if (!c) return;
    const selected = new Map(kind === 'hosts' ? (c.hosts || []).map(n => [n, '']) : (c.guests || []).map(g => [g.name, g.status]));
    const names = [...new Set([...selected.keys(), ...artists.map(a => a.name).sort((a, b) => a.localeCompare(b))])];
    peoplePick = { kind, selected, names, query: '' };
    const manual = kind === 'hosts' ? `<div class="aw-manual"><input type="text" id="aw-host-name" maxlength="60" placeholder="${escapeAttr(tStr('awHostName'))}" onkeydown="if(event.key==='Enter'){event.preventDefault();addManualHost()}"><button type="button" class="btn-pill-outline" onclick="addManualHost()">＋</button></div>` : '';
    document.getElementById('tag-sheet').innerHTML = `<div class="sheet-head"><strong>${escapeHtml(tStr(kind === 'hosts' ? 'awHosts' : 'awGuestList'))}</strong><button type="button" class="drawer-close" aria-label="Close" onclick="closeTagSheet()">✕</button></div><input type="search" class="tag-search" placeholder="🔍 ${escapeAttr(tStr('awSearch'))}" oninput="peoplePick.query=this.value;renderPeopleList()">${manual}<div class="tag-scroll" id="aw-people"></div><div class="tag-foot"><div class="tag-count" id="aw-people-count" aria-live="polite"></div><button type="button" class="btn-cherry" onclick="savePeople()">${escapeHtml(tStr('relSave'))}</button></div>`;
    renderPeopleList();
    document.getElementById('tag-backdrop').classList.add('open');
}
function renderPeopleList() {
    const p = peoplePick, q = p.query.trim().toLowerCase(), scroll = document.getElementById('aw-people'), top = scroll.scrollTop;
    scroll.innerHTML = p.names.map((name, i) => {
        if (!name.toLowerCase().includes(q)) return '';
        const on = p.selected.has(name);
        const status = on && p.kind === 'guests' ? `<select class="aw-status" aria-label="${escapeAttr(tStr('statusLbl'))}" onchange="peoplePick.selected.set(peoplePick.names[${i}], this.value)">${Object.entries(GUEST_STATUSES).map(([k, key]) => `<option value="${k}" ${p.selected.get(name) === k ? 'selected' : ''}>${escapeHtml(tStr(key))}</option>`).join('')}</select>` : '';
        return `<div class="aw-person"><label class="tag-row aw-pick-row">${personThumb(name)}<span class="pick-text"><b>${escapeHtml(name)}</b></span><input type="checkbox" ${on ? 'checked' : ''} onchange="togglePerson(${i}, this.checked)"></label>${status}</div>`;
    }).join('') || `<p class="form-hint">${escapeHtml(tagUi('nothing'))}</p>`;
    scroll.scrollTop = top;
    document.getElementById('aw-people-count').textContent = `${tStr('awSelected')}: ${p.selected.size}`;
}
function togglePerson(i, on) {
    const p = peoplePick, name = p.names[i];
    if (on) p.selected.set(name, p.kind === 'guests' ? 'carpet' : ''); else p.selected.delete(name);
    renderPeopleList();
}
function addManualHost() {
    const input = document.getElementById('aw-host-name'), value = input.value.trim(); if (!value) return input.focus();
    const p = peoplePick, name = p.names.find(n => n.toLowerCase() === value.toLowerCase()) || value;
    if (!p.names.includes(name)) p.names.unshift(name);
    p.selected.set(name, ''); input.value = ''; renderPeopleList();
}
async function savePeople() {
    const c = findCeremony(), p = peoplePick; if (!c || !p) return;
    if (p.kind === 'hosts') c.hosts = [...p.selected.keys()];
    else c.guests = [...p.selected].map(([name, status]) => ({ name, status }));
    closeTagSheet(); renderCeremony();
    await saveAwards();
}
