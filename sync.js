/* Private cross-device sync through a GitHub Gist.
   The token is stored only in this browser's localStorage, never in the repository.
   Sync is three-way: local data, the last synced snapshot and the remote Gist.
   Each record carries an update timestamp; deletions are carried as tombstones. */

const SYNC = {
  tokenKey: 'folio-sync-token',
  gistKey: 'folio-sync-gist',
  stateKey: 'folio-sync-state',
  deviceKey: 'folio-device-id',
  description: 'Folio private sync',
  file: 'folio.json',
  status: 'off',
  lastSync: 0,
  busy: false,
  queued: false,
  error: ''
};

let syncStore = (() => {
  try { return { base: null, deleted: { cards: {}, words: {} }, levelTime: 0, ...JSON.parse(localStorage.getItem(SYNC.stateKey) || '{}') }; }
  catch { return { base: null, deleted: { cards: {}, words: {} }, levelTime: 0 }; }
})();
syncStore.deleted ??= { cards: {}, words: {} };
syncStore.deleted.cards ??= {};
syncStore.deleted.words ??= {};
const clone = x => JSON.parse(JSON.stringify(x));
const syncToken = () => localStorage.getItem(SYNC.tokenKey) || '';
const syncConnected = () => !!syncToken();
const deviceId = () => {
  let id = localStorage.getItem(SYNC.deviceKey);
  if (!id) { id = (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)); localStorage.setItem(SYNC.deviceKey, id); }
  return id;
};
const saveSyncStore = () => localStorage.setItem(SYNC.stateKey, JSON.stringify(syncStore));
const syncWordKey = w => String(w || '').trim().toLowerCase()
  .replace(/^something do little to something$/, 'something does little to + verb');
const cardSyncKey = card => syncWordKey(card.syncName || card.w);
const withoutTime = x => { const { u, ...rest } = x || {}; return JSON.stringify(rest); };

function payloadFrom(data, deleted, levelTime, savedAt = Date.now()) {
  return { app: 'folio', version: 1, savedAt, deviceId: deviceId(), db: clone(data), deleted: clone(deleted), levelTime };
}

async function gistAPI(path, options = {}) {
  const response = await fetch('https://api.github.com' + path, {
    ...options,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: 'Bearer ' + syncToken(),
      'X-GitHub-Api-Version': '2022-11-28',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {})
    },
    signal: AbortSignal.timeout(15000)
  });
  const text = await response.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = null; }
  if (!response.ok) {
    const detail = [data?.message, ...(Array.isArray(data?.errors) ? data.errors : []).map(e => typeof e === 'string' ? e : e?.message || e?.code || JSON.stringify(e))].filter(Boolean).join(' — ');
    const error = new Error(response.status === 401 ? 'GitHub rejected the token. Check that it is valid and has the gist scope.'
      : response.status === 403 ? 'GitHub refused the request. Check the token’s gist permission or try again later.'
      : response.status === 404 ? 'The sync Gist was not found.'
      : response.status === 412 ? 'The Gist changed on another device. Syncing again.'
      : `GitHub sync failed (${response.status})${detail ? `: ${detail}` : '.'}`);
    error.status = response.status;
    throw error;
  }
  return { data, etag: response.headers.get('ETag') || '' };
}

async function findGist() {
  const stored = localStorage.getItem(SYNC.gistKey);
  if (stored) {
    try { return (await gistAPI('/gists/' + stored)).data; } catch (e) { if (e.status !== 404) throw e; }
  }
  const { data } = await gistAPI('/gists?per_page=100');
  return data.find(g => g.description === SYNC.description) || null;
}

async function fetchRemote() {
  const gist = await findGist();
  if (!gist) return null;
  localStorage.setItem(SYNC.gistKey, gist.id);
  const { data, etag } = await gistAPI('/gists/' + gist.id);
  if (data.public) throw new Error('Sync stopped. Choose a secret Gist to protect your drafts.');
  const file = data.files[SYNC.file];
  let payload = null;
  if (file) {
    let text = file.content;
    if (file.truncated && file.raw_url) text = await (await fetch(file.raw_url)).text();
    try { payload = JSON.parse(text); } catch { payload = null; }
  }
  if (!payload?.db) throw new Error('Could not read folio.json. Sync stopped to protect existing data.');
  // Only strong entity tags support If-Match.
  return { id: gist.id, etag: etag.startsWith('W/') ? '' : etag, payload };
}

