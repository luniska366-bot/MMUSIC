const I18N = {};
for (const lang of SUPPORTED_LANGS) {
    const base = lang === 'ru' ? RU_BASE : EN_BASE;
    I18N[lang] = { ...base, ...(LANG_OVERRIDES[lang] || {}) };
}

function localizeReleaseType(tp) {
    const d = I18N[currentLang] || EN_BASE;
    const map = { 'Сингл': d.relSingle, 'Альбом': d.relAlbum, 'Мини-альбом': d.relEp, 'OST / Саундтрек': d.relOst, 'Сборник': d.relComp };
    return map[tp] || tp || d.relSingle;
}
