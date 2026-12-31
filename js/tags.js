// Жанры и теги настроения у треков, релизов и артистов.
// Поля genres и moods необязательны: у старых записей их просто нет.
// Свои теги хранятся в общей базе (KEY_TAGS) и доступны во всех окнах выбора.
const GENRE_PRESETS = ['Pop', 'Hip-Hop', 'Rock', 'Electronic', 'Indie', 'R&B', 'Soundtrack'];
const MOOD_PRESETS = ['chill', 'night', 'drive', 'sad', 'workout', 'party'];
const TAG_KINDS = [['genres', GENRE_PRESETS, ''], ['moods', MOOD_PRESETS, '#']];
const tagState = {};

// [жанры, настроение]
const TAG_TEXTS = {
    ru: ['Жанры', 'Настроение и вайб'],
    en: ['Genres', 'Mood & vibe'],
    es: ['Géneros', 'Ánimo y vibra'],
    'pt-BR': ['Gêneros', 'Clima e vibe'],
    'pt-PT': ['Géneros', 'Ambiente e vibe'],
    fr: ['Genres', 'Ambiance'],
    de: ['Genres', 'Stimmung & Vibe'],
    it: ['Generi', 'Mood e vibe'],
    pl: ['Gatunki', 'Nastrój i klimat'],
    ro: ['Genuri', 'Stare și vibe'],
    sv: ['Genrer', 'Stämning och vibe'],
    nb: ['Sjangre', 'Stemning og vibe'],
    el: ['Είδη', 'Διάθεση'],
    uk: ['Жанри', 'Настрій і вайб'],
    ko: ['장르', '분위기'],
    ja: ['ジャンル', 'ムード'],
    nl: ['Genres', 'Sfeer en vibe'],
    tr: ['Türler', 'Ruh hali'],
    kk: ['Жанрлар', 'Көңіл-күй'],
    fil: ['Mga genre', 'Mood at vibe'],
    th: ['แนวเพลง', 'อารมณ์เพลง'],
    bg: ['Жанрове', 'Настроение'],
    hu: ['Műfajok', 'Hangulat'],
    et: ['Žanrid', 'Meeleolu'],
    zh: ['流派', '心情与氛围'],
    fi: ['Tyylilajit', 'Tunnelma'],
    lv: ['Žanri', 'Noskaņa'],
    da: ['Genrer', 'Stemning og vibe'],
    ga: ['Seánraí', 'Giúmar'],
    ar: ['الأنواع', 'المزاج والأجواء']
};
function tagText(i) { return (TAG_TEXTS[currentLang] || TAG_TEXTS.en)[i]; }