/* Merge local changes with remote changes since the last common snapshot. */
function mergeVocabEdits(...sources) {
  const result = Object.create(null);
  for (const source of sources) for (const [key, edit] of Object.entries(source || {})) {
    if (typeof edit?.w !== 'string' || !Number.isFinite(edit.at)) continue;
    const old = result[key];
    if (!old) { result[key] = edit; continue; }
    const merged = {...old,at:Math.max(old.at,edit.at),times:{}};
    for (const field of ['w','a','fa','e','eFa']) {
      const a = old.times?.[field] ?? old.at, b = edit.times?.[field] ?? edit.at;
      if (b > a || (b === a && edit[field] > old[field])) merged[field] = edit[field];
      merged.times[field] = Math.max(a,b);
    }
    result[key] = merged;
  }
  return result;
}

// A rename, a Leitner answer and pausing a card are independent changes.
function mergeCard(chosen, local, remote, base) {
  const result = {...chosen};
  for (const [clock,fields] of [
    ['reviewedAt',['b','d']],
    ['membershipAt',['paused']],
    ['textAt',['vocabId','syncName','w','q','a','fa','e','eFa','edited','ipa','ipaTried','source','machineTranslated']]
  ]) {
    const newer = (local[clock] || 0) > (remote[clock] || 0) ? local : remote;
    let source = newer;
    if ((local[clock] || 0) === (remote[clock] || 0)) {
      const changed = row => fields.some(k => JSON.stringify(row[k]) !== JSON.stringify(base?.[k]));
      source = changed(local) === changed(remote) ? chosen : changed(local) ? local : remote;
    }
    if (source === chosen) continue;
    for (const k of [clock,...fields]) {
      if (k in source) result[k] = source[k];
      else delete result[k];
    }
  }
  return result;
}

// Old daily totals are a shared baseline. New reviews increment one device only.
function recordReview(day) {
  const counts = day.reviewCounts ??= { legacy:day.reviews || 0 };
  const id = deviceId();
  counts[id] = (counts[id] || 0) + 1;
  day.reviews = Object.values(counts).reduce((a,b) => a+b,0);
}

