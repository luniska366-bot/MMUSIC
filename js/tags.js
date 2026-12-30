// Жанры и теги настроения у треков, релизов и артистов.
// Поля genres и moods необязательны: у старых записей их просто нет.
const GENRE_PRESETS = ['Pop', 'Hip-Hop', 'Rock', 'Electronic', 'Indie', 'R&B', 'Soundtrack'];
const MOOD_PRESETS = ['chill', 'night', 'drive', 'sad', 'workout', 'party'];
const TAG_KINDS = [['genres', GENRE_PRESETS, ''], ['moods', MOOD_PRESETS, '#']];
const tagState = {};

// [жанры, настроение, свой жанр, свой тег, подсказка]
const TAG_TEXTS = {
    ru: ['Жанры', 'Настроение и вайб', 'Свой жанр', 'Свой тег', 'через пробел или запятую'],
    en: ['Genres', 'Mood & vibe', 'Custom genre', 'Custom tag', 'separate with space or comma'],
    es: ['Géneros', 'Ánimo y vibra', 'Género propio', 'Etiqueta propia', 'separa con espacio o coma'],
    'pt-BR': ['Gêneros', 'Clima e vibe', 'Gênero próprio', 'Tag própria', 'separe com espaço ou vírgula'],
    'pt-PT': ['Géneros', 'Ambiente e vibe', 'Género próprio', 'Etiqueta própria', 'separe com espaço ou vírgula'],
    fr: ['Genres', 'Ambiance', 'Genre perso', 'Tag perso', 'séparez par un espace ou une virgule'],
    de: ['Genres', 'Stimmung & Vibe', 'Eigenes Genre', 'Eigener Tag', 'mit Leerzeichen oder Komma trennen'],
    it: ['Generi', 'Mood e vibe', 'Genere personale', 'Tag personale', 'separa con spazio o virgola'],
    pl: ['Gatunki', 'Nastrój i klimat', 'Własny gatunek', 'Własny tag', 'oddziel spacją lub przecinkiem'],
    ro: ['Genuri', 'Stare și vibe', 'Gen propriu', 'Etichetă proprie', 'separă cu spațiu sau virgulă'],
    sv: ['Genrer', 'Stämning och vibe', 'Egen genre', 'Egen tagg', 'separera med mellanslag eller komma'],
    nb: ['Sjangre', 'Stemning og vibe', 'Egen sjanger', 'Egen tagg', 'skill med mellomrom eller komma'],
    el: ['Είδη', 'Διάθεση', 'Δικό σας είδος', 'Δική σας ετικέτα', 'χωρίστε με κενό ή κόμμα'],
    uk: ['Жанри', 'Настрій і вайб', 'Свій жанр', 'Свій тег', 'через пробіл або кому'],
    ko: ['장르', '분위기', '직접 입력 장르', '직접 입력 태그', '공백이나 쉼표로 구분'],
    ja: ['ジャンル', 'ムード', 'ジャンルを追加', 'タグを追加', 'スペースかカンマで区切る'],
    nl: ['Genres', 'Sfeer en vibe', 'Eigen genre', 'Eigen tag', 'scheid met spatie of komma'],
    tr: ['Türler', 'Ruh hali', 'Kendi türün', 'Kendi etiketin', 'boşluk veya virgülle ayırın'],
    kk: ['Жанрлар', 'Көңіл-күй', 'Өз жанрың', 'Өз тегің', 'бос орын немесе үтір арқылы'],
    fil: ['Mga genre', 'Mood at vibe', 'Sariling genre', 'Sariling tag', 'paghiwalayin ng space o kuwit'],
    th: ['แนวเพลง', 'อารมณ์เพลง', 'แนวเพลงของคุณ', 'แท็กของคุณ', 'คั่นด้วยเว้นวรรคหรือจุลภาค'],
    bg: ['Жанрове', 'Настроение', 'Свой жанр', 'Свой таг', 'разделяйте с интервал или запетая'],
    hu: ['Műfajok', 'Hangulat', 'Saját műfaj', 'Saját címke', 'szóközzel vagy vesszővel elválasztva'],
    et: ['Žanrid', 'Meeleolu', 'Oma žanr', 'Oma silt', 'eralda tühiku või komaga'],
    zh: ['流派', '心情与氛围', '自定义流派', '自定义标签', '用空格或逗号分隔'],
    fi: ['Tyylilajit', 'Tunnelma', 'Oma tyylilaji', 'Oma tagi', 'erota välilyönnillä tai pilkulla'],
    lv: ['Žanri', 'Noskaņa', 'Savs žanrs', 'Sava birka', 'atdaliet ar atstarpi vai komatu'],
    da: ['Genrer', 'Stemning og vibe', 'Egen genre', 'Eget tag', 'adskil med mellemrum eller komma'],
    ga: ['Seánraí', 'Giúmar', 'Do sheánra féin', 'Do chlib féin', 'deighil le spás nó camóg'],
    ar: ['الأنواع', 'المزاج والأجواء', 'نوع خاص', 'وسم خاص', 'افصل بمسافة أو فاصلة']
};
function tagText(i) { return (TAG_TEXTS[currentLang] || TAG_TEXTS.en)[i]; }

