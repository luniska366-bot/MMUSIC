// Строки версии 0.9.8 (чарты и умный поиск) для всех языков: «Рейтинговый плейлист (Чарт)|По тегам|Динамика мест».
const STRINGS_098_KEYS = ['chartMode', 'byTags', 'chartMoves'];
const STRINGS_098 = {
    ru: 'Рейтинговый плейлист (Чарт)|По тегам|Динамика мест', en: 'Ranked playlist (Chart)|By tags|Position changes',
    es: 'Lista con ranking (Chart)|Por etiquetas|Cambios de posición', 'pt-BR': 'Playlist ranqueada (Chart)|Por tags|Mudanças de posição',
    'pt-PT': 'Playlist com ranking (Tabela)|Por etiquetas|Mudanças de posição', fr: 'Playlist classée (Classement)|Par tags|Évolution des places',
    de: 'Ranking-Playlist (Charts)|Nach Tags|Platzveränderungen', it: 'Playlist in classifica (Chart)|Per tag|Variazioni di posizione',
    pl: 'Playlista rankingowa (Lista przebojów)|Po tagach|Zmiany pozycji', ro: 'Playlist cu clasament (Top)|După etichete|Schimbări de poziție',
    sv: 'Rankad spellista (Topplista)|Efter taggar|Placeringsändringar', nb: 'Rangert spilleliste (Topliste)|Etter tagger|Plassendringer',
    el: 'Λίστα κατάταξης (Chart)|Με ετικέτες|Αλλαγές θέσεων', uk: 'Рейтинговий плейлист (Чарт)|За тегами|Динаміка місць',
    ko: '순위 플레이리스트 (차트)|태그별|순위 변동', ja: 'ランキングプレイリスト（チャート）|タグ別|順位の変動',
    nl: 'Ranglijstplaylist (Chart)|Op tags|Positiewijzigingen', tr: 'Sıralamalı liste (Chart)|Etiketlere göre|Sıra değişimi',
    kk: 'Рейтингтік плейлист (Чарт)|Тегтер бойынша|Орын өзгерісі', fil: 'Ranked na playlist (Chart)|Ayon sa tag|Pagbabago ng puwesto',
    th: 'เพลย์ลิสต์จัดอันดับ (ชาร์ต)|ตามแท็ก|การเปลี่ยนอันดับ', bg: 'Класиран плейлист (Чарт)|По тагове|Промени в позициите',
    hu: 'Rangsorolt lista (Toplista)|Címkék szerint|Helyezésváltozás', et: 'Edetabeliga esitusloend (Tabel)|Siltide järgi|Kohamuutused',
    zh: '排行歌单（榜单）|按标签|排名变化', fi: 'Ranking-soittolista (Lista)|Tunnisteilla|Sijoitusmuutokset',
    lv: 'Reitinga atskaņošanas saraksts (Tops)|Pēc birkām|Vietu izmaiņas', da: 'Rangeret playliste (Hitliste)|Efter tags|Placeringsændringer',
    ga: 'Seinmliosta rangaithe (Cairt)|De réir clibeanna|Athruithe ionaid', ar: 'قائمة تشغيل مرتّبة (تشارت)|حسب الوسوم|تغيّر المراكز'
};
Object.entries(STRINGS_098).forEach(([lang, line]) => line.split('|').forEach((text, i) => { if (I18N[lang]) I18N[lang][STRINGS_098_KEYS[i]] = text; }));
STRINGS_098.en.split('|').forEach((text, i) => { EN_BASE[STRINGS_098_KEYS[i]] = text; });
