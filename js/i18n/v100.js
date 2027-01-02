// Строки v1.0: «Музыкальные премии». Полный перевод — RU и EN, на остальных языках основные названия.
const STRINGS_100_KEYS = ['awards', 'awardsSub', 'awNew', 'awEdit', 'awDelete', 'awDeleteAsk', 'awEmpty', 'awYear', 'awName', 'awStyle', 'awStatuette', 'awStyleGold', 'awStyleNeon', 'awStyleCrystal', 'awStyleRock', 'awStMic', 'awStStar', 'awStCup', 'awStDisc', 'awCopyFrom', 'awNoCopy', 'awNoms', 'awNomCount', 'awNoNoms', 'awAddNom', 'awEditNom', 'awRemoveNom', 'awNomName', 'awNomType', 'awTemplates', 'awTypeAsk', 'awCatArtist', 'awCatSong', 'awCatAlbum', 'awCatNew', 'awCatPop', 'awPick', 'awSearch', 'awSelected', 'awRange'];
const STRINGS_100_SHORT = ['awards', 'awNew', 'awNoms', 'awPick', 'awCatArtist', 'awCatSong', 'awCatAlbum', 'awCatNew', 'awCatPop'];
const STRINGS_100 = {
    ru: 'Музыкальные премии|Церемонии, номинации и номинанты|Новая премия|Изменить|Удалить|Удалить премию|Пока нет ни одной церемонии. Создайте первую.|Год|Название церемонии|Стиль церемонии|Статуэтка|Золотой люкс|Неоновый поп|Хрустальный минимализм|Огненный рок|Золотой микрофон|Статуэтка-звезда|Кубок|Платиновая пластинка|Перенести номинации из|Не переносить|Номинации|Номинаций|Номинаций пока нет|Добавить номинацию|Изменить номинацию|Убрать номинацию|Название номинации|Кого номинируем|Шаблоны|Тип изменится, и выбранные номинанты будут сняты. Продолжить?|Артист года|Песня года|Альбом года|Лучший новичок|Лучший поп-артист|Выбрать номинантов|Поиск|Выбрано|нужно от 2 до 10',
    en: 'Music Awards|Ceremonies, categories and nominees|New awards|Edit|Delete|Delete awards|No ceremonies yet. Create the first one.|Year|Ceremony name|Ceremony style|Statuette|Gold Luxe|Neon Pop|Crystal Minimal|Fire Rock|Golden Microphone|Star Statuette|Cup|Platinum Record|Copy categories from|Do not copy|Categories|Categories|No categories yet|Add category|Edit category|Remove category|Category name|Who is nominated|Templates|The type will change and selected nominees will be cleared. Continue?|Artist of the Year|Song of the Year|Album of the Year|Best New Artist|Best Pop Artist|Choose nominees|Search|Selected|pick 2 to 10'
};
const STRINGS_100_OTHER = {
    'es': 'Premios musicales|Nuevos premios|Categorías|Elegir nominados|Artista del año|Canción del año|Álbum del año|Mejor artista nuevo|Mejor artista pop',
    'pt-BR': 'Prêmios musicais|Nova premiação|Categorias|Escolher indicados|Artista do ano|Música do ano|Álbum do ano|Artista revelação|Melhor artista pop',
    'pt-PT': 'Prémios musicais|Nova cerimónia|Categorias|Escolher nomeados|Artista do ano|Canção do ano|Álbum do ano|Artista revelação|Melhor artista pop',
    'fr': 'Prix musicaux|Nouvelle cérémonie|Catégories|Choisir les nommés|Artiste de l’année|Chanson de l’année|Album de l’année|Révélation de l’année|Meilleur artiste pop',
    'de': 'Musikpreise|Neue Verleihung|Kategorien|Nominierte wählen|Künstler des Jahres|Song des Jahres|Album des Jahres|Bester Newcomer|Bester Pop-Act',
    'it': 'Premi musicali|Nuovi premi|Categorie|Scegli i candidati|Artista dell’anno|Canzone dell’anno|Album dell’anno|Miglior esordiente|Miglior artista pop',
    'pl': 'Nagrody muzyczne|Nowa gala|Kategorie|Wybierz nominowanych|Artysta roku|Piosenka roku|Album roku|Debiut roku|Najlepszy artysta pop',
    'ro': 'Premii muzicale|Gală nouă|Categorii|Alege nominalizații|Artistul anului|Piesa anului|Albumul anului|Cel mai bun debutant|Cel mai bun artist pop',
    'sv': 'Musikpriser|Ny gala|Kategorier|Välj nominerade|Årets artist|Årets låt|Årets album|Årets nykomling|Bästa popartist',
    'nb': 'Musikkpriser|Ny prisutdeling|Kategorier|Velg nominerte|Årets artist|Årets låt|Årets album|Årets nykommer|Beste popartist',
    'el': 'Μουσικά βραβεία|Νέα τελετή|Κατηγορίες|Επιλογή υποψηφίων|Καλλιτέχνης της χρονιάς|Τραγούδι της χρονιάς|Άλμπουμ της χρονιάς|Καλύτερος νέος καλλιτέχνης|Καλύτερος ποπ καλλιτέχνης',
    'uk': 'Музичні премії|Нова премія|Номінації|Вибрати номінантів|Артист року|Пісня року|Альбом року|Найкращий новачок|Найкращий поп-артист',
    'ko': '음악 시상식|새 시상식|부문|후보 선택|올해의 아티스트|올해의 노래|올해의 앨범|신인상|최우수 팝 아티스트',
    'ja': '音楽賞|新しい授賞式|部門|ノミネートを選ぶ|年間最優秀アーティスト|年間最優秀楽曲|年間最優秀アルバム|最優秀新人|最優秀ポップアーティスト',
    'nl': 'Muziekprijzen|Nieuwe uitreiking|Categorieën|Genomineerden kiezen|Artiest van het jaar|Nummer van het jaar|Album van het jaar|Beste nieuwkomer|Beste popartiest',
    'tr': 'Müzik ödülleri|Yeni ödül töreni|Kategoriler|Adayları seç|Yılın sanatçısı|Yılın şarkısı|Yılın albümü|En iyi çıkış|En iyi pop sanatçısı',
    'kk': 'Музыкалық сыйлықтар|Жаңа сыйлық|Номинациялар|Үміткерлерді таңдау|Жыл әртісі|Жыл әні|Жыл альбомы|Үздік жаңа есім|Үздік поп-әртіс',
    'fil': 'Mga parangal sa musika|Bagong parangal|Mga kategorya|Pumili ng nominado|Artist ng taon|Kanta ng taon|Album ng taon|Pinakamahusay na baguhan|Pinakamahusay na pop artist',
    'th': 'รางวัลดนตรี|งานประกาศรางวัลใหม่|สาขารางวัล|เลือกผู้เข้าชิง|ศิลปินแห่งปี|เพลงแห่งปี|อัลบั้มแห่งปี|ศิลปินหน้าใหม่ยอดเยี่ยม|ศิลปินป๊อปยอดเยี่ยม',
    'bg': 'Музикални награди|Нова церемония|Категории|Избери номинирани|Изпълнител на годината|Песен на годината|Албум на годината|Най-добър дебют|Най-добър поп изпълнител',
    'hu': 'Zenei díjak|Új díjátadó|Kategóriák|Jelöltek kiválasztása|Az év előadója|Az év dala|Az év albuma|Az év felfedezettje|A legjobb popelőadó',
    'et': 'Muusikaauhinnad|Uus gala|Kategooriad|Vali nominendid|Aasta artist|Aasta lugu|Aasta album|Parim uustulnuk|Parim popartist',
    'zh': '音乐大奖|新颁奖典礼|奖项|选择提名者|年度歌手|年度歌曲|年度专辑|最佳新人|最佳流行歌手',
    'fi': 'Musiikkipalkinnot|Uusi gaala|Kategoriat|Valitse ehdokkaat|Vuoden artisti|Vuoden kappale|Vuoden albumi|Vuoden tulokas|Paras popartisti',
    'lv': 'Mūzikas balvas|Jauna ceremonija|Nominācijas|Izvēlēties nominantus|Gada mākslinieks|Gada dziesma|Gada albums|Labākais debitants|Labākais popmākslinieks',
    'da': 'Musikpriser|Nyt prisshow|Kategorier|Vælg nominerede|Årets kunstner|Årets sang|Årets album|Årets nye navn|Bedste popkunstner',
    'ga': 'Gradaim cheoil|Searmanas nua|Catagóirí|Roghnaigh ainmnithe|Ealaíontóir na bliana|Amhrán na bliana|Albam na bliana|An núíosach is fearr|An t-ealaíontóir pop is fearr',
    'ar': 'جوائز الموسيقى|حفل جوائز جديد|الفئات|اختيار المرشحين|فنان العام|أغنية العام|ألبوم العام|أفضل فنان جديد|أفضل فنان بوب'
};
Object.keys(I18N).forEach(lang => {
    const full = STRINGS_100[lang] || (lang === 'ru' ? STRINGS_100.ru : STRINGS_100.en);
    full.split('|').forEach((text, i) => { I18N[lang][STRINGS_100_KEYS[i]] = text; });
    (STRINGS_100_OTHER[lang] || '').split('|').filter(Boolean).forEach((text, i) => { I18N[lang][STRINGS_100_SHORT[i]] = text; });
});
Object.assign(EN_BASE, Object.fromEntries(STRINGS_100.en.split('|').map((text, i) => [STRINGS_100_KEYS[i], text])));

