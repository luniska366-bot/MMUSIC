const migrated = migrateStorage();
let tracks = migrated.tracks.map(normalizeTrackReleases);
let artists = sanitizeArtistsList(migrated.artists);
let library = safeJsonParse(localStorage.getItem(KEY_LIBRARY), null) || { likedTracks: [], savedAlbums: [], savedPlaylists: [] };
library.likedTracks = (library.likedTracks || []).map(Number).filter(Boolean);
let historyLog = safeJsonParse(localStorage.getItem(KEY_HISTORY), []);
let customPlaylists = safeJsonParse(localStorage.getItem(KEY_CUSTOM_PLAYLISTS), []);
const sessionLocalAudio = {}, sessionLocalCover = {}, sessionStoryMedia = {}, coverPaletteCache = new Map();
function setSessionLocalAudio(id, file) {
    if (sessionLocalAudio[id] && sessionLocalAudio[id].startsWith('blob:')) URL.revokeObjectURL(sessionLocalAudio[id]);
    sessionLocalAudio[id] = URL.createObjectURL(file);
}
let awards = safeJsonParse(localStorage.getItem(KEY_AWARDS), []);
let currentTrack = null, isPlaying = false, shuffleMode = false, repeatMode = 'off', sessionPlays = 0;
let activeQueueIds = [], activeQueueLabel = 'Top Chart';
let activeArtistName = null, activePlaylistIdx = null, activeReleaseKey = null, activeReleaseBack = 'artist';
let activeArtistTab = 'music', activeArtistShowAllTracks = false, activeArtistShowAllReleases = false, activeReleaseFilter = 'Все', activeConcertFilter = 'Все', activeLibraryTab = 'artists', activeChartFilter = 'all', activeSearchFilter = 'all', pendingLocalTrackId = null;
let npLyricsOpen = false, npTouchStartY = 0, paletteRequestToken = 0;
const audioEl = document.getElementById('real-audio');
const collabState = { newTrack: [], releaseNew: [], trackEdit: [], releaseEdit: [] }, collabOpenPicker = {};