function cleanTags(list, presets) {
    const seen = new Set(), out = [];
    (Array.isArray(list) ? list : []).forEach(raw => {
        let v = String(raw || '').trim().replace(/^#+/, '').slice(0, 24);
        if (!v) return;
        v = presets.find(p => p.toLowerCase() === v.toLowerCase()) || v;
        const k = v.toLowerCase();
        if (!seen.has(k)) { seen.add(k); out.push(v); }
    });
    return out;
}

// Компактные плашки для страниц трека, релиза и артиста.
function renderTagChips(obj) {
    const chips = TAG_KINDS.flatMap(([kind, presets, mark]) => cleanTags(obj && obj[kind], presets).map(v => `<span class="tag-chip ${kind === 'genres' ? 'genre' : 'mood'}" dir="auto">${escapeHtml(mark + v)}</span>`));
    return chips.length ? `<div class="tag-chips">${chips.join('')}</div>` : '';
}

function tagOptionsHtml(scope, kind, presets, mark) {
    const selected = tagState[scope][kind], on = new Set(selected.map(v => v.toLowerCase()));
    return cleanTags([...presets, ...selected], presets).map(v => {
        const active = on.has(v.toLowerCase());
        return `<button type="button" class="chip-btn tag-opt ${active ? 'active' : ''}" aria-pressed="${active}" data-tag="${escapeAttr(v)}" onclick="toggleTag('${scope}','${kind}',this.dataset.tag)">${active ? '✓ ' : ''}${escapeHtml(mark + v)}</button>`;
    }).join('');
}
function tagPickerHtml(scope) {
    return TAG_KINDS.map(([kind, presets, mark], i) => `<div class="form-group tag-picker"><label>${escapeHtml(tagText(i))}</label><div class="tag-options" id="tag-options-${scope}-${kind}">${tagOptionsHtml(scope, kind, presets, mark)}</div><div class="tag-add-row"><input type="text" id="tag-input-${scope}-${kind}" placeholder="${escapeAttr(tagText(2 + i))}…" autocapitalize="off" enterkeyhint="done" oninput="if(/[\\s,;]$/.test(this.value))commitTagInput('${scope}','${kind}')" onkeydown="if(event.key==='Enter'){event.preventDefault();commitTagInput('${scope}','${kind}')}"><button type="button" class="collab-add-btn" aria-label="+" onclick="commitTagInput('${scope}','${kind}')">+</button></div><span class="form-hint">${escapeHtml(tagText(4))}</span></div>`).join('');
}
// Вызывается при открытии формы: берём теги редактируемой записи (или пусто).
function initTagPicker(scope, obj) {
    tagState[scope] = Object.fromEntries(TAG_KINDS.map(([kind, presets]) => [kind, cleanTags(obj && obj[kind], presets)]));
    const host = document.getElementById(`tags-${scope}`);
    if (host) host.innerHTML = tagPickerHtml(scope);
}
function refreshTagOptions(scope, kind) {
    const [, presets, mark] = TAG_KINDS.find(k => k[0] === kind), box = document.getElementById(`tag-options-${scope}-${kind}`);
    if (box) box.innerHTML = tagOptionsHtml(scope, kind, presets, mark);
}
function toggleTag(scope, kind, value) {
    const list = tagState[scope][kind], i = list.findIndex(v => v.toLowerCase() === value.toLowerCase());
    if (i >= 0) list.splice(i, 1); else list.push(value);
    refreshTagOptions(scope, kind);
}
function commitTagInput(scope, kind) {
    const input = document.getElementById(`tag-input-${scope}-${kind}`); if (!input || !tagState[scope]) return;
    const added = input.value.split(/[\s,;，、،]+/).filter(Boolean); if (!added.length) return;
    const presets = TAG_KINDS.find(k => k[0] === kind)[1];
    tagState[scope][kind] = cleanTags([...tagState[scope][kind], ...added], presets);
    input.value = ''; refreshTagOptions(scope, kind);
}
// Записывает выбор из формы в трек, релиз или артиста. Пустые поля не сохраняются.
function applyTags(scope, obj) {
    if (!obj || !tagState[scope]) return obj;
    TAG_KINDS.forEach(([kind]) => {
        commitTagInput(scope, kind); // недобавленный текст в поле тоже сохраняем
        const list = tagState[scope][kind];
        if (list.length) obj[kind] = [...list]; else delete obj[kind];
    });
    return obj;
}