// Шаг 2: победители и итоги.
(() => {
    const keys = ['awWinner', 'awMakeWinner', 'awAuto', 'awAutoAll', 'awAutoHint', 'awIntrigue', 'awPeek', 'awHide', 'awPublish', 'awPublishAsk', 'awNoWinner', 'awNeedWinner', 'awPublished', 'awUnpublish', 'awUnpublishAsk', 'awArchive', 'awHonors', 'awWins', 'awAllNoms'], short = ['awWinner', 'awMakeWinner', 'awPublish', 'awHonors'];
    const full = {
        ru: 'Победитель|Сделать победителем|Определить по стримам и чартам|Определить всех без победителя|Расчёт без случайности: 70% — стримы за всё время, 30% — пик в чарте.|Интрига: прятать победителей под спойлер|Интрига — нажмите, чтобы подсмотреть|Снова спрятать|Опубликовать итоги премии|Опубликовать итоги? Победители и номинанты будут зафиксированы в архиве.|Номинаций без победителя|Сначала выберите хотя бы одного победителя.|Итоги опубликованы|Вернуть в черновик|Убрать итоги из архива и профилей артистов, чтобы изменить их?|Архив итогов|Награды и премии|Победы|Все номинации',
        en: 'Winner|Make winner|Pick by streams and charts|Pick all remaining winners|No randomness: 70% all-time streams, 30% chart peak.|Suspense: hide winners behind a spoiler|Suspense — tap to peek|Hide again|Publish results|Publish the results? Winners and nominees will be locked in the archive.|Categories without a winner|Pick at least one winner first.|Results published|Back to draft|Remove these results from the archive and artist profiles to edit them?|Results archive|Awards & honors|Wins|All nominations'
    };
    const other = {
        'es': 'Ganador|Elegir ganador|Publicar resultados|Premios y honores',
        'pt-BR': 'Vencedor|Definir vencedor|Publicar resultados|Prêmios e honrarias',
        'pt-PT': 'Vencedor|Definir vencedor|Publicar resultados|Prémios e distinções',
        'fr': 'Lauréat|Désigner lauréat|Publier les résultats|Prix et récompenses',
        'de': 'Gewinner|Zum Gewinner küren|Ergebnisse veröffentlichen|Auszeichnungen',
        'it': 'Vincitore|Scegli vincitore|Pubblica i risultati|Premi e riconoscimenti',
        'pl': 'Zwycięzca|Wybierz zwycięzcę|Opublikuj wyniki|Nagrody i wyróżnienia',
        'ro': 'Câștigător|Alege câștigător|Publică rezultatele|Premii și distincții',
        'sv': 'Vinnare|Utse vinnare|Publicera resultat|Priser och utmärkelser',
        'nb': 'Vinner|Kår vinner|Publiser resultater|Priser og utmerkelser',
        'el': 'Νικητής|Ανάδειξη νικητή|Δημοσίευση αποτελεσμάτων|Βραβεία και διακρίσεις',
        'uk': 'Переможець|Зробити переможцем|Опублікувати підсумки|Нагороди та премії',
        'ko': '수상|수상자로 선정|결과 발표|수상 내역',
        'ja': '受賞|受賞者にする|結果を発表|受賞歴',
        'nl': 'Winnaar|Winnaar maken|Uitslag publiceren|Prijzen en onderscheidingen',
        'tr': 'Kazanan|Kazanan yap|Sonuçları yayınla|Ödüller',
        'kk': 'Жеңімпаз|Жеңімпаз ету|Қорытындыны жариялау|Марапаттар мен сыйлықтар',
        'fil': 'Nagwagi|Gawing nagwagi|I-publish ang resulta|Mga parangal',
        'th': 'ผู้ชนะ|ตั้งเป็นผู้ชนะ|ประกาศผลรางวัล|รางวัลและเกียรติยศ',
        'bg': 'Победител|Направи победител|Публикувай резултатите|Награди и отличия',
        'hu': 'Győztes|Legyen győztes|Eredmények közzététele|Díjak és elismerések',
        'et': 'Võitja|Määra võitjaks|Avalda tulemused|Auhinnad ja tunnustused',
        'zh': '获奖者|设为获奖者|公布结果|奖项与荣誉',
        'fi': 'Voittaja|Valitse voittajaksi|Julkaise tulokset|Palkinnot ja kunniamaininnat',
        'lv': 'Uzvarētājs|Noteikt uzvarētāju|Publicēt rezultātus|Balvas un apbalvojumi',
        'da': 'Vinder|Kår vinder|Offentliggør resultater|Priser og hædersbevisninger',
        'ga': 'Buaiteoir|Déan buaiteoir|Foilsigh na torthaí|Gradaim agus onóracha',
        'ar': 'الفائز|اختياره فائزًا|نشر النتائج|الجوائز والتكريمات'
    };
    const put = (target, names, text) => text.split('|').forEach((v, i) => { target[names[i]] = v; });
    put(EN_BASE, keys, full.en);
    Object.keys(I18N).forEach(lang => {
        put(I18N[lang], keys, lang === 'ru' ? full.ru : full.en);
        if (other[lang]) put(I18N[lang], short, other[lang]);
    });
})();