function mergePayload(base, remote, localData, firstSync) {
  const now = Date.now();
  const baseDb = base?.db || { cards: [], words: [], days: {} };
  const remoteDb = remote?.db || null;
  const remoteDeleted = remote?.deleted || { cards: {}, words: {} };
  const mergedDeleted = { cards: {}, words: {} };
  const merged = { level: localData.level, cards: [], words: [], days: {} };

  for (const type of ['cards', 'words']) {
    const itemKey = type === 'cards' ? cardSyncKey : x => syncWordKey(x.w);
    const localItems = localData[type] || [];
    const baseItems = new Map((baseDb[type] || []).map(x => [itemKey(x), x]));
    const localMap = new Map(localItems.map(x => [itemKey(x), x]));
    const remoteMap = new Map((remoteDb?.[type] || []).map(x => [itemKey(x), x]));
    const keys = new Set([...baseItems.keys(), ...localMap.keys(), ...remoteMap.keys(), ...Object.keys(syncStore.deleted[type]), ...Object.keys(remoteDeleted[type] || {})]);
    for (const key of keys) {
      const b = baseItems.get(key), l0 = localMap.get(key), r0 = remoteMap.get(key);
      let l = l0 ? { ...l0 } : null, r = r0 ? { ...r0 } : null;
      const localChanged = !!l && (!b || withoutTime(l) !== withoutTime(b));
      const remoteChanged = !!r && (!b || withoutTime(r) !== withoutTime(b));
      if (l && localChanged) l.u = now;
      else if (l) l.u = l.u || b?.u || 0;
      if (r) r.u = r.u || b?.u || remote?.savedAt || 0;

      // A local deletion only counts after this device has completed one sync.
      if (!l && b && !firstSync) syncStore.deleted[type][key] = syncStore.deleted[type][key] || now;
      const localDel = syncStore.deleted[type][key] || 0;
      const remoteDel = remoteDeleted[type]?.[key] || 0;
      let chosen = null;
      if (l && r) chosen = localChanged && !remoteChanged ? l : !localChanged && remoteChanged ? r : (l.u >= r.u ? l : r);
      else if (l) chosen = remoteDel > l.u && !localChanged ? null : l;
      else if (r) chosen = localDel >= r.u ? null : r;

      if (chosen && chosen.u >= Math.max(localDel, remoteDel)) {
        delete syncStore.deleted[type][key];
        const added = [l, r, b].map(item => item?.addedAt).filter(t => t > 0);
        if (added.length) chosen.addedAt = Math.min(...added);
        if (type === 'cards' && l && r) chosen = mergeCard(chosen,l,r,b);
        merged[type].push(chosen);
      } else {
        const time = Math.max(localDel, remoteDel);
        if (time) mergedDeleted[type][key] = time;
        if (remoteDel && !localDel) syncStore.deleted[type][key] = remoteDel;
      }
    }
  }

  // Practice days are additive: completed skills are a union, reviews use per-device counters.
  const dayKeys = new Set([...Object.keys(baseDb.days || {}), ...Object.keys(localData.days || {}), ...Object.keys(remoteDb?.days || {})]);
  for (const key of dayKeys) {
    const b = baseDb.days?.[key], l = localData.days?.[key], r = remoteDb?.days?.[key];
    const localChanged = !!l && JSON.stringify(l) !== JSON.stringify(b);
    const remoteChanged = !!r && JSON.stringify(r) !== JSON.stringify(b);
    let day = localChanged && !remoteChanged ? l : !localChanged && remoteChanged ? r : null;
    if (!day && l && r) {
      const localNewer = (l.u || 0) >= (r.u || 0);
      day = {
        done: [...new Set([...(r.done || []), ...(l.done || [])])],
        reviews: Math.max(l.reviews || 0, r.reviews || 0),
        notes: localNewer ? { ...(r.notes || {}), ...(l.notes || {}) } : { ...(l.notes || {}), ...(r.notes || {}) },
        u: Math.max(l.u || 0, r.u || 0)
      };
    } else day ||= l || r || b;
    if (!day) continue;
    day = {...day};
    if (l?.reviewCounts || r?.reviewCounts) {
      const counts = {};
      for (const row of [l,r]) {
        for (const [id,n] of Object.entries(row?.reviewCounts || {legacy:row?.reviews || 0}))
          counts[id] = Math.max(counts[id] || 0,n);
      }
      day.reviewCounts = Object.fromEntries(Object.entries(counts).sort());
      day.reviews = Object.values(counts).reduce((a,b) => a+b,0);
    }
    if (localChanged) day.u = now;
    day = { done: [], reviews: 0, notes: {}, ...day };
    merged.days[key] = day;
  }

  // Level is last-write-wins using the time it changed.
  if (localData.level !== baseDb.level) syncStore.levelTime = now;
  if ((remote?.levelTime || 0) > syncStore.levelTime && remoteDb?.level) merged.level = remoteDb.level;
  merged.writing = mergeWriting(firstSync ? {} : baseDb.writing, localData.writing, remoteDb?.writing);
  merged.vocabEdits = mergeVocabEdits(baseDb.vocabEdits,remoteDb?.vocabEdits,localData.vocabEdits);
  merged.reviewStatus = mergeReviewStatus(baseDb.reviewStatus, remoteDb?.reviewStatus, localData.reviewStatus);
  for (const card of merged.cards) {
    if (!['Word','Expression'].includes(card.q)) continue;
    const edit = merged.vocabEdits[card.vocabId || cardSyncKey(card)];
    if (!edit) continue;
    const {w,a,fa,e,eFa,at} = edit;
    if (w !== card.w) Object.assign(card,{syncName:card.syncName || card.w,ipa:'',ipaTried:false});
    Object.assign(card,{w,a:a || fa,fa,e,eFa,textAt:at,edited:true,source:null,machineTranslated:false,
      q:w.includes(' ') ? 'Expression':'Word'});
  }
  importPastReviews(merged);
  repairVocabulary(merged);
  return payloadFrom(merged, mergedDeleted, Math.max(syncStore.levelTime, remote?.levelTime || 0), now);
}