const TAG_UI_KEYS = ['choose', 'search', 'newPh', 'add', 'genre', 'tag', 'done', 'build', 'name', 'any', 'all', 'found', 'create', 'popular', 'save', 'saved', 'nothing'];
const TAG_UI = {
    'ru': 'Выбрать жанры и теги|Поиск по тегам|Новый тег или жанр|Добавить|Жанр|Тег|Готово|Собрать плейлист по тегам|Название плейлиста|Любой из выбранных|Все выбранные|Найдено треков|Создать плейлист|Популярные теги|Сохранить как плейлист|Плейлист сохранён|Ничего не найдено',
    'en': 'Choose genres & tags|Search tags|New tag or genre|Add|Genre|Tag|Done|Build a playlist by tags|Playlist name|Any selected|All selected|Tracks found|Create playlist|Popular tags|Save as playlist|Playlist saved|Nothing found',
    'es': 'Elegir géneros y etiquetas|Buscar etiquetas|Nueva etiqueta o género|Añadir|Género|Etiqueta|Listo|Crear playlist por etiquetas|Nombre de la playlist|Cualquiera|Todas|Canciones encontradas|Crear playlist|Etiquetas populares|Guardar como playlist|Playlist guardada|No se encontró nada',
    'pt-BR': 'Escolher gêneros e tags|Buscar tags|Nova tag ou gênero|Adicionar|Gênero|Tag|Pronto|Montar playlist por tags|Nome da playlist|Qualquer uma|Todas|Faixas encontradas|Criar playlist|Tags populares|Salvar como playlist|Playlist salva|Nada encontrado',
    'pt-PT': 'Escolher géneros e etiquetas|Procurar etiquetas|Nova etiqueta ou género|Adicionar|Género|Etiqueta|Concluído|Criar playlist por etiquetas|Nome da playlist|Qualquer uma|Todas|Faixas encontradas|Criar playlist|Etiquetas populares|Guardar como playlist|Playlist guardada|Nada encontrado',
    'fr': 'Choisir genres et tags|Rechercher des tags|Nouveau tag ou genre|Ajouter|Genre|Tag|Terminé|Créer une playlist par tags|Nom de la playlist|Au moins un|Tous|Titres trouvés|Créer la playlist|Tags populaires|Enregistrer en playlist|Playlist enregistrée|Aucun résultat',
    'de': 'Genres und Tags wählen|Tags suchen|Neuer Tag oder Genre|Hinzufügen|Genre|Tag|Fertig|Playlist nach Tags erstellen|Name der Playlist|Beliebiger|Alle|Gefundene Titel|Playlist erstellen|Beliebte Tags|Als Playlist speichern|Playlist gespeichert|Nichts gefunden',
    'it': 'Scegli generi e tag|Cerca tag|Nuovo tag o genere|Aggiungi|Genere|Tag|Fatto|Crea playlist per tag|Nome della playlist|Uno qualsiasi|Tutti|Brani trovati|Crea playlist|Tag popolari|Salva come playlist|Playlist salvata|Nessun risultato',
    'pl': 'Wybierz gatunki i tagi|Szukaj tagów|Nowy tag lub gatunek|Dodaj|Gatunek|Tag|Gotowe|Utwórz playlistę z tagów|Nazwa playlisty|Dowolny|Wszystkie|Znalezione utwory|Utwórz playlistę|Popularne tagi|Zapisz jako playlistę|Playlista zapisana|Nic nie znaleziono',
    'ro': 'Alege genuri și etichete|Caută etichete|Etichetă sau gen nou|Adaugă|Gen|Etichetă|Gata|Creează playlist după etichete|Numele playlistului|Oricare|Toate|Piese găsite|Creează playlist|Etichete populare|Salvează ca playlist|Playlist salvat|Nimic găsit',
    'sv': 'Välj genrer och taggar|Sök taggar|Ny tagg eller genre|Lägg till|Genre|Tagg|Klar|Skapa spellista efter taggar|Spellistans namn|Någon av|Alla valda|Hittade låtar|Skapa spellista|Populära taggar|Spara som spellista|Spellistan sparad|Inget hittades',
    'nb': 'Velg sjangre og tagger|Søk i tagger|Ny tagg eller sjanger|Legg til|Sjanger|Tagg|Ferdig|Lag spilleliste etter tagger|Navn på spillelisten|Hvilken som helst|Alle valgte|Spor funnet|Lag spilleliste|Populære tagger|Lagre som spilleliste|Spillelisten er lagret|Ingenting funnet',
    'el': 'Επιλογή ειδών και ετικετών|Αναζήτηση ετικετών|Νέα ετικέτα ή είδος|Προσθήκη|Είδος|Ετικέτα|Τέλος|Λίστα από ετικέτες|Όνομα λίστας|Οποιαδήποτε|Όλες|Βρέθηκαν κομμάτια|Δημιουργία λίστας|Δημοφιλείς ετικέτες|Αποθήκευση ως λίστα|Η λίστα αποθηκεύτηκε|Δεν βρέθηκε τίποτα',
    'uk': 'Вибрати жанри й теги|Пошук тегів|Новий тег або жанр|Додати|Жанр|Тег|Готово|Зібрати плейлист за тегами|Назва плейлиста|Будь-який із вибраних|Усі вибрані|Знайдено треків|Створити плейлист|Популярні теги|Зберегти як плейлист|Плейлист збережено|Нічого не знайдено',
    'ko': '장르 및 태그 선택|태그 검색|새 태그 또는 장르|추가|장르|태그|완료|태그로 플레이리스트 만들기|플레이리스트 이름|하나라도 일치|모두 일치|찾은 곡|플레이리스트 만들기|인기 태그|플레이리스트로 저장|저장됨|결과 없음',
    'ja': 'ジャンルとタグを選択|タグを検索|新しいタグ・ジャンル|追加|ジャンル|タグ|完了|タグでプレイリスト作成|プレイリスト名|いずれか|すべて|見つかった曲|プレイリストを作成|人気のタグ|プレイリストとして保存|保存しました|見つかりません',
    'nl': 'Genres en tags kiezen|Tags zoeken|Nieuwe tag of genre|Toevoegen|Genre|Tag|Klaar|Afspeellijst maken op tags|Naam van afspeellijst|Een van de keuzes|Alle keuzes|Nummers gevonden|Afspeellijst maken|Populaire tags|Opslaan als afspeellijst|Afspeellijst opgeslagen|Niets gevonden',
    'tr': 'Tür ve etiket seç|Etiket ara|Yeni etiket veya tür|Ekle|Tür|Etiket|Bitti|Etiketlerle liste oluştur|Liste adı|Herhangi biri|Tümü|Bulunan parça|Liste oluştur|Popüler etiketler|Liste olarak kaydet|Liste kaydedildi|Sonuç yok',
    'kk': 'Жанр мен тег таңдау|Тег іздеу|Жаңа тег не жанр|Қосу|Жанр|Тег|Дайын|Тег бойынша плейлист жинау|Плейлист атауы|Кез келгені|Барлығы|Табылған тректер|Плейлист жасау|Танымал тегтер|Плейлист етіп сақтау|Плейлист сақталды|Ештеңе табылмады',
    'fil': 'Pumili ng genre at tag|Maghanap ng tag|Bagong tag o genre|Idagdag|Genre|Tag|Tapos|Gumawa ng playlist ayon sa tag|Pangalan ng playlist|Alinman|Lahat ng napili|Nahanap na kanta|Gumawa ng playlist|Mga sikat na tag|I-save bilang playlist|Na-save ang playlist|Walang nahanap',
    'th': 'เลือกแนวเพลงและแท็ก|ค้นหาแท็ก|แท็กหรือแนวเพลงใหม่|เพิ่ม|แนวเพลง|แท็ก|เสร็จ|สร้างเพลย์ลิสต์จากแท็ก|ชื่อเพลย์ลิสต์|อย่างใดอย่างหนึ่ง|ทั้งหมดที่เลือก|เพลงที่พบ|สร้างเพลย์ลิสต์|แท็กยอดนิยม|บันทึกเป็นเพลย์ลิสต์|บันทึกแล้ว|ไม่พบ',
    'bg': 'Избор на жанрове и тагове|Търсене на тагове|Нов таг или жанр|Добави|Жанр|Таг|Готово|Плейлист по тагове|Име на плейлиста|Който и да е|Всички избрани|Намерени песни|Създай плейлист|Популярни тагове|Запази като плейлист|Плейлистът е запазен|Нищо не е намерено',
    'hu': 'Műfajok és címkék választása|Címkék keresése|Új címke vagy műfaj|Hozzáadás|Műfaj|Címke|Kész|Lista címkék alapján|Lista neve|Bármelyik|Mindegyik|Talált számok|Lista létrehozása|Népszerű címkék|Mentés listaként|Lista elmentve|Nincs találat',
    'et': 'Vali žanrid ja sildid|Otsi silte|Uus silt või žanr|Lisa|Žanr|Silt|Valmis|Koosta esitusloend siltidest|Esitusloendi nimi|Ükskõik milline|Kõik valitud|Leitud lugusid|Loo esitusloend|Populaarsed sildid|Salvesta esitusloendina|Esitusloend salvestatud|Midagi ei leitud',
    'zh': '选择流派和标签|搜索标签|新标签或流派|添加|流派|标签|完成|按标签创建歌单|歌单名称|任一所选|全部所选|找到歌曲|创建歌单|热门标签|保存为歌单|歌单已保存|未找到',
    'fi': 'Valitse tyylilajit ja tagit|Hae tageja|Uusi tagi tai tyylilaji|Lisää|Tyylilaji|Tagi|Valmis|Kokoa soittolista tageilla|Soittolistan nimi|Mikä tahansa|Kaikki valitut|Löydetyt kappaleet|Luo soittolista|Suositut tagit|Tallenna soittolistaksi|Soittolista tallennettu|Ei tuloksia',
    'lv': 'Izvēlēties žanrus un birkas|Meklēt birkas|Jauna birka vai žanrs|Pievienot|Žanrs|Birka|Gatavs|Izveidot sarakstu pēc birkām|Saraksta nosaukums|Jebkura no izvēlētajām|Visas izvēlētās|Atrastas dziesmas|Izveidot sarakstu|Populāras birkas|Saglabāt kā sarakstu|Saraksts saglabāts|Nekas nav atrasts',
    'da': 'Vælg genrer og tags|Søg i tags|Nyt tag eller genre|Tilføj|Genre|Tag|Færdig|Lav playliste efter tags|Navn på playlisten|En af de valgte|Alle valgte|Numre fundet|Lav playliste|Populære tags|Gem som playliste|Playlisten er gemt|Intet fundet',
    'ga': 'Roghnaigh seánraí agus clibeanna|Cuardaigh clibeanna|Clib nó seánra nua|Cuir leis|Seánra|Clib|Déanta|Cruthaigh seinmliosta de réir clibeanna|Ainm an tseinmliosta|Ceann ar bith|Gach ceann|Rianta aimsithe|Cruthaigh seinmliosta|Clibeanna coitianta|Sábháil mar sheinmliosta|Seinmliosta sábháilte|Faic aimsithe',
    'ar': 'اختيار الأنواع والوسوم|ابحث في الوسوم|وسم أو نوع جديد|إضافة|نوع|وسم|تم|إنشاء قائمة حسب الوسوم|اسم القائمة|أي من المحدد|كل المحدد|المقاطع الموجودة|إنشاء القائمة|وسوم رائجة|حفظ كقائمة تشغيل|تم حفظ القائمة|لا توجد نتائج'
};
function tagUi(key) { return (TAG_UI[currentLang] || TAG_UI.en).split('|')[TAG_UI_KEYS.indexOf(key)]; }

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

