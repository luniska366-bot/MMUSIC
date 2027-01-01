const APP_VERSION = '1.0';
const KEY_TRACKS = 'mmusic_tracks';
const KEY_ARTISTS = 'mmusic_artists';
const KEY_LIBRARY = 'mmusic_library_v1';
const KEY_THEME = 'mmusic_theme';
const KEY_GLASS = 'mmusic_glass_v1';
const KEY_CHERRY = 'mmusic_cherry_accents_v1';
const KEY_LANG = 'mmusic_lang_v1';
const KEY_HISTORY = 'mmusic_history_v1';
const KEY_CUSTOM_PLAYLISTS = 'mmusic_custom_playlists_v1';
const KEY_UI = 'mmusic_ui_v1';
const KEY_ACCENT = 'mmusic_accent_v1';
const KEY_UI_STYLE = 'mmusic_ui_style_v1';
const KEY_HIDDEN = 'mmusic_hidden_buttons_v1';
const KEY_SNOW = 'mmusic_snow_v1';
const XMAS_THEME_NAME = 'Christmas · New Year 2026';
const AUTUMN_THEME_NAME = 'Autumn 2026';
const SUMMER_THEME_NAME = 'Summer 2026';
const VALENTINE_THEME_NAME = 'Valentine 2026';
const KEY_AWARDS = 'mmusic_awards_v1';
const KEY_TAGS = 'mmusic_tag_library_v1';
const KEY_GH = 'mmusic_github_cfg_v1';
const SUPPORTED_LANGS = ['ru', 'en', 'es', 'pt-BR', 'pt-PT', 'fr', 'de', 'it', 'pl', 'ro', 'sv', 'nb', 'el', 'uk', 'ko', 'ja', 'nl', 'tr', 'kk', 'fil', 'th', 'bg', 'hu', 'et', 'zh', 'fi', 'lv', 'da', 'ga', 'ar'];

function escapeHtml(s = '') { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
function escapeAttr(s = '') { return escapeHtml(s); }
function safeJsonParse(raw, fallback) { if (!raw) return fallback; try { return JSON.parse(raw); } catch { return fallback; } }