function samePayload(a, b) {
  if (!a || !b) return false;
  return JSON.stringify({ ...a, savedAt: 0, deviceId: '' }) === JSON.stringify({ ...b, savedAt: 0, deviceId: '' });
}

function updateSyncUI() {
  const el = $('sync-state');
  if (el) el.textContent = SYNC.error || (SYNC.busy ? 'Syncing…' : SYNC.lastSync ? `Synced ${new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(SYNC.lastSync)}` : syncConnected() ? 'Not synced yet' : 'Sync is off');
  const writing = $('writing-sync-state');
  if (writing) writing.textContent = !syncConnected() ? 'Saved on this device · Sync is off'
    : SYNC.error || (SYNC.busy ? 'Syncing…' : queueSync.timer || SYNC.queued ? 'Waiting to sync…'
    : SYNC.lastSync ? 'Synced at ' + new Date(SYNC.lastSync).toLocaleTimeString() : 'Waiting to sync…');
  const status = $('sync-status');
  if (status) status.textContent = SYNC.error || (SYNC.busy ? 'Syncing…' : SYNC.lastSync ? `Last synced ${new Date(SYNC.lastSync).toLocaleString('en-GB')}` : syncConnected() ? 'Connected, not synced yet.' : '');
}

function queueSync() {
  if (!syncConnected()) return;
  clearTimeout(queueSync.timer);
  queueSync.timer = setTimeout(() => { queueSync.timer = null; syncNow(); }, 1600);
  updateSyncUI();
}

async function syncNow({ manual = false } = {}) {
  if (!syncConnected()) return;
  if (SYNC.busy) { SYNC.queued = true; return; }
  SYNC.busy = true;
  SYNC.error = '';
  updateSyncUI();
  try {
    let remote = await fetchRemote();
    const firstSync = !syncStore.base;
    const base = syncStore.base || remote?.payload || null;
    let beforeUpload = clone(db);
    const merged = mergePayload(base, remote?.payload || null, db, firstSync);
    let id = remote?.id;
    if (!remote || !samePayload(merged, remote.payload)) {
      const body = JSON.stringify({ description: SYNC.description, public: false, files: { [SYNC.file]: { content: JSON.stringify(merged, null, 2) } } });
      try {
        const result = id
          ? await gistAPI('/gists/' + id, { method: 'PATCH', headers: remote.etag ? { 'If-Match': remote.etag } : {}, body })
          : await gistAPI('/gists', { method: 'POST', body });
        id = result.data.id;
      } catch (e) {
        if (e.status === 412) {
          // Another device wrote between our read and write: fetch and merge once more.
          remote = await fetchRemote();
          beforeUpload = clone(db);
          const retry = mergePayload(syncStore.base || remote?.payload || null, remote?.payload || null, db, !syncStore.base);
          const result = await gistAPI('/gists/' + remote.id, { method: 'PATCH', headers: remote.etag ? { 'If-Match': remote.etag } : {}, body: JSON.stringify({ files: { [SYNC.file]: { content: JSON.stringify(retry, null, 2) } } }) });
          Object.assign(merged, retry);
          id = result.data.id;
        } else throw e;
      }
    }
    localStorage.setItem(SYNC.gistKey, id);
    // Preserve edits made while the upload was in flight. The sync base must
    // remain the exact snapshot sent to GitHub until the next upload.
    const writing = mergeWriting(beforeUpload.writing || {}, db.writing, merged.db.writing);
    if (JSON.stringify(writing) !== JSON.stringify(merged.db.writing)) SYNC.queued = true;
    const changed = ['cards','words','vocabEdits','reviewStatus','days'].some(k =>
      JSON.stringify(beforeUpload[k]) !== JSON.stringify(db[k]));
    if (changed) SYNC.queued = true;
    const latest = changed ? mergePayload({ ...merged, db:beforeUpload },merged,db,false).db : merged.db;
    db = { ...latest, writing };
    localStorage.setItem('folio1', JSON.stringify(db)); // no save(), so this does not queue another sync
    syncStore.base = clone(merged);
    syncStore.levelTime = merged.levelTime;
    saveSyncStore();
    SYNC.lastSync = Date.now();
    SYNC.error = '';
    refreshWriting();
    if (manual) toast('Synced with your secret GitHub Gist');
    if (!$('modal').open) {
      if (tab === 1 && $('query')) { searchLibrary(pageOffset); refreshCounts(); }
      else if (tab !== 1) show(tab, false);
    }
  } catch (e) {
    SYNC.error = e.message || 'Sync failed. Check your connection and try again.';
    if (manual) toast(SYNC.error);
  } finally {
    SYNC.busy = false;
    updateSyncUI();
    if (SYNC.queued) { SYNC.queued = false; queueSync(); }
  }
}