// ---------- Общая база тегов ----------
function loadTagLibrary() {
    const saved = safeJsonParse(localStorage.getItem(KEY_TAGS), null) || {};
    return Object.fromEntries(TAG_KINDS.map(([kind, presets]) => [kind, cleanTags(saved[kind], presets)]));
}
// Только пополняется: так теги из каталога и с этого устройства объединяются без потерь.
function mergeTagLibrary(extra) {
    if (!extra) return;
    const lib = loadTagLibrary();
    TAG_KINDS.forEach(([kind, presets]) => { lib[kind] = cleanTags([...lib[kind], ...cleanTags(extra[kind], presets)], presets); });
    try { localStorage.setItem(KEY_TAGS, JSON.stringify(lib)); } catch {}
}
// Всё, что можно выбрать: готовые, созданные и уже проставленные где-либо.
function allTags(kind) {
    const presets = TAG_KINDS.find(k => k[0] === kind)[1];
    const used = [...tracks, ...artists, ...artists.flatMap(a => a.releases || []), ...customPlaylists].flatMap(x => (x && x[kind]) || []);
    return cleanTags([...presets, ...loadTagLibrary()[kind], ...used], presets);
}
function tagMark(kind) { return kind === 'genres' ? '' : '#'; }
function emptySelection() { return { genres: [], moods: [] }; }
function copySelection(obj) { return Object.fromEntries(TAG_KINDS.map(([kind, presets]) => [kind, cleanTags(obj && obj[kind], presets)])); }
function selectionCount(sel) { return sel.genres.length + sel.moods.length; }
function selectionLabel(sel) { return TAG_KINDS.flatMap(([kind]) => sel[kind].map(v => tagMark(kind) + v)).join(' · '); }

