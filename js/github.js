function bytesToBase64(bytes) { let bin = ''; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(bin); }
function slugFileName(name = 'file', fallbackExt = '') {
    const parts = String(name).split('.');
    let ext = parts.length > 1 ? '.' + parts.pop().toLowerCase().replace(/[^a-z0-9]/g, '') : '';
    if (!ext && fallbackExt) ext = fallbackExt;
    const base = parts.join('.').toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '') || 'file';
    return `${Date.now()}-${base.slice(0, 32)}${ext}`;
}
function dataUrlToBytes(dataUrl) {
    const m = String(dataUrl || '').match(/^data:([^;]+);base64,(.+)$/); if (!m) return null;
    const raw = atob(m[2]), bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    return { bytes, ext: m[1].includes('png') ? '.png' : m[1].includes('webp') ? '.webp' : '.jpg' };
}
async function githubPutFile(repoPath, base64Content, message) {
    if (!ghConfig.owner || !ghConfig.repo || !ghConfig.token) throw new Error('GitHub Owner/Repo/Token missing.');
    const apiBase = `https://api.github.com/repos/${encodeURIComponent(ghConfig.owner)}/${encodeURIComponent(ghConfig.repo)}/contents/${repoPath}`;
    const headers = { Authorization: `Bearer ${ghConfig.token}`, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' };
    let sha = '';
    const checkRes = await fetch(`${apiBase}?ref=${encodeURIComponent(ghConfig.branch)}`, { headers });
    if (checkRes.ok) { const existing = await checkRes.json(); if (existing && existing.sha) sha = existing.sha; }
    const body = { message, content: base64Content, branch: ghConfig.branch }; if (sha) body.sha = sha;
    const res = await fetch(apiBase, { method: 'PUT', headers, body: JSON.stringify(body) });
    if (!res.ok) { const err = await res.json().catch(() => ({})); throw new Error(err.message || `GitHub HTTP ${res.status}`); }
    return res.json();
}
async function uploadInputToGitHub(fileInputId, targetInputId, statusId, kind) {
    const fileInput = document.getElementById(fileInputId), targetInput = document.getElementById(targetInputId), statusEl = statusId ? document.getElementById(statusId) : null;
    const isMedia = kind === 'audio' || kind === 'story';
    const folder = kind === 'audio' ? 'assets/audio' : kind === 'artist' ? 'assets/artists' : kind === 'story' ? 'assets/stories' : 'assets/covers';
    const file = fileInput && fileInput.files ? fileInput.files[0] : null, currentVal = (targetInput && targetInput.value || '').trim();
    try {
        if (statusEl) statusEl.textContent = '...';
        let bytes, fileName = `${kind}.jpg`, fallbackExt = '.jpg';
        if (file) {
            fileName = file.name;
            if (!isMedia && file.type.startsWith('image/') && file.size > 600_000) { const parsed = dataUrlToBytes(await compressImageToDataUrl(file, 960, 0.82)); bytes = parsed.bytes; fallbackExt = parsed.ext; }
            else bytes = new Uint8Array(await file.arrayBuffer());
        } else if (!isMedia && currentVal.startsWith('data:image/')) {
            const parsed = dataUrlToBytes(currentVal); if (!parsed) throw new Error('Invalid base64.'); bytes = parsed.bytes; fallbackExt = parsed.ext;
        } else throw new Error('Choose a file first.');
        const repoPath = `${folder}/${slugFileName(fileName, fallbackExt)}`;
        await githubPutFile(repoPath, bytesToBase64(bytes), `MMusic v${APP_VERSION}: upload ${repoPath}`);
        if (targetInput) targetInput.value = repoPath;
        if (fileInput) fileInput.value = '';
        if (statusEl) statusEl.textContent = `OK: ${repoPath}`;
        return repoPath;
    } catch (e) { if (statusEl) statusEl.textContent = 'Error'; alert(`GitHub upload failed: ${e.message}`); return ''; }
}
// Картинки, выбранные с телефона, сохраняем отдельными файлами, а не текстом внутри каталога.
async function moveInlineImagesToRepo(node, done) {
    if (!node || typeof node !== 'object') return;
    for (const k of Object.keys(node)) {
        const v = node[k];
        if (typeof v === 'string' && v.startsWith('data:image/')) {
            if (!done.has(v)) {
                const parsed = dataUrlToBytes(v); if (!parsed) continue;
                const digest = await crypto.subtle.digest('SHA-256', parsed.bytes);
                const hex = [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
                const path = `assets/covers/img-${hex}${parsed.ext}`;
                await githubPutFile(path, bytesToBase64(parsed.bytes), `MMusic v${APP_VERSION}: upload ${path}`);
                done.set(v, path);
            }
            node[k] = done.get(v);
        } else await moveInlineImagesToRepo(v, done);
    }
}
async function syncCatalogToGitHub() {
    if (!ghConfig.syncCatalog || !ghConfig.owner || !ghConfig.repo || !ghConfig.token) return;
    try {
        syncPeakRanks();
        const done = new Map();
        for (const part of [tracks, artists, customPlaylists, uiPrefs]) await moveInlineImagesToRepo(part, done);
        if (done.size) saveData();
        const payload = JSON.stringify({ version: APP_VERSION, lang: currentLang, glassMode: document.body.dataset.glass || 'on', cherryAccents: document.body.dataset.cherry || 'on', tracks, artists, library, customPlaylists, awards, tagLibrary: loadTagLibrary(), ui: uiPrefs, charts: JSON.stringify(chartBoards) }, null, 2);
        await githubPutFile('data/catalog.json', bytesToBase64(new TextEncoder().encode(payload)), `MMusic v${APP_VERSION}: sync data/catalog.json`);
    } catch {}
}