async function connectSync(token, button) {
  token = token.trim();
  if (!token) { $('sync-status').textContent = 'Paste a GitHub token first.'; return; }
  button.disabled = true;
  button.textContent = 'Connecting…';
  const previous = syncToken();
  localStorage.setItem(SYNC.tokenKey, token);
  SYNC.error = '';
  try {
    await gistAPI('/user');
    await findGist();
    await syncNow({ manual: true });
    if (SYNC.error) throw new Error(SYNC.error);
    syncDialog();
  } catch (e) {
    if (!previous) localStorage.removeItem(SYNC.tokenKey); else localStorage.setItem(SYNC.tokenKey, previous);
    $('sync-status').textContent = e.message;
  } finally {
    button.disabled = false;
    button.textContent = 'Connect sync';
  }
}

function disconnectSync() {
  for (const key of [SYNC.tokenKey, SYNC.gistKey, SYNC.stateKey]) localStorage.removeItem(key);
  syncStore = { base: null, deleted: { cards: {}, words: {} }, levelTime: 0 };
  SYNC.lastSync = 0;
  SYNC.error = '';
  toast('Sync disconnected on this device. Your Gist and local data are unchanged.');
  syncDialog();
}

function syncDialog() {
  const connected = syncConnected(), gist = localStorage.getItem(SYNC.gistKey);
  pop('Sync', `<div class="dialog-body form sync-panel">
    ${connected ? `
      <p class="body">Your words, cards, history, writing drafts and exercise progress sync automatically through a secret GitHub Gist. Anyone with its link can read it, including previous revisions.</p>
      <div class="actions">
        <button type="button" class="btn btn-primary" onclick="syncNow({manual:true})">${svg('cloud')}Sync now</button>
        ${gist ? `<a class="btn btn-quiet" href="https://gist.github.com/${gist}" target="_blank" rel="noopener">Open secret Gist ${icon('external', 'icon-sm')}</a>` : ''}
        <button type="button" class="btn btn-danger" onclick="disconnectSync()">Disconnect this device</button>
      </div>` : `
      <p class="body">Folio saves data in each browser. Connect a secret GitHub Gist (readable by anyone with its link) to keep your words, cards, history, writing drafts and exercise progress in sync on every device.</p>
      <ol class="sync-help">
        <li><a href="https://github.com/settings/tokens/new?scopes=gist&description=Folio%20sync" target="_blank" rel="noopener">Create a GitHub token with only the gist scope</a>.</li>
        <li>Paste it here on each device. It stays in that browser and is never added to the Folio repository.</li>
      </ol>
      <label class="field"><span>GitHub token (gist scope only)</span><input class="input" id="sync-token" type="password" autocomplete="off" spellcheck="false" placeholder="Paste your token…"></label>
      <div class="actions"><button type="button" class="btn btn-primary" onclick="connectSync($('sync-token').value, this)">${svg('cloud')}Connect sync</button></div>`}
    <p id="sync-status" class="sync-status" aria-live="polite"></p>
  </div>`);
  updateSyncUI();
}

function initSync() {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && queueSync.timer) {
      clearTimeout(queueSync.timer);
      queueSync.timer = null;
      syncNow();
    }
  });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncNow(); });
  addEventListener('focus', () => {
    if (document.visibilityState === 'visible' && !SYNC.busy && Date.now()-SYNC.lastSync > 5000) syncNow();
  });
  addEventListener('online', () => syncNow());
  setInterval(() => { if (document.visibilityState === 'visible') syncNow(); }, 60000);
  if (syncConnected()) syncNow();
  updateSyncUI();
}