// ---------- Поле в формах ----------
function tagFieldHtml(scope) {
    const chips = renderTagChips(tagState[scope]);
    return `<div class="form-group tag-field"><label>${escapeHtml(`${tagText(0)} · ${tagText(1)}`)}</label>${chips}<button type="button" class="btn-pill-outline tag-open-btn" onclick="openTagSheet('${scope}')">＋ ${escapeHtml(tagUi('choose'))}</button></div>`;
}
function refreshTagField(scope) { const host = document.getElementById(`tags-${scope}`); if (host) host.innerHTML = tagFieldHtml(scope); }
// Вызывается при открытии формы: берём теги редактируемой записи (или пусто).
function initTagPicker(scope, obj) { tagState[scope] = copySelection(obj); refreshTagField(scope); }
// Записывает выбор из формы в трек, релиз, артиста или плейлист. Пустые поля не сохраняются.
function applyTags(scope, obj) {
    if (!obj || !tagState[scope]) return obj;
    TAG_KINDS.forEach(([kind]) => { if (tagState[scope][kind].length) obj[kind] = [...tagState[scope][kind]]; else delete obj[kind]; });
    return obj;
}

// ---------- Окно выбора ----------
// scope задан — выбор для формы; builder задан — сборка плейлиста.
let tagSheet = null;
function sheetSelection() { return tagSheet.builder ? tagSheet.builder : tagState[tagSheet.scope]; }
function openTagSheet(scope) { showTagSheet({ scope, builder: null, query: '', newKind: 'moods' }); }
function openSmartBuilder(pid = null) {
    const pl = pid ? customPlaylists.find(p => p.id === pid) : null;
    const builder = { ...copySelection(pl && pl.smart), pid: pl ? pl.id : null, title: pl ? pl.title : '', onHome: Boolean(pl && pl.onHome), cover: pl ? pl.coverUrl || '' : '', mode: (pl && pl.smart.mode) || 'any' };
    showTagSheet({ scope: null, builder, query: '', newKind: 'moods' });
}
function showTagSheet(state) {
    tagSheet = state;
    const b = state.builder, title = b ? tagUi('build') : tagUi('choose');
    const builderHtml = b ? `<div class="form-group"><label>${escapeHtml(tagUi('name'))}</label><input type="text" id="smart-title" value="${escapeAttr(b.title)}" oninput="tagSheet.builder.title=this.value"></div><div class="form-group"><label>${escapeHtml(tStr('coverLbl'))}</label><input type="text" id="smart-cover" value="${escapeAttr(b.cover)}"><input type="file" id="smart-cover-file" accept="image/*"><div class="upload-row"><button type="button" class="btn-pill-outline" onclick="uploadInputToGitHub('smart-cover-file','smart-cover','smart-cover-status','cover')">⬆ GitHub</button><span class="upload-status" id="smart-cover-status"></span></div></div><div class="tag-segment" id="smart-mode"></div>${homeSwitchHtml('smart-home', b.onHome)}${chartFieldHtml(b.pid ? customChartKey(b.pid) : '', 'smart')}` : '';
    const foot = b ? `<div class="tag-count" id="smart-count" aria-live="polite"></div><button type="button" class="btn-cherry" id="smart-create" onclick="saveSmartPlaylist()">${escapeHtml(b.pid ? tStr('relSave') : tagUi('create'))}</button>`
        : `<button type="button" class="btn-cherry" onclick="closeTagSheet()">${escapeHtml(tagUi('done'))}</button>`;
    document.getElementById('tag-sheet').innerHTML = `<div class="sheet-head"><strong>${escapeHtml(title)}</strong><button type="button" class="drawer-close" aria-label="Close" onclick="closeTagSheet()">✕</button></div><input type="search" class="tag-search" placeholder="🔍 ${escapeAttr(tagUi('search'))}" oninput="tagSheet.query=this.value;renderTagSheetList()"><div class="tag-scroll">${builderHtml}<div class="tag-new" ${state.scope === 'search' ? 'hidden' : ''}><input type="text" id="tag-new-input" maxlength="80" autocapitalize="off" enterkeyhint="done" placeholder="${escapeAttr(tagUi('newPh'))}" onkeydown="if(event.key==='Enter'){event.preventDefault();createTag()}"><div class="tag-new-row"><span id="tag-new-kind" class="tag-segment"></span><button type="button" class="btn-pill-outline" onclick="createTag()">＋ ${escapeHtml(tagUi('add'))}</button></div></div><div id="tag-list"></div></div><div class="tag-foot">${foot}</div>`;
    renderTagNewKind(); renderTagSheetList(); renderSmartState();
    document.getElementById('tag-backdrop').classList.add('open');
}
function closeTagSheet() {
    document.getElementById('tag-backdrop').classList.remove('open');
    if (tagSheet && tagSheet.scope) refreshTagField(tagSheet.scope);
    if (tagSheet && tagSheet.scope === 'search') renderSearchResults();
    tagSheet = null;
}
function segmentButton(active, label, onclick) { return `<button type="button" class="chip-btn ${active ? 'active' : ''}" aria-pressed="${active}" onclick="${onclick}">${escapeHtml(label)}</button>`; }
function renderTagNewKind() {
    document.getElementById('tag-new-kind').innerHTML = segmentButton(tagSheet.newKind === 'genres', tagUi('genre'), "setNewTagKind('genres')") + segmentButton(tagSheet.newKind === 'moods', tagUi('tag'), "setNewTagKind('moods')");
}
function setNewTagKind(kind) { tagSheet.newKind = kind; renderTagNewKind(); }
function renderTagSheetList() {
    const sel = sheetSelection(), q = tagSheet.query.trim().toLowerCase().replace(/^#/, '');
    const html = TAG_KINDS.map(([kind], i) => {
        const on = new Set(sel[kind].map(v => v.toLowerCase()));
        const rows = allTags(kind).filter(v => v.toLowerCase().includes(q)).map(v => `<label class="tag-row"><input type="checkbox" data-kind="${kind}" data-tag="${escapeAttr(v)}" ${on.has(v.toLowerCase()) ? 'checked' : ''} onchange="toggleSheetTag(this)"><span dir="auto">${escapeHtml(tagMark(kind) + v)}</span></label>`).join('');
        return rows ? `<div class="set-group">${escapeHtml(tagText(i))}</div><div class="tag-grid">${rows}</div>` : '';
    }).join('');
    document.getElementById('tag-list').innerHTML = html || `<p class="form-hint">${escapeHtml(tagUi('nothing'))}</p>`;
}
function toggleSheetTag(box) {
    const list = sheetSelection()[box.dataset.kind], v = box.dataset.tag, i = list.findIndex(x => x.toLowerCase() === v.toLowerCase());
    if (i >= 0) list.splice(i, 1);
    if (box.checked) list.push(v);
    renderSmartState();
}
// Новые теги сразу попадают в общую базу и отмечаются галочкой. Можно несколько через пробел или запятую.
function createTag() {
    const input = document.getElementById('tag-new-input'), kind = tagSheet.newKind;
    const added = input.value.split(/[\s,;，、،]+/).filter(Boolean); if (!added.length) return input.focus();
    const presets = TAG_KINDS.find(k => k[0] === kind)[1], known = allTags(kind);
    const values = cleanTags(added, presets).map(v => known.find(k => k.toLowerCase() === v.toLowerCase()) || v);
    mergeTagLibrary({ [kind]: values });
    const sel = sheetSelection(); sel[kind] = cleanTags([...sel[kind], ...values], presets);
    input.value = ''; tagSheet.query = ''; document.querySelector('#tag-sheet .tag-search').value = '';
    renderTagSheetList(); renderSmartState();
    const first = [...document.querySelectorAll('#tag-list input')].find(b => b.dataset.kind === kind && b.dataset.tag === values[0]);
    if (first) first.closest('.tag-row').scrollIntoView({ block: 'nearest' });
}

// ---------- Подбор треков ----------
// Теги трека складываются из его собственных, тегов его альбомов и артиста.
function trackTagSets(t, releases) {
    const artist = artists.find(a => a.name.toLowerCase() === String(t.artist || '').toLowerCase());
    const sources = [t, artist, ...getTrackReleaseKeys(t).map(k => releases.get(k))];
    return Object.fromEntries(TAG_KINDS.map(([kind]) => [kind, new Set(sources.flatMap(s => (s && Array.isArray(s[kind]) ? s[kind] : [])).map(v => String(v).toLowerCase()))]));
}
function releaseRecords() { return new Map(artists.flatMap(a => (a.releases || []).map(r => [`${a.name}__${r.title}`, r]))); }
function matchTracks(sel, mode = 'any') {
    const wanted = TAG_KINDS.flatMap(([kind]) => (sel[kind] || []).map(v => [kind, v.toLowerCase()]));
    if (!wanted.length) return [];
    const releases = releaseRecords();
    return released(tracks).filter(t => { const sets = trackTagSets(t, releases), has = ([kind, v]) => sets[kind].has(v); return mode === 'all' ? wanted.every(has) : wanted.some(has); })
        .sort((a, b) => b.streams - a.streams);
}
// Умные плейлисты пересобираются при каждом сохранении и показе медиатеки.
function refreshSmartPlaylists() {
    customPlaylists.forEach(pl => { if (pl.smart) pl.trackIds = matchTracks(pl.smart, pl.smart.mode).map(t => t.id); });
}

function renderSmartState() {
    const b = tagSheet && tagSheet.builder; if (!b) return;
    document.getElementById('smart-mode').innerHTML = segmentButton(b.mode === 'any', tagUi('any'), "setSmartMode('any')") + segmentButton(b.mode === 'all', tagUi('all'), "setSmartMode('all')");
    document.getElementById('smart-count').textContent = `${tagUi('found')}: ${matchTracks(b, b.mode).length}`;
    document.getElementById('smart-create').disabled = !selectionCount(b);
}
function setSmartMode(mode) { tagSheet.builder.mode = mode; renderSmartState(); }
function makeSmartPlaylist(title, coverUrl, sel, mode) {
    const pl = { id: Date.now(), title, coverUrl, trackIds: [], smart: { ...copySelection(sel), mode } };
    customPlaylists.unshift(pl); return pl;
}
async function saveSmartPlaylist() {
    const b = tagSheet && tagSheet.builder; if (!b || !selectionCount(b)) return;
    const button = document.getElementById('smart-create'); button.disabled = true;
    let cover = document.getElementById('smart-cover').value.trim(); const file = document.getElementById('smart-cover-file').files[0];
    if (file) { try { cover = await compressImageToDataUrl(file, 480, 0.8); } catch {} }
    const title = b.title.trim() || selectionLabel(b).slice(0, 60), existing = b.pid && customPlaylists.find(p => p.id === b.pid);
    if (existing) Object.assign(existing, { title, coverUrl: cover, smart: { ...copySelection(b), mode: b.mode } });
    const saved = existing || makeSmartPlaylist(title, cover, b, b.mode);
    setPlaylistOnHome(saved, document.getElementById('smart-home').checked);
    applyChartField(customChartKey(saved.id), 'smart');
    saveData(); renderEditorial(); closeTagSheet(); activeLibraryTab = 'playlists'; showView('library'); setLibraryTab('playlists');
    await syncCatalogToGitHub();
}

// ---------- Лента популярных тегов и подборка ----------
let activeMix = null;
function popularTags(limit = 14) {
    const releases = releaseRecords(), count = new Map();
    tracks.forEach(t => { const sets = trackTagSets(t, releases); TAG_KINDS.forEach(([kind]) => sets[kind].forEach(v => count.set(`${kind}:${v}`, (count.get(`${kind}:${v}`) || 0) + 1))); });
    const names = Object.fromEntries(TAG_KINDS.map(([kind]) => [kind, new Map(allTags(kind).map(v => [v.toLowerCase(), v]))]));
    return [...count].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([key, n]) => { const i = key.indexOf(':'), kind = key.slice(0, i), v = key.slice(i + 1); return { kind, value: names[kind].get(v) || v, count: n }; });
}
function renderTagFeed() {
    const box = document.getElementById('tag-feed'); if (!box) return;
    const list = popularTags();
    box.innerHTML = list.length ? `<div class="section-header"><h2 class="editorial-heading">${escapeHtml(tagUi('popular'))}</h2></div><div class="chips-row">${list.map(x => `<button type="button" class="chip-btn tag-feed-btn" data-kind="${x.kind}" data-tag="${escapeAttr(x.value)}" onclick="openTagMix(this.dataset.kind,this.dataset.tag)">${escapeHtml(tagMark(x.kind) + x.value)} <small>${x.count}</small></button>`).join('')}</div>` : '';
}
function openTagMix(kind, value) { activeMix = { kind, value }; renderTagMix(); showView('tagmix'); }
function mixSelection() { return { ...emptySelection(), [activeMix.kind]: [activeMix.value] }; }
function savedMix() {
    const key = activeMix.value.toLowerCase();
    return customPlaylists.find(p => p.smart && selectionCount(copySelection(p.smart)) === 1 && (p.smart[activeMix.kind] || []).some(v => v.toLowerCase() === key));
}
function renderTagMix() {
    const wrap = document.getElementById('tagmix-content'); if (!wrap || !activeMix) return;
    const list = matchTracks(mixSelection()), ids = JSON.stringify(list.map(t => t.id)), name = tagMark(activeMix.kind) + activeMix.value, label = escapeAttr(jsStringLiteral(name)), saved = savedMix();
    const hero = mediaHeroHtml(list.map(getCover).find(Boolean) || '', '🎵', escapeHtml(tagText(activeMix.kind === 'genres' ? 0 : 1)), escapeHtml(name), `${list.length} ${escapeHtml(tStr('relTracks'))}`, '');
    const playRow = list.length ? `<div class="media-play-row"><button class="media-play" onclick="playTrack(${list[0].id}, ${ids}, ${label})">${uiIcon('play')}<span>${escapeHtml(tStr('playLbl'))}</span></button><button class="media-shuffle" aria-label="Shuffle" onclick="playTrack(${list[Math.floor(Math.random() * list.length)].id}, ${ids}, ${label})">${SHUFFLE_SVG}</button></div>` : '';
    const save = `<button type="button" class="btn-pill-outline tag-save-btn" ${saved ? 'disabled' : ''} onclick="saveTagMix()">${saved ? `✓ ${escapeHtml(tagUi('saved'))}` : `＋ ${escapeHtml(tagUi('save'))}`}</button>`;
    const rows = list.map((t, i) => { const cov = getCover(t); return `<div class="group-row"><span class="group-num">${i + 1}</span><div class="group-thumb" style="${cov ? `background-image:url('${escapeAttr(cov)}')` : ''}">${cov ? '' : '🍷'}</div><div class="track-info" onclick="playTrack(${t.id}, ${ids}, ${label})"><div class="track-title">${escapeHtml(t.title)}${hitBadge(t)}</div><div class="track-sub">${renderTrackArtistsHtml(t)} • ${t.streams.toLocaleString()}</div></div><button class="more-btn" aria-label="Menu" onclick="openTrackPage(${t.id})">⋯</button></div>`; }).join('');
    wrap.innerHTML = `${hero}${playRow}${save}${list.length ? `<div class="group-card">${rows}</div>` : ''}`;
}
async function saveTagMix() {
    if (!activeMix || savedMix()) return;
    makeSmartPlaylist(tagMark(activeMix.kind) + activeMix.value, '', mixSelection(), 'any');
    saveData(); renderTagMix(); await syncCatalogToGitHub();
}
