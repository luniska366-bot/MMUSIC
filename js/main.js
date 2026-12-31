async function addNewTrack() {
    const title = document.getElementById('new-title').value.trim(), artist = document.getElementById('new-artist').value.trim();
    if (!title || !artist) return alert('Title and artist required.');
    const album = document.getElementById('new-album').value.trim() || 'Single', releaseType = document.getElementById('new-release-type').value, year = parseInt(document.getElementById('new-year').value, 10) || 2026;
    const extraNames = (document.getElementById('new-extra-releases')?.value || '').split(',').map(s => s.trim()).filter(Boolean);
    const releaseKeys = [...new Set([`${artist}__${album}`, ...extraNames.map(n => `${artist}__${n}`)])];
    const id = Date.now(), audioUrl = normalizeAudioPath(document.getElementById('new-audio').value), localAudio = document.getElementById('new-local-audio').files[0];
    if (localAudio) setSessionLocalAudio(id, localAudio);
    let coverUrl = document.getElementById('new-cover').value.trim(); const localCover = document.getElementById('new-local-cover').files[0];
    if (localCover) { try { coverUrl = await compressImageToDataUrl(localCover, 720, 0.78); sessionLocalCover[id] = coverUrl; } catch { sessionLocalCover[id] = URL.createObjectURL(localCover); } }
    const streams = Math.max(0, parseInt(document.getElementById('new-streams').value, 10) || 1), lyrics = document.getElementById('new-lyrics').value.trim(), featuredArtists = [...collabState.newTrack];
    tracks.push(applyTags('newTrack', { id, title, artist, featuredArtists, album, releaseKeys, releaseType, year, audioUrl, coverUrl, streams, lyrics }));
    ensureArtist(artist, coverUrl); featuredArtists.forEach(f => ensureArtist(f, ''));
    const newBox = document.getElementById('new-is-new');
    if (newBox.checked) { ensureReleaseRecords(); markNewRelease(findReleaseRecord(`${artist}__${album}`), true); newBox.checked = false; }
    collabState.newTrack = []; collabOpenPicker.newTrack = false;
    saveData(); await syncCatalogToGitHub(); triggerPublishCelebration(); goHome();
}
function closeModal() { document.getElementById('modal-backdrop').classList.remove('open'); }

runSplash();
setupMediaSessionHandlers();
applyTheme(localStorage.getItem(KEY_THEME) || 'light');
applyGlass(localStorage.getItem(KEY_GLASS) || 'on');
applyCherryAccents(localStorage.getItem(KEY_CHERRY) || 'on');
resetNowPlayingPalette();
initCustomUi();
applyHeaderLogo(); applyCelebrateUi(); loadGitHubInputs(); updateHistoryBadge(); applyLanguage(currentLang);
ensureReleaseRecords();
renderVinylShelf(); renderCharts(); renderArtistsGrid();
hydrateFromRepoCatalog().then(() => { runGrowth(); chartsReady = true; updateCharts(); renderSearchResults(); renderVinylShelf(); renderCharts(); renderArtistsGrid(); updateHistoryBadge(); });
setInterval(runGrowth, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) runGrowth(); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