// Шаг 3: шоу-программа, новые статуэтки и стили.
(() => {
    const keys = ['awLook', 'awStyleMidnight', 'awStyleEmerald', 'awStyleVelvet', 'awStyleCosmic', 'awStyleRose', 'awStNote', 'awStClock', 'awStHourglass', 'awStGramophone', 'awStWingsGold', 'awStWingsSilver', 'awStDiamond', 'awStBolt', 'awStFlame', 'awShow', 'awLineup', 'awAddAct', 'awEditAct', 'awNoActs', 'awSlotOpen', 'awSlotMain', 'awSlotHead', 'awOrder', 'awSetlist', 'awMedley', 'awPerform', 'awPerformAsk', 'awPerformed', 'awBoostHint', 'awRemove', 'awRemoveAct', 'awPerformances', 'awHosts', 'awHost', 'awHostInvited', 'awHostName', 'awNoHosts', 'awGuests', 'awGuestList', 'awNoGuests', 'awChoose', 'awGuestVip', 'awGuestPresenter', 'awGuestCarpet'], short = ['awShow', 'awHosts', 'awGuests'];
    const full = {
        ru: 'Оформление|Midnight Clock / Вневременная классика|Изумрудный Голливуд|Рубиновый бархат|Космический неон|Розовое золото|Музыкальная нота|Классические часы|Песочные часы|Граммофон|Золотые крылья|Серебряные крылья|Бриллиант|Молния|Пламя|Шоу и Лайн-ап|Лайн-ап|Выступление|Изменить выступление|Пока никто не выступает.|Открытие шоу|Основной блок|Хедлайнер закрытия|Порядок выхода|Что исполняет|Попурри|Выступление состоялось|Отметить выступление как состоявшееся? Треки получат буст.|Выступление состоялось|После выступления треки неделю получают прибавку к суточным стримам, она постепенно затухает.|Убрать|Убрать из лайн-апа? Концерт тоже удалится из профиля.|Выступления|Ведущие премии|Ведущий|Приглашённый ведущий|Имя приглашённого ведущего|Ведущие пока не выбраны.|Гости|Список гостей (VIP / Красная дорожка)|Гостей пока нет.|Выбрать|VIP-ложа|Вручает награду|Гость дорожки',
        en: 'Look|Midnight Clock / Timeless Classic|Emerald Hollywood|Ruby Velvet|Cosmic Neon|Rose Gold|Music Note|Classic Clock|Hourglass|Gramophone|Golden Wings|Silver Wings|Diamond|Lightning|Flame|Show & Line-up|Line-up|Performance|Edit performance|No performers yet.|Show opener|Main block|Closing headliner|Running order|Setlist|Medley|Mark as performed|Mark this performance as done? The tracks will get a boost.|Performed|After a performance the tracks gain extra daily streams for a week, fading out.|Remove|Remove from the line-up? The concert leaves the profile too.|Performances|Hosts|Host|Guest host|Guest host name|No hosts yet.|Guests|Guest list (VIP / Red carpet)|No guests yet.|Choose|VIP box|Award presenter|Red carpet guest'
    };
    const other = {
        'es': 'Show y cartel|Presentadores|Invitados',
        'pt-BR': 'Show e line-up|Apresentadores|Convidados',
        'pt-PT': 'Espetáculo e cartaz|Apresentadores|Convidados',
        'fr': 'Show et programmation|Présentateurs|Invités',
        'de': 'Show & Line-up|Moderation|Gäste',
        'it': 'Show e scaletta|Conduttori|Ospiti',
        'pl': 'Show i line-up|Prowadzący|Goście',
        'ro': 'Show și line-up|Prezentatori|Invitați',
        'sv': 'Show och line-up|Programledare|Gäster',
        'nb': 'Show og line-up|Programledere|Gjester',
        'el': 'Σόου και πρόγραμμα|Παρουσιαστές|Καλεσμένοι',
        'uk': 'Шоу та лайн-ап|Ведучі|Гості',
        'ko': '쇼 & 라인업|진행자|게스트',
        'ja': 'ショー＆出演者|司会|ゲスト',
        'nl': 'Show & line-up|Presentatoren|Gasten',
        'tr': 'Şov ve sahne sırası|Sunucular|Konuklar',
        'kk': 'Шоу және лайн-ап|Жүргізушілер|Қонақтар',
        'fil': 'Show at line-up|Mga host|Mga panauhin',
        'th': 'โชว์และไลน์อัป|พิธีกร|แขกรับเชิญ',
        'bg': 'Шоу и лайнъп|Водещи|Гости',
        'hu': 'Műsor és fellépők|Műsorvezetők|Vendégek',
        'et': 'Show ja esinejad|Õhtujuhid|Külalised',
        'zh': '演出与阵容|主持人|嘉宾',
        'fi': 'Show ja esiintyjät|Juontajat|Vieraat',
        'lv': 'Šovs un izpildītāji|Vadītāji|Viesi',
        'da': 'Show og line-up|Værter|Gæster',
        'ga': 'Seó agus clár|Láithreoirí|Aíonna',
        'ar': 'العرض والفقرات|المقدمون|الضيوف'
    };
    const put = (target, names, text) => text.split('|').forEach((v, i) => { target[names[i]] = v; });
    put(EN_BASE, keys, full.en);
    Object.keys(I18N).forEach(lang => {
        put(I18N[lang], keys, lang === 'ru' ? full.ru : full.en);
        if (other[lang]) put(I18N[lang], short, other[lang]);
    });
})();

// Новый экран премии: вкладки и шапка. Полный перевод — RU и EN.
(() => {
    const keys = ['awTabNoms', 'awTabPeople', 'awLineupArtists', 'awTheme', 'awRedCarpet'];
    const full = { ru: 'Номинации и Итоги|Ведущие и Гости|Артисты лайн-апа|Тема|Красная дорожка', en: 'Nominations & Results|Hosts & Guests|Line-up artists|Theme|Red carpet' };
    const put = (target, text) => text.split('|').forEach((v, i) => { target[keys[i]] = v; });
    put(EN_BASE, full.en);
    Object.keys(I18N).forEach(lang => put(I18N[lang], lang === 'ru' ? full.ru : full.en));
})();
