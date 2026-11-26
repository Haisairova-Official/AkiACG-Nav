(() => {
  'use strict';

  const STORAGE_KEY = 'akiacg_nav_v1';
  const WP_KEY = 'akiacg_nav_wp_v1';
  const WP_DB_NAME = 'akiacg_nav_db_v1';
  const WP_STORE = 'wallpapers';
  const WP_MAX_BYTES = 25 * 1024 * 1024;
  const FREQ_COOKIE = 'aki_freq_v4';
  const RECENT_COOKIE = 'aki_recent_v5';
  const RECENT_MAX_ITEMS = 12;
  const FREQ_MAX_AGE_DAYS = 90;
  const FREQ_MAX_COUNT = 999;
  const MAX_IMPORT_BYTES = 256 * 1024;
  const MAX_CUSTOM_LINKS = 200;
  const MAX_CUSTOM_ENGINES = 20;

  const FALLBACK_ENGINES = [
    { id: 'bing', name: 'Bing', url: 'https://www.bing.com/search?q={q}' },
    { id: 'google', name: 'Google', url: 'https://www.google.com/search?q={q}' },
    { id: 'baidu', name: '百度', url: 'https://www.baidu.com/s?wd={q}' },
    { id: 'bilibili', name: 'B站', url: 'https://search.bilibili.com/all?keyword={q}' },
    { id: 'github', name: 'GitHub', url: 'https://github.com/search?q={q}' },
    { id: 'moegirl', name: '萌娘百科', url: 'https://zh.moegirl.org.cn/index.php?search={q}' }
  ];

  const ENGINE_COLORS = {
    bing: '#38bdf8',
    google: '#60a5fa',
    baidu: '#818cf8',
    bilibili: '#f472b6',
    github: '#e2e8f0',
    moegirl: '#4ade80'
  };

  const WP_POOLS = {
    anime: {
      land: [
        'https://t.alcy.cc/ycy',
        'https://t.alcy.cc/pc',
        'https://www.loliapi.com/acg/pc/',
        'https://t.alcy.cc/fj'
      ],
      port: [
        'https://t.alcy.cc/mp',
        'https://www.loliapi.com/acg/pe/',
        'https://t.alcy.cc/ycy'
      ]
    },
    scenery: {
      land: [
        'https://t.alcy.cc/fj',
        'https://api.paugram.com/wallpaper/',
        'https://t.alcy.cc/pc'
      ],
      port: [
        'https://t.alcy.cc/mp',
        'https://t.alcy.cc/fj'
      ]
    }
  };

  const FALLBACK_GRADIENTS = [
    'linear-gradient(135deg,#2563eb,#1d4ed8)',
    'linear-gradient(135deg,#7c3aed,#5b21b6)',
    'linear-gradient(135deg,#0891b2,#0e7490)',
    'linear-gradient(135deg,#db2777,#9d174d)',
    'linear-gradient(135deg,#059669,#047857)',
    'linear-gradient(135deg,#d97706,#b45309)',
    'linear-gradient(135deg,#4f46e5,#3730a3)',
    'linear-gradient(135deg,#e11d48,#9f1239)'
  ];

  const $ = (s, r = document) => r.querySelector(s);
  const el = {
    bgA: $('#bg-a'),
    bgB: $('#bg-b'),
    clock: $('#clock'),
    subNote: $('#sub-note'),
    searchForm: $('#search-form'),
    searchInput: $('#search-input'),
    searchClear: $('#search-clear'),
    engineBtn: $('#engine-btn'),
    engineDot: $('#engine-dot'),
    engineName: $('#engine-name'),
    enginePopover: $('#engine-popover'),
    padStage: $('#pad-stage'),
    quickBar: $('#quick-bar'),
    cntStarred: $('#cnt-starred'),
    cntRecent: $('#cnt-recent'),
    cntFrequent: $('#cnt-frequent'),
    launchpad: $('#launchpad'),
    searchResults: $('#search-results'),
    padEmpty: $('#pad-empty'),
    padEmptyText: $('#pad-empty-text'),
    padEmptyAction: $('#pad-empty-action'),
    folderBackdrop: $('#folder-backdrop'),
    folderPanel: $('#folder-panel'),
    folderTitle: $('#folder-title'),
    folderCount: $('#folder-count'),
    folderGrid: $('#folder-grid'),
    folderPrev: $('#folder-prev'),
    folderNext: $('#folder-next'),
    folderClose: $('#folder-close'),
    btnSpaces: $('#btn-spaces'),
    spacesPopover: $('#spaces-popover'),
    btnPinned: $('#btn-pinned'),
    pinnedLabel: $('#pinned-label'),
    pinnedPopover: $('#pinned-popover'),
    btnAddFromPop: $('#btn-add-from-pop'),
    btnExport: $('#btn-export'),
    btnImport: $('#btn-import'),
    btnClearFreq: $('#btn-clear-freq'),
    importFile: $('#import-file'),
    btnWallpaper: $('#btn-wallpaper'),
    wallpaperPopover: $('#wallpaper-popover'),
    btnWpNext: $('#btn-wp-next'),
    wpModes: $('#wp-modes'),
    wpCustomBar: $('#wp-custom-bar'),
    wpCustomMeta: $('#wp-custom-meta'),
    btnWpUpload: $('#btn-wp-upload'),
    btnWpClear: $('#btn-wp-clear'),
    wpFile: $('#wp-file'),
    wpBlur: $('#wp-blur'),
    wpBlurVal: $('#wp-blur-val'),
    wpStatus: $('#wp-status'),
    tileTip: $('#tile-tip'),
    tileTipName: $('#tile-tip-name'),
    tileTipHost: $('#tile-tip-host'),
    tileTipDesc: $('#tile-tip-desc'),
    ctxMenu: $('#ctx-menu'),
    linkModal: $('#link-modal'),
    linkModalTitle: $('#link-modal-title'),
    linkForm: $('#link-form'),
    linkName: $('#link-name'),
    linkUrl: $('#link-url'),
    linkDesc: $('#link-desc'),
    linkNameErr: $('#link-name-err'),
    linkUrlErr: $('#link-url-err'),
    engineModal: $('#engine-modal'),
    engineForm: $('#engine-form'),
    engineNameInput: $('#engine-name-input'),
    engineUrlInput: $('#engine-url-input'),
    engineNameErr: $('#engine-name-err'),
    engineUrlErr: $('#engine-url-err'),
    customEngineList: $('#custom-engine-list'),
    toast: $('#toast'),
    toastMsg: $('#toast-msg'),
    toastUndo: $('#toast-undo')
  };

  let catalog = { meta: {}, engines: FALLBACK_ENGINES.slice(), categories: [] };
  let itemMap = new Map();
  let codeToItem = new Map();
  let hostIconMap = new Map();
  let catalogOrderMap = new Map();
  let catalogFailed = false;

  let query = '';
  let isComposing = false;
  let editingLinkId = null;
  let activePopover = null;
  let activePopoverTrigger = null;

  let openFolderCatId = null;
  let folderTriggerEl = null;

  let tipTimer = null;
  let toastTimer = null;
  let undoAction = null;
  let dragSrcId = null;

  // Cookie frequency & recent snapshots at load (prevents mid-session layout jump)
  let freqSnapshot = readFreqCookie();
  let recentSnapshot = readRecentCookie();
  let quickTab = null; // 'starred' | 'recent' | 'frequent' | null
  let userPickedTab = false;

  // Wallpaper state
  let wpCfg = loadWpConfig();
  let activeBgIndex = 0;
  let wpReqId = 0;
  let lastOrientation = getOrientation();
  let lastWpUrl = '';
  let customWpMeta = null; // { name, size }
  let customObjectUrl = null;

  const state = loadState();

  function defaultState() {
    return {
      version: 1,
      engineId: 'bing',
      pinnedIds: [],
      customLinks: [],
      pinnedOrder: [],
      customEngines: []
    };
  }

  function loadState() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      const v = validateBackup(parsed, true);
      if (v.ok) return v.data;
    } catch {}
    return defaultState();
  }

  function saveState() {
    syncPinnedOrder();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      showToast('浏览器本地存储不可用，改动仅在本次有效。');
    }
  }

  function loadWpConfig() {
    const defBlur = window.innerWidth <= 640 ? 4 : 6;
    try {
      const p = JSON.parse(localStorage.getItem(WP_KEY) || 'null');
      if (p && typeof p === 'object') {
        const mode = ['anime', 'scenery', 'custom', 'pure'].includes(p.mode) ? p.mode : 'anime';
        const blur = typeof p.blur === 'number' ? Math.max(0, Math.min(18, Math.round(p.blur))) : defBlur;
        return { mode, blur };
      }
    } catch {}
    return { mode: 'anime', blur: defBlur };
  }

  function saveWpConfig() {
    try { localStorage.setItem(WP_KEY, JSON.stringify(wpCfg)); } catch {}
  }

  /* ===== IndexedDB Local Custom Wallpaper Storage ===== */
  function openWpDb() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) {
        reject(new Error('no-idb'));
        return;
      }
      const req = indexedDB.open(WP_DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(WP_STORE)) {
          db.createObjectStore(WP_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('idb-open-failed'));
    });
  }

  async function idbGetWallpaper() {
    const db = await openWpDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(WP_STORE, 'readonly');
      const req = tx.objectStore(WP_STORE).get('custom');
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
      tx.onabort = () => db.close();
    });
  }

  async function idbSaveWallpaper(rec) {
    const db = await openWpDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(WP_STORE, 'readwrite');
      tx.objectStore(WP_STORE).put(rec, 'custom');
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); reject(tx.error); };
      tx.onabort = () => { db.close(); reject(tx.error || new Error('aborted')); };
    });
  }

  async function idbDeleteWallpaper() {
    const db = await openWpDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(WP_STORE, 'readwrite');
      tx.objectStore(WP_STORE).delete('custom');
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); reject(tx.error); };
      tx.onabort = () => { db.close(); reject(tx.error || new Error('aborted')); };
    });
  }

  function formatSize(bytes) {
    if (!bytes || bytes < 1024) return `${bytes || 0} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  /* ===== First-Party Cookie Frequency Tracker (aki_freq_v4) ===== */
  function todayDay() {
    return Math.floor(Date.now() / 86400000);
  }

  function readCookieValue(name) {
    const rawCookies = document.cookie || '';
    const prefix = `${name}=`;
    for (const part of rawCookies.split(';')) {
      const trimmed = part.trim();
      if (trimmed.startsWith(prefix)) return trimmed.slice(prefix.length);
    }
    return '';
  }

  function readFreqCookie() {
    const map = Object.create(null);
    let val = readCookieValue(FREQ_COOKIE);
    if (!val) return map;
    try { val = decodeURIComponent(val); } catch {}
    const now = todayDay();
    for (const seg of val.split('~')) {
      const eq = seg.indexOf('=');
      if (eq <= 0) continue;
      const code = seg.slice(0, eq);
      if (!/^[0-9a-z]{1,4}$/.test(code)) continue;
      const rest = seg.slice(eq + 1).split('.');
      const count = parseInt(rest[0], 36);
      const day = parseInt(rest[1], 36);
      if (!Number.isFinite(count) || count <= 0 || !Number.isFinite(day)) continue;
      if (now - day > FREQ_MAX_AGE_DAYS) continue;
      map[code] = { count: Math.min(FREQ_MAX_COUNT, count), day };
    }
    return map;
  }

  function writeFreqCookie(map) {
    const now = todayDay();
    const parts = [];
    for (const [code, rec] of Object.entries(map)) {
      if (!rec || rec.count <= 0 || now - rec.day > FREQ_MAX_AGE_DAYS) continue;
      const c = Math.min(FREQ_MAX_COUNT, rec.count).toString(36);
      const d = Math.max(0, rec.day).toString(36);
      parts.push(`${code}=${c}.${d}`);
    }
    const secure = location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${FREQ_COOKIE}=${parts.join('~')}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
  }

  function readRecentCookie() {
    let val = readCookieValue(RECENT_COOKIE);
    if (!val) return [];
    try { val = decodeURIComponent(val); } catch {}
    const out = [];
    for (const code of val.split('~')) {
      if (/^[0-9a-z]{1,4}$/.test(code) && !out.includes(code)) {
        out.push(code);
        if (out.length >= RECENT_MAX_ITEMS) break;
      }
    }
    return out;
  }

  function writeRecentCookie(codes) {
    const secure = location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${RECENT_COOKIE}=${codes.slice(0, RECENT_MAX_ITEMS).join('~')}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
  }

  function recordHitByCode(code) {
    if (!code || !/^[0-9a-z]{1,4}$/.test(code)) return;
    const latest = readFreqCookie();
    const prev = latest[code];
    latest[code] = {
      count: Math.min(FREQ_MAX_COUNT, (prev ? prev.count : 0) + 1),
      day: todayDay()
    };
    writeFreqCookie(latest);

    const recents = readRecentCookie().filter(c => c !== code);
    recents.unshift(code);
    writeRecentCookie(recents);
  }

  function clearUsageCookies() {
    const secure = location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${FREQ_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
    document.cookie = `${RECENT_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
    freqSnapshot = Object.create(null);
    recentSnapshot = [];
  }

  function freqTier(count) {
    if (count >= 12) return 4;
    if (count >= 6) return 3;
    if (count >= 3) return 2;
    if (count >= 2) return 1;
    return 0;
  }

  /* ===== Normalization & Validation ===== */
  function normalizeHttpUrl(raw) {
    let s = String(raw || '').trim();
    if (!s) return null;
    if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(s)) s = 'https://' + s;
    try {
      const u = new URL(s);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
      if (!u.hostname) return null;
      return u.href;
    } catch {
      return null;
    }
  }

  function canonicalUrl(raw) {
    try {
      const u = new URL(raw);
      return `${u.hostname.replace(/^www\./, '').toLowerCase()}${u.pathname.replace(/\/+$/, '')}${u.search}`;
    } catch {
      return String(raw || '').toLowerCase();
    }
  }

  function validateEngineTemplate(raw) {
    let s = String(raw || '').trim();
    if (!s) return { ok: false, error: '请填写搜索链接。' };
    const matches = s.match(/\{q\}/g) || [];
    if (matches.length !== 1) return { ok: false, error: '搜索链接里需要恰好包含一个 {q}。' };
    if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(s)) s = 'https://' + s;
    try {
      const test = new URL(s.replace('{q}', 'akiacg'));
      if (test.protocol !== 'http:' && test.protocol !== 'https:') {
        return { ok: false, error: '只支持 http:// 或 https:// 链接。' };
      }
      const hostPart = s.slice(0, s.indexOf('{q}'));
      if (!/^https?:\/\/[^/?#]+/.test(hostPart)) {
        return { ok: false, error: '{q} 不能放在域名位置，请放在路径或查询参数里。' };
      }
      return { ok: true, url: s };
    } catch {
      return { ok: false, error: '链接格式不对，请检查。' };
    }
  }

  function validateBackup(raw, lenient = false) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return { ok: false, error: '备份文件内容格式不正确。' };
    }
    if (!lenient) {
      const hasKnown = ['pinnedIds', 'customLinks', 'customEngines', 'engineId', 'pinnedOrder', 'version']
        .some(k => Object.prototype.hasOwnProperty.call(raw, k));
      if (!hasKnown) return { ok: false, error: '这不是本站导出的备份文件。' };
      if (raw.version != null && raw.version !== 1) return { ok: false, error: '不支持该版本的备份文件。' };
    }

    const pinnedIds = Array.isArray(raw.pinnedIds)
      ? [...new Set(raw.pinnedIds.filter(x => typeof x === 'string' && x.trim()).map(x => x.trim()))].slice(0, 200)
      : [];

    const customLinks = [];
    const seenLinkIds = new Set();
    if (Array.isArray(raw.customLinks)) {
      for (const item of raw.customLinks) {
        if (customLinks.length >= MAX_CUSTOM_LINKS) break;
        if (!item || typeof item !== 'object') continue;
        const name = String(item.name || '').trim().slice(0, 40);
        const url = normalizeHttpUrl(item.url);
        if (!name || !url) continue;
        let id = typeof item.id === 'string' && item.id.trim()
          ? item.id.trim().slice(0, 64)
          : `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        if (seenLinkIds.has(id)) id = `${id}-${customLinks.length}`;
        seenLinkIds.add(id);
        customLinks.push({ id, name, url, desc: String(item.desc || '').trim().slice(0, 80) });
      }
    }

    const customEngines = [];
    const seenEngIds = new Set();
    if (Array.isArray(raw.customEngines)) {
      for (const eng of raw.customEngines) {
        if (customEngines.length >= MAX_CUSTOM_ENGINES) break;
        if (!eng || typeof eng !== 'object') continue;
        const name = String(eng.name || '').trim().slice(0, 16);
        const checked = validateEngineTemplate(eng.url);
        if (!name || !checked.ok) continue;
        let id = typeof eng.id === 'string' && eng.id.trim()
          ? eng.id.trim().slice(0, 48)
          : `ce-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        if (seenEngIds.has(id)) id = `${id}-${customEngines.length}`;
        seenEngIds.add(id);
        customEngines.push({ id, name, url: checked.url });
      }
    }

    const engineId = typeof raw.engineId === 'string' && raw.engineId.trim() ? raw.engineId.trim() : 'bing';
    const pinnedOrder = Array.isArray(raw.pinnedOrder)
      ? [...new Set(raw.pinnedOrder.filter(x => typeof x === 'string' && x.trim()))]
      : [];

    return {
      ok: true,
      data: { version: 1, engineId, pinnedIds, customLinks, pinnedOrder, customEngines }
    };
  }

  function syncPinnedOrder() {
    const valid = new Set([...state.pinnedIds, ...state.customLinks.map(l => l.id)]);
    const next = [];
    for (const id of state.pinnedOrder || []) {
      if (valid.has(id) && !next.includes(id)) next.push(id);
    }
    for (const id of state.pinnedIds) {
      if (!next.includes(id)) next.push(id);
    }
    for (const l of state.customLinks) {
      if (!next.includes(l.id)) next.push(l.id);
    }
    state.pinnedOrder = next;
  }

  function hostOf(url) {
    try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; }
  }

  function hashStr(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
  }

  function glyphOf(name) {
    const clean = String(name || '?').replace(/[^\p{L}\p{N}]/gu, '');
    return (clean[0] || String(name || '?')[0] || '?').toUpperCase();
  }

  /* ===== Clock ===== */
  function startClock() {
    const pad = n => String(n).padStart(2, '0');
    const tick = () => {
      const now = new Date();
      el.clock.textContent = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
      setTimeout(tick, 1000 - now.getMilliseconds() + 8);
    };
    tick();
  }

  /* ===== Wallpaper Engine (Random Anime / Scenery / Local IndexedDB / Pure) ===== */
  function getOrientation() {
    return window.innerHeight > window.innerWidth ? 'port' : 'land';
  }

  function applyBlur(px) {
    const clamped = Math.max(0, Math.min(18, Math.round(px)));
    wpCfg.blur = clamped;
    document.documentElement.style.setProperty('--bg-blur', `${clamped}px`);
    el.wpBlur.value = String(clamped);
    el.wpBlurVal.textContent = `${clamped}px`;
  }

  function syncWallpaperUi() {
    el.wpModes.querySelectorAll('button').forEach(btn => {
      btn.setAttribute('aria-checked', String(btn.dataset.mode === wpCfg.mode));
    });
    if (wpCfg.mode === 'custom') {
      el.btnWpNext.textContent = '换本地图';
      el.btnWpNext.disabled = false;
    } else if (wpCfg.mode === 'pure') {
      el.btnWpNext.textContent = '换一张';
      el.btnWpNext.disabled = true;
    } else {
      el.btnWpNext.textContent = '换一张';
      el.btnWpNext.disabled = false;
    }

    const showCustomBar = wpCfg.mode === 'custom' || Boolean(customWpMeta);
    el.wpCustomBar.hidden = !showCustomBar;
    if (customWpMeta) {
      el.wpCustomMeta.textContent = `已存本机：${customWpMeta.name} (${formatSize(customWpMeta.size)})`;
      el.btnWpUpload.textContent = '更换图片';
      el.btnWpClear.hidden = false;
    } else {
      el.wpCustomMeta.textContent = '仅保存在本机浏览器，不上传服务器';
      el.btnWpUpload.textContent = '选择本机图片';
      el.btnWpClear.hidden = true;
    }

    el.wpBlur.value = String(wpCfg.blur);
    el.wpBlurVal.textContent = `${wpCfg.blur}px`;
  }

  function setWpStatus(msg, allowRetry = false) {
    if (!msg) {
      el.wpStatus.hidden = true;
      el.wpStatus.textContent = '';
      return;
    }
    el.wpStatus.textContent = '';
    el.wpStatus.append(document.createTextNode(msg));
    if (allowRetry) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = '重试';
      b.addEventListener('click', () => loadWallpaper(true));
      el.wpStatus.append(document.createTextNode(' · '), b);
    }
    el.wpStatus.hidden = false;
  }

  function loadImageWithTimeout(imgEl, url, timeoutMs, isBlob = false) {
    return new Promise((resolve, reject) => {
      let done = false;
      const timer = setTimeout(() => {
        if (done) return;
        done = true;
        cleanup();
        reject(new Error('timeout'));
      }, timeoutMs);
      const cleanup = () => {
        clearTimeout(timer);
        imgEl.onload = null;
        imgEl.onerror = null;
      };
      imgEl.onload = () => {
        if (done) return;
        const finish = () => {
          if (done) return;
          done = true;
          cleanup();
          resolve();
        };
        if (typeof imgEl.decode === 'function') {
          imgEl.decode().then(finish, finish);
        } else {
          finish();
        }
      };
      imgEl.onerror = () => {
        if (done) return;
        done = true;
        cleanup();
        reject(new Error('error'));
      };
      if (!isBlob) imgEl.referrerPolicy = 'no-referrer';
      imgEl.src = url;
    });
  }

  async function crossfadeToUrl(url, reqId, isBlob = false) {
    const nextIdx = activeBgIndex === 0 ? 1 : 0;
    const nextImg = nextIdx === 0 ? el.bgA : el.bgB;
    const prevImg = activeBgIndex === 0 ? el.bgA : el.bgB;
    await loadImageWithTimeout(nextImg, url, isBlob ? 8000 : 6000, isBlob);
    if (reqId !== wpReqId) return false;
    nextImg.classList.add('is-active');
    prevImg.classList.remove('is-active');
    activeBgIndex = nextIdx;
    return true;
  }

  async function applyLocalBlob(blob, meta, reqId) {
    const objUrl = URL.createObjectURL(blob);
    try {
      const ok = await crossfadeToUrl(objUrl, reqId, true);
      if (!ok) {
        URL.revokeObjectURL(objUrl);
        return false;
      }
      const prevUrl = customObjectUrl;
      customObjectUrl = objUrl;
      if (prevUrl) setTimeout(() => URL.revokeObjectURL(prevUrl), 600);
      customWpMeta = meta;
      return true;
    } catch {
      URL.revokeObjectURL(objUrl);
      return false;
    }
  }

  async function handleCustomWallpaperFile(file) {
    if (!file) return;
    if (!file.type || !file.type.startsWith('image/')) {
      showToast('请选择图片文件（PNG / JPG / WebP / AVIF）。');
      return;
    }
    if (file.size > WP_MAX_BYTES) {
      showToast('图片太大了（请控制在 25MB 以内）。');
      return;
    }
    const reqId = ++wpReqId;
    const meta = { name: file.name || '本地图片', size: file.size };
    setWpStatus('正在载入本地图片…');
    const ok = await applyLocalBlob(file, meta, reqId);
    if (!ok) {
      setWpStatus('无法解码这张图片，换一张试试。');
      return;
    }
    wpCfg.mode = 'custom';
    saveWpConfig();
    setWpStatus('');
    let persisted = true;
    try {
      await idbSaveWallpaper({ blob: file, name: meta.name, size: meta.size, savedAt: Date.now() });
    } catch {
      persisted = false;
    }
    syncWallpaperUi();
    showToast(persisted ? '已设为本地壁纸（仅存在本机浏览器）。' : '已设为本次壁纸（当前隐私模式限制本地持久存储）。');
  }

  async function clearCustomWallpaper() {
    try { await idbDeleteWallpaper(); } catch {}
    customWpMeta = null;
    if (customObjectUrl) {
      const u = customObjectUrl;
      customObjectUrl = null;
      setTimeout(() => URL.revokeObjectURL(u), 600);
    }
    if (wpCfg.mode === 'custom') {
      wpCfg.mode = 'anime';
      saveWpConfig();
      syncWallpaperUi();
      loadWallpaper(false);
    } else {
      syncWallpaperUi();
    }
    showToast('已清除本机壁纸。');
  }

  async function loadWallpaper(isManual = false) {
    const reqId = ++wpReqId;

    if (wpCfg.mode === 'pure') {
      el.bgA.classList.remove('is-active');
      el.bgB.classList.remove('is-active');
      setWpStatus('');
      return;
    }

    if (wpCfg.mode === 'custom') {
      try {
        const saved = await idbGetWallpaper();
        if (reqId !== wpReqId) return;
        if (saved && saved.blob) {
          const ok = await applyLocalBlob(saved.blob, { name: saved.name || '本地图片', size: saved.size || saved.blob.size }, reqId);
          if (reqId !== wpReqId) return;
          if (ok) {
            setWpStatus('');
            syncWallpaperUi();
            return;
          }
        }
      } catch {}
      // No saved local image -> fall back gracefully to anime
      customWpMeta = null;
      wpCfg.mode = 'anime';
      saveWpConfig();
      syncWallpaperUi();
    }

    const orient = getOrientation();
    const pool = (WP_POOLS[wpCfg.mode] || WP_POOLS.anime)[orient];
    const startIdx = Math.floor(Math.random() * pool.length);
    let firstBase = pool[startIdx];
    if (pool.length > 1 && firstBase === lastWpUrl) {
      firstBase = pool[(startIdx + 1) % pool.length];
    }
    const candidates = [firstBase];
    if (pool.length > 1) {
      candidates.push(pool[(pool.indexOf(firstBase) + 1) % pool.length]);
    }

    if (isManual) {
      el.btnWpNext.disabled = true;
      el.btnWpNext.textContent = '切换中…';
      setWpStatus('');
    }

    let succeeded = false;
    for (const base of candidates) {
      if (reqId !== wpReqId) return;
      const sep = base.includes('?') ? '&' : '?';
      const busted = `${base}${sep}t=${Date.now()}_${reqId}`;
      try {
        const swapped = await crossfadeToUrl(busted, reqId, false);
        if (!swapped) return;
        lastWpUrl = base;
        succeeded = true;
        break;
      } catch {}
    }

    if (reqId !== wpReqId) return;
    syncWallpaperUi();
    if (succeeded) setWpStatus('');
    else setWpStatus('暂时取不到新图', true);
  }

  /* ===== Engines ===== */
  function allEngines() {
    const base = catalog.engines && catalog.engines.length ? catalog.engines : FALLBACK_ENGINES;
    return [...base, ...state.customEngines];
  }

  function currentEngine() {
    const list = allEngines();
    return list.find(e => e.id === state.engineId) || list[0];
  }

  function updateEngineUi() {
    const eng = currentEngine();
    el.engineName.textContent = eng.name;
    const color = ENGINE_COLORS[eng.id] || '#fbbf24';
    el.engineDot.style.background = color;
    el.engineDot.style.color = color;
    el.subNote.textContent = `AkiACG导航 · 输入找站，回车用 ${eng.name} 搜索`;
  }

  function renderEnginePopover() {
    el.enginePopover.textContent = '';
    const active = currentEngine();
    for (const eng of allEngines()) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pop-item';
      btn.setAttribute('role', 'menuitemradio');
      btn.setAttribute('aria-checked', String(eng.id === active.id));

      const left = document.createElement('span');
      left.className = 'pop-item-left';
      const dot = document.createElement('span');
      dot.className = 'engine-dot';
      const c = ENGINE_COLORS[eng.id] || '#fbbf24';
      dot.style.background = c;
      dot.style.color = c;
      const name = document.createElement('span');
      name.textContent = eng.name;
      left.append(dot, name);

      btn.append(left);
      if (eng.id === active.id) {
        const mark = document.createElement('span');
        mark.className = 'pop-count';
        mark.textContent = '✓';
        btn.append(mark);
      }
      btn.addEventListener('click', () => {
        state.engineId = eng.id;
        saveState();
        updateEngineUi();
        closePopovers(false);
        el.searchInput.focus();
      });
      el.enginePopover.append(btn);
    }

    const div = document.createElement('div');
    div.className = 'pop-divider';
    el.enginePopover.append(div);

    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'pop-item';
    addBtn.setAttribute('role', 'menuitem');
    addBtn.textContent = '+ 自定义搜索引擎…';
    addBtn.addEventListener('click', () => {
      closePopovers(false);
      openEngineModal();
    });
    el.enginePopover.append(addBtn);
  }

  function runExternalSearch(q) {
    const trimmed = q.trim();
    if (!trimmed) return;
    const eng = currentEngine();
    window.open(eng.url.replace('{q}', encodeURIComponent(trimmed)), '_blank', 'noopener,noreferrer');
  }

  /* ===== Starred, Recent & Frequent Computation ===== */
  function isItemPinned(id) {
    return state.pinnedIds.includes(id);
  }

  function getStarredItems() {
    syncPinnedOrder();
    const customMap = new Map(state.customLinks.map(l => [l.id, { ...l, isCustom: true, isManual: true }]));
    const out = [];
    for (const id of state.pinnedOrder) {
      const dir = itemMap.get(id);
      if (dir) out.push({ ...dir, isManual: true });
      else if (customMap.has(id)) out.push(customMap.get(id));
    }
    return out;
  }

  function getRecentItems() {
    const cap = window.innerWidth <= 640 ? 4 : 8;
    const out = [];
    for (const code of recentSnapshot) {
      const it = codeToItem.get(code);
      if (it) out.push({ ...it, isRecent: true });
      if (out.length >= cap) break;
    }
    return out;
  }

  function getFrequentItems() {
    const cap = window.innerWidth <= 640 ? 4 : 8;
    const list = [];
    for (const [code, rec] of Object.entries(freqSnapshot)) {
      const it = codeToItem.get(code);
      if (!it) continue;
      list.push({
        item: it,
        count: rec.count,
        tier: freqTier(rec.count),
        day: rec.day,
        order: catalogOrderMap.get(it.id) ?? 999
      });
    }
    list.sort((a, b) =>
      (b.tier - a.tier) || (b.count - a.count) || (b.day - a.day) || (a.order - b.order)
    );
    return list.slice(0, cap).map(x => ({ ...x.item, isAutoFreq: true, hitCount: x.count }));
  }

  /* ===== Search ===== */
  function searchItems(rawQ) {
    const tokens = rawQ.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!tokens.length) return [];
    const seen = new Set();
    const scored = [];
    const pool = [
      ...Array.from(itemMap.values()),
      ...state.customLinks.map(l => ({ ...l, isCustom: true }))
    ];
    for (const it of pool) {
      if (seen.has(it.id)) continue;
      seen.add(it.id);
      const nameL = (it.name || '').toLowerCase();
      const shortL = (it.shortName || '').toLowerCase();
      const hostL = hostOf(it.url).toLowerCase();
      const descL = (it.desc || '').toLowerCase();
      const tagsL = (it.tags || []).join(' ').toLowerCase();
      const hay = `${nameL} ${shortL} ${hostL} ${descL} ${tagsL}`;
      if (!tokens.every(t => hay.includes(t))) continue;
      let score = 0;
      for (const t of tokens) {
        if (nameL.startsWith(t) || shortL.startsWith(t)) score += 100;
        else if (nameL.includes(t) || shortL.includes(t)) score += 60;
        else if (tagsL.includes(t)) score += 35;
        else if (hostL.includes(t)) score += 25;
        else score += 10;
      }
      const rec = it.code ? freqSnapshot[it.code] : null;
      if (rec) score += Math.min(20, rec.count * 2);
      scored.push({ it, score });
    }
    scored.sort((a, b) => b.score - a.score);
    return scored.map(x => x.it);
  }

  /* ===== Tile & Folder Tile Creation ===== */
  function resolveIconSrc(item) {
    if (item.icon) return item.icon;
    const h = hostOf(item.url);
    if (h && hostIconMap.has(h)) return hostIconMap.get(h);
    return null;
  }

  function createSiteTile(item, inFrontRow = false) {
    const a = document.createElement('a');
    a.className = 'tile';
    a.href = item.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.dataset.id = item.id;
    if (item.code) a.dataset.code = item.code;
    a.setAttribute('aria-label', item.desc ? `${item.name} — ${item.desc}` : item.name);

    const iconBox = document.createElement('span');
    iconBox.className = 'tile-icon';

    const fb = document.createElement('span');
    fb.className = 'tile-fallback';
    fb.style.background = FALLBACK_GRADIENTS[hashStr(hostOf(item.url) || item.id) % FALLBACK_GRADIENTS.length];
    fb.textContent = glyphOf(item.shortName || item.name);
    iconBox.append(fb);

    const src = resolveIconSrc(item);
    if (src) {
      if (src.endsWith('.svg')) iconBox.classList.add('is-svg');
      const img = document.createElement('img');
      img.src = src;
      img.alt = '';
      img.width = 60;
      img.height = 60;
      img.decoding = 'async';
      img.addEventListener('error', () => { iconBox.classList.remove('is-svg'); img.remove(); }, { once: true });
      iconBox.append(img);
    }

    // 1-click Star toggle on directory tiles
    if (!item.isCustom) {
      const starred = isItemPinned(item.id);
      const starBtn = document.createElement('button');
      starBtn.type = 'button';
      starBtn.className = 'tile-star' + (starred ? ' is-starred' : '');
      starBtn.textContent = starred ? '★' : '☆';
      starBtn.setAttribute('aria-label', starred ? `取消星标「${item.name}」` : `星标收藏「${item.name}」`);
      starBtn.setAttribute('aria-pressed', String(starred));
      starBtn.addEventListener('click', e => {
        e.preventDefault();
        e.stopPropagation();
        togglePin(item);
      });
      a.append(starBtn);
    }

    const label = document.createElement('span');
    label.className = 'tile-label';
    label.textContent = item.shortName || item.name;
    a.append(iconBox, label);

    // Tooltip
    a.addEventListener('pointerenter', e => {
      if (e.pointerType !== 'mouse') return;
      scheduleTip(a, item, 420);
    });
    a.addEventListener('pointerleave', hideTip);
    a.addEventListener('focus', () => {
      if (a.matches(':focus-visible')) scheduleTip(a, item, 0);
    });
    a.addEventListener('blur', hideTip);

    // Context menu
    a.addEventListener('contextmenu', e => {
      e.preventDefault();
      hideTip();
      openContextMenu(item, e.clientX, e.clientY, a, inFrontRow);
    });
    a.addEventListener('keydown', e => {
      if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) {
        e.preventDefault();
        hideTip();
        const r = a.getBoundingClientRect();
        openContextMenu(item, r.left + r.width / 2, r.bottom + 6, a, inFrontRow);
      }
    });

    // Touch long-press (450ms)
    let pressTimer = null;
    let longPressed = false;
    let sx = 0;
    let sy = 0;
    a.addEventListener('touchstart', e => {
      if (e.touches.length !== 1) return;
      longPressed = false;
      sx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
      clearTimeout(pressTimer);
      pressTimer = setTimeout(() => {
        longPressed = true;
        hideTip();
        openContextMenu(item, sx, sy, a, inFrontRow);
      }, 450);
    }, { passive: true });
    a.addEventListener('touchmove', e => {
      if (!pressTimer || !e.touches.length) return;
      if (Math.abs(e.touches[0].clientX - sx) > 8 || Math.abs(e.touches[0].clientY - sy) > 8) {
        clearTimeout(pressTimer);
        pressTimer = null;
      }
    }, { passive: true });
    const cancelPress = () => { clearTimeout(pressTimer); pressTimer = null; };
    a.addEventListener('touchend', cancelPress, { passive: true });
    a.addEventListener('touchcancel', cancelPress, { passive: true });
    a.addEventListener('click', e => {
      if (longPressed) {
        e.preventDefault();
        longPressed = false;
      }
    });

    // Drag-and-drop reorder for manually pinned/custom items in front row
    if (inFrontRow && item.isManual) {
      a.draggable = true;
      a.addEventListener('dragstart', e => {
        dragSrcId = item.id;
        a.classList.add('is-dragging');
        hideTip();
        if (e.dataTransfer) {
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', item.id);
        }
      });
      a.addEventListener('dragend', () => {
        dragSrcId = null;
        a.classList.remove('is-dragging');
        el.launchpad.querySelectorAll('.is-drag-over').forEach(n => n.classList.remove('is-drag-over'));
      });
      a.addEventListener('dragover', e => {
        if (!dragSrcId || dragSrcId === item.id) return;
        e.preventDefault();
        a.classList.add('is-drag-over');
      });
      a.addEventListener('dragleave', () => a.classList.remove('is-drag-over'));
      a.addEventListener('drop', e => {
        e.preventDefault();
        a.classList.remove('is-drag-over');
        if (!dragSrcId || dragSrcId === item.id) return;
        reorderPinned(dragSrcId, item.id);
      });
    }

    return a;
  }

  function createFolderTile(cat) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tile folder-tile';
    btn.dataset.cat = cat.id;
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.setAttribute('aria-label', `展开「${cat.name}」分类（${(cat.items || []).length} 个站点）`);

    const box = document.createElement('span');
    box.className = 'tile-icon';
    const previewItems = (cat.items || []).slice(0, 4);
    for (const it of previewItems) {
      const mini = document.createElement('span');
      mini.className = 'folder-mini';
      const src = resolveIconSrc(it);
      if (src) {
        if (src.endsWith('.svg')) mini.classList.add('is-svg');
        const img = document.createElement('img');
        img.src = src;
        img.alt = '';
        img.width = 24;
        img.height = 24;
        img.decoding = 'async';
        mini.append(img);
      }
      box.append(mini);
    }

    const label = document.createElement('span');
    label.className = 'tile-label';
    label.textContent = cat.name;

    btn.append(box, label);
    btn.addEventListener('click', () => openFolder(cat.id, btn));
    return btn;
  }

  function createAddTile() {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tile tile-add';
    btn.setAttribute('aria-label', '添加自定义链接');
    const icon = document.createElement('span');
    icon.className = 'tile-icon';
    icon.textContent = '+';
    const label = document.createElement('span');
    label.className = 'tile-label';
    label.textContent = '添加链接';
    btn.append(icon, label);
    btn.addEventListener('click', () => openLinkModal(null, btn));
    return btn;
  }

  /* ===== Folder Overlay ===== */
  function openFolder(catId, triggerEl = null) {
    const cat = (catalog.categories || []).find(c => c.id === catId);
    if (!cat) return;
    closePopovers(false);
    hideTip();
    openFolderCatId = cat.id;
    if (triggerEl) folderTriggerEl = triggerEl;

    el.folderTitle.textContent = cat.name;
    el.folderCount.textContent = `${(cat.items || []).length} 个`;
    el.folderGrid.textContent = '';
    const frag = document.createDocumentFragment();
    for (const it of cat.items || []) {
      frag.append(createSiteTile(it, false));
    }
    el.folderGrid.append(frag);

    el.folderBackdrop.hidden = false;
    el.folderPanel.style.animation = 'none';
    void el.folderPanel.offsetWidth;
    el.folderPanel.style.animation = '';
    el.folderClose.focus();
  }

  function stepFolder(delta) {
    const cats = catalog.categories || [];
    if (!cats.length || !openFolderCatId) return;
    const idx = cats.findIndex(c => c.id === openFolderCatId);
    const next = cats[(idx + delta + cats.length) % cats.length];
    if (next) openFolder(next.id);
  }

  function closeFolder(restoreFocus = true) {
    if (!openFolderCatId) return;
    hideTip();
    closePopovers(false);
    el.folderBackdrop.hidden = true;
    openFolderCatId = null;
    if (restoreFocus && folderTriggerEl && folderTriggerEl.isConnected) {
      folderTriggerEl.focus();
    }
    folderTriggerEl = null;
  }

  function syncOpenFolderStars() {
    if (!openFolderCatId) return;
    el.folderGrid.querySelectorAll('.tile').forEach(tile => {
      const id = tile.dataset.id;
      const btn = tile.querySelector('.tile-star');
      if (!id || !btn) return;
      const starred = isItemPinned(id);
      btn.classList.toggle('is-starred', starred);
      btn.textContent = starred ? '★' : '☆';
      btn.setAttribute('aria-pressed', String(starred));
    });
  }

  function updateQuickBarCounts(starredCount, recentCount, freqCount) {
    const setBadge = (node, n) => {
      node.textContent = String(n);
      node.hidden = n === 0;
    };
    setBadge(el.cntStarred, starredCount);
    setBadge(el.cntRecent, recentCount);
    setBadge(el.cntFrequent, freqCount);
    el.quickBar.querySelectorAll('.quick-tab').forEach(btn => {
      btn.setAttribute('aria-selected', String(btn.dataset.tab === quickTab));
    });
  }

  /* ===== Main Render ===== */
  function renderView() {
    hideTip();
    const searching = Boolean(query.trim());

    if (catalogFailed && !searching) {
      el.quickBar.hidden = true;
      el.launchpad.hidden = true;
      el.searchResults.hidden = true;
      el.padEmptyText.textContent = '目录加载失败，请检查网络或重试。';
      el.padEmptyAction.textContent = '重新加载';
      el.padEmptyAction.hidden = false;
      el.padEmptyAction.onclick = loadCatalog;
      el.padEmpty.hidden = false;
      return;
    }

    if (searching) {
      closeFolder(false);
      el.quickBar.hidden = true;
      el.launchpad.hidden = true;
      const hits = searchItems(query);
      el.searchResults.textContent = '';
      if (hits.length === 0) {
        el.searchResults.hidden = true;
        const eng = currentEngine();
        el.padEmptyText.textContent = `没找到「${query.trim()}」，回车用 ${eng.name} 搜索`;
        el.padEmptyAction.textContent = `去 ${eng.name} 搜 ↗`;
        el.padEmptyAction.hidden = false;
        el.padEmptyAction.onclick = () => runExternalSearch(query);
        el.padEmpty.hidden = false;
      } else {
        el.padEmpty.hidden = true;
        const frag = document.createDocumentFragment();
        for (const it of hits) frag.append(createSiteTile(it, false));
        el.searchResults.append(frag);
        el.searchResults.hidden = false;
      }
      return;
    }

    el.quickBar.hidden = false;
    el.searchResults.hidden = true;
    el.padEmpty.hidden = true;

    const starredItems = getStarredItems();
    const recentItems = getRecentItems();
    const freqItems = getFrequentItems();

    // Smart initial tab selection on load: Starred -> Recent -> Frequent -> collapsed
    if (!userPickedTab) {
      if (starredItems.length > 0) quickTab = 'starred';
      else if (recentItems.length > 0) quickTab = 'recent';
      else if (freqItems.length > 0) quickTab = 'frequent';
      else quickTab = null;
    }

    updateQuickBarCounts(starredItems.length, recentItems.length, freqItems.length);
    const hasUsageCookies = Object.keys(readFreqCookie()).length > 0 || readRecentCookie().length > 0
      || Object.keys(freqSnapshot).length > 0 || recentSnapshot.length > 0;
    el.btnClearFreq.disabled = !hasUsageCookies;
    el.pinnedLabel.textContent = starredItems.length > 0 ? `收藏 ${starredItems.length}` : '收藏与记录';

    el.launchpad.textContent = '';

    // 1. Active Quick Row (★ 星标收藏 / 最近使用 / 最常访问)
    if (quickTab) {
      const list = quickTab === 'starred' ? starredItems : (quickTab === 'recent' ? recentItems : freqItems);
      if (list.length > 0) {
        const frontRow = document.createElement('div');
        frontRow.className = 'pad-row pad-front';
        for (const it of list) {
          frontRow.append(createSiteTile(it, quickTab === 'starred'));
        }
        if (quickTab === 'starred') frontRow.append(createAddTile());
        el.launchpad.append(frontRow);
      } else {
        const empty = document.createElement('div');
        empty.className = 'quick-empty';
        const span = document.createElement('span');
        if (quickTab === 'starred') {
          span.textContent = '悬停图标点 ☆ 或右键可加入星标收藏';
          const addBtn = document.createElement('button');
          addBtn.type = 'button';
          addBtn.className = 'quick-empty-add';
          addBtn.textContent = '+ 添加自定义链接';
          addBtn.addEventListener('click', () => openLinkModal(null, addBtn));
          empty.append(span, addBtn);
        } else if (quickTab === 'recent') {
          span.textContent = '点开任意站点后，这里会按时间记下最近用过的入口';
          empty.append(span);
        } else {
          span.textContent = '使用一阵子后，本地 Cookie 会把你最常逛的站排到这里';
          empty.append(span);
        }
        el.launchpad.append(empty);
      }
    }

    // 2. 12 iOS-style 2x2 Miniature-Mosaic Category Folder Tiles (6x2 desktop / 4x3 mobile)
    if ((catalog.categories || []).length > 0) {
      const folderRow = document.createElement('div');
      folderRow.className = 'pad-row pad-folders';
      for (const cat of catalog.categories || []) {
        folderRow.append(createFolderTile(cat));
      }
      el.launchpad.append(folderRow);
    }

    el.launchpad.hidden = false;
  }

  function renderSpacesPopover() {
    el.spacesPopover.textContent = '';
    const grid = document.createElement('div');
    grid.className = 'spaces-grid';

    for (const cat of catalog.categories || []) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pop-item';
      btn.setAttribute('role', 'menuitem');
      const n = document.createElement('span');
      n.textContent = cat.name;
      const c = document.createElement('span');
      c.className = 'pop-count';
      c.textContent = String((cat.items || []).length);
      btn.append(n, c);
      btn.addEventListener('click', () => {
        closePopovers(false);
        if (query.trim()) {
          query = '';
          el.searchInput.value = '';
          el.searchClear.hidden = true;
          renderView();
        }
        openFolder(cat.id, el.btnSpaces);
      });
      grid.append(btn);
    }
    el.spacesPopover.append(grid);

    const div = document.createElement('div');
    div.className = 'pop-divider';
    el.spacesPopover.append(div);

    const foot = document.createElement('div');
    foot.className = 'spaces-footer';
    const meta = catalog.meta || {};
    for (const l of [
      { text: '论坛投稿 ↗', href: meta.forumUrl || 'https://forum.akiacg.com/' },
      { text: 'GitHub 改目录 ↗', href: meta.githubUrl || 'https://github.com/Haisairova-Official/AkiACG-Nav/blob/main/data/links.json' },
      { text: '秋月划水网 ↗', href: meta.mainSiteUrl || 'https://akiacg.com/' }
    ]) {
      const a = document.createElement('a');
      a.href = l.href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = l.text;
      foot.append(a);
    }
    el.spacesPopover.append(foot);
  }

  /* ===== Tooltip ===== */
  function scheduleTip(targetEl, item, delay) {
    clearTimeout(tipTimer);
    tipTimer = setTimeout(() => showTip(targetEl, item), delay);
  }

  function showTip(targetEl, item) {
    if (!targetEl.isConnected || activePopover) return;
    el.tileTipName.textContent = item.name;
    const rec = item.code ? freqSnapshot[item.code] : null;
    const host = hostOf(item.url);
    el.tileTipHost.textContent = rec ? `${host} · ${rec.count}次` : host;
    el.tileTipDesc.textContent = item.desc || item.url;
    el.tileTip.hidden = false;

    const r = targetEl.getBoundingClientRect();
    const tw = el.tileTip.offsetWidth;
    const th = el.tileTip.offsetHeight;
    let left = r.left + r.width / 2 - tw / 2;
    left = Math.max(12, Math.min(window.innerWidth - tw - 12, left));
    let top = r.top - th - 10;
    if (top < 12) top = r.bottom + 10;
    el.tileTip.style.left = `${Math.round(left)}px`;
    el.tileTip.style.top = `${Math.round(top)}px`;
  }

  function hideTip() {
    clearTimeout(tipTimer);
    el.tileTip.hidden = true;
  }

  /* ===== Context Menu & Pin / Reorder ===== */
  function openContextMenu(item, x, y, triggerEl, inFrontRow = false) {
    closePopovers(false);
    el.ctxMenu.textContent = '';

    const meta = document.createElement('div');
    meta.className = 'ctx-meta';
    const strong = document.createElement('strong');
    strong.textContent = item.name;
    meta.append(strong);
    if (item.desc) {
      const sp = document.createElement('span');
      sp.textContent = item.desc;
      meta.append(sp);
    }
    el.ctxMenu.append(meta);

    const addAction = (text, fn, danger = false) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pop-item' + (danger ? ' ctx-danger' : '');
      b.setAttribute('role', 'menuitem');
      b.textContent = text;
      b.addEventListener('click', () => {
        closePopovers(false);
        fn();
      });
      el.ctxMenu.append(b);
    };

    if (!item.isCustom) {
      const pinned = isItemPinned(item.id);
      addAction(pinned ? '取消星标收藏' : '★ 加入星标收藏', () => togglePin(item));
    }

    if (inFrontRow && item.isManual) {
      syncPinnedOrder();
      const idx = state.pinnedOrder.indexOf(item.id);
      if (idx > 0) addAction('前移一位', () => movePinned(item.id, -1));
      if (idx >= 0 && idx < state.pinnedOrder.length - 1) addAction('后移一位', () => movePinned(item.id, 1));
    }

    if (item.isCustom) {
      addAction('编辑链接', () => openLinkModal(item, triggerEl));
      addAction('删除链接', () => deleteCustomLink(item), true);
    }

    addAction('在新标签页打开 ↗', () => {
      if (item.code) recordHitByCode(item.code);
      window.open(item.url, '_blank', 'noopener,noreferrer');
    });

    el.ctxMenu.hidden = false;
    const mw = el.ctxMenu.offsetWidth;
    const mh = el.ctxMenu.offsetHeight;
    el.ctxMenu.style.left = `${Math.round(Math.max(10, Math.min(window.innerWidth - mw - 10, x)))}px`;
    el.ctxMenu.style.top = `${Math.round(Math.max(10, Math.min(window.innerHeight - mh - 10, y)))}px`;

    activePopover = el.ctxMenu;
    activePopoverTrigger = triggerEl || null;
    const firstBtn = el.ctxMenu.querySelector('button');
    if (firstBtn) firstBtn.focus();
  }

  function togglePin(item) {
    const prevPinned = state.pinnedIds.slice();
    const prevOrder = state.pinnedOrder.slice();
    const idx = state.pinnedIds.indexOf(item.id);
    const adding = idx < 0;
    if (adding) {
      state.pinnedIds.push(item.id);
      if (!state.pinnedOrder.includes(item.id)) state.pinnedOrder.push(item.id);
    } else {
      state.pinnedIds.splice(idx, 1);
      state.pinnedOrder = state.pinnedOrder.filter(x => x !== item.id);
    }
    saveState();
    if (adding && !quickTab) {
      quickTab = 'starred';
      userPickedTab = true;
    }
    renderView();
    syncOpenFolderStars();
    showToast(adding ? `已星标收藏「${item.shortName || item.name}」` : `已取消星标「${item.shortName || item.name}」`, () => {
      state.pinnedIds = prevPinned;
      state.pinnedOrder = prevOrder;
      saveState();
      renderView();
      syncOpenFolderStars();
    });
  }

  function movePinned(id, delta) {
    syncPinnedOrder();
    const idx = state.pinnedOrder.indexOf(id);
    const target = idx + delta;
    if (idx < 0 || target < 0 || target >= state.pinnedOrder.length) return;
    [state.pinnedOrder[idx], state.pinnedOrder[target]] = [state.pinnedOrder[target], state.pinnedOrder[idx]];
    saveState();
    renderView();
  }

  function reorderPinned(srcId, dstId) {
    syncPinnedOrder();
    const from = state.pinnedOrder.indexOf(srcId);
    const to = state.pinnedOrder.indexOf(dstId);
    if (from < 0 || to < 0 || from === to) return;
    const [moved] = state.pinnedOrder.splice(from, 1);
    state.pinnedOrder.splice(to, 0, moved);
    saveState();
    renderView();
  }

  function deleteCustomLink(item) {
    const prevLinks = state.customLinks.slice();
    const prevOrder = state.pinnedOrder.slice();
    state.customLinks = state.customLinks.filter(x => x.id !== item.id);
    state.pinnedOrder = state.pinnedOrder.filter(x => x !== item.id);
    saveState();
    renderView();
    showToast(`已删除「${item.name}」`, () => {
      state.customLinks = prevLinks;
      state.pinnedOrder = prevOrder;
      saveState();
      renderView();
    });
  }

  /* ===== Popover Coordinator ===== */
  function openPopover(popEl, triggerEl) {
    if (activePopover === popEl) {
      closePopovers(true);
      return;
    }
    closePopovers(false);
    hideTip();
    popEl.hidden = false;
    if (triggerEl) triggerEl.setAttribute('aria-expanded', 'true');
    activePopover = popEl;
    activePopoverTrigger = triggerEl || null;
  }

  function closePopovers(restoreFocus = false) {
    if (!activePopover) return;
    activePopover.hidden = true;
    const trig = activePopoverTrigger;
    if (trig && trig.hasAttribute('aria-expanded')) {
      trig.setAttribute('aria-expanded', 'false');
    }
    activePopover = null;
    activePopoverTrigger = null;
    if (restoreFocus && trig && trig.isConnected) trig.focus();
  }

  /* ===== Modals ===== */
  function setFieldError(inputEl, errEl, msg) {
    if (msg) {
      inputEl.setAttribute('aria-invalid', 'true');
      errEl.textContent = msg;
      errEl.hidden = false;
    } else {
      inputEl.removeAttribute('aria-invalid');
      errEl.textContent = '';
      errEl.hidden = true;
    }
  }

  let modalTrigger = null;
  function openLinkModal(item, triggerEl) {
    closePopovers(false);
    modalTrigger = triggerEl || null;
    editingLinkId = item ? item.id : null;
    el.linkModalTitle.textContent = item ? '编辑自定义链接' : '添加自定义链接';
    el.linkName.value = item ? item.name : '';
    el.linkUrl.value = item ? item.url : '';
    el.linkDesc.value = item ? (item.desc || '') : '';
    setFieldError(el.linkName, el.linkNameErr, '');
    setFieldError(el.linkUrl, el.linkUrlErr, '');
    el.linkModal.showModal();
    el.linkName.focus();
  }

  function openEngineModal() {
    modalTrigger = el.engineBtn;
    el.engineNameInput.value = '';
    el.engineUrlInput.value = '';
    setFieldError(el.engineNameInput, el.engineNameErr, '');
    setFieldError(el.engineUrlInput, el.engineUrlErr, '');
    renderCustomEngineList();
    el.engineModal.showModal();
    el.engineNameInput.focus();
  }

  function renderCustomEngineList() {
    el.customEngineList.textContent = '';
    for (const eng of state.customEngines) {
      const row = document.createElement('div');
      row.className = 'custom-engine-item';
      const info = document.createElement('div');
      const strong = document.createElement('strong');
      strong.textContent = eng.name;
      const small = document.createElement('small');
      small.textContent = eng.url;
      info.append(strong, small);
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'custom-engine-del';
      del.textContent = '删除';
      del.addEventListener('click', () => {
        state.customEngines = state.customEngines.filter(x => x.id !== eng.id);
        if (state.engineId === eng.id) state.engineId = 'bing';
        saveState();
        updateEngineUi();
        renderCustomEngineList();
      });
      row.append(info, del);
      el.customEngineList.append(row);
    }
  }

  /* ===== Backup Export / Atomic Import ===== */
  function exportBackup() {
    syncPinnedOrder();
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `akiacg-nav-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    closePopovers(false);
    showToast('已导出本地备份。');
  }

  function importBackup(file) {
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) {
      showToast('备份文件太大（限制 256KB 以内）。');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      let parsed;
      try { parsed = JSON.parse(String(reader.result || '')); } catch {
        showToast('不是有效的 JSON 文件，未改动现有设置。');
        return;
      }
      const checked = validateBackup(parsed, false);
      if (!checked.ok) {
        showToast(checked.error);
        return;
      }
      Object.assign(state, checked.data);
      saveState();
      updateEngineUi();
      renderView();
      closePopovers(false);
      showToast(`已导入 ${state.pinnedIds.length} 个固定与 ${state.customLinks.length} 个自定义链接。`);
    };
    reader.onerror = () => showToast('读取备份文件失败。');
    reader.readAsText(file);
  }

  /* ===== Toast ===== */
  function showToast(msg, onUndo = null) {
    clearTimeout(toastTimer);
    undoAction = typeof onUndo === 'function' ? onUndo : null;
    el.toastMsg.textContent = msg;
    el.toastUndo.hidden = !undoAction;
    el.toast.hidden = false;
    toastTimer = setTimeout(() => {
      el.toast.hidden = true;
      undoAction = null;
    }, undoAction ? 5000 : 2600);
  }

  /* ===== Catalog Load ===== */
  async function loadCatalog() {
    catalogFailed = false;
    try {
      const res = await fetch('data/links.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      catalog = data;
      itemMap = new Map();
      codeToItem = new Map();
      hostIconMap = new Map();
      catalogOrderMap = new Map();
      let idx = 0;
      for (const cat of catalog.categories || []) {
        for (const it of cat.items || []) {
          itemMap.set(it.id, it);
          if (it.code) codeToItem.set(it.code, it);
          catalogOrderMap.set(it.id, idx++);
          const h = hostOf(it.url);
          if (h && it.icon && !hostIconMap.has(h)) hostIconMap.set(h, it.icon);
        }
      }
      updateEngineUi();
      renderView();
    } catch {
      catalogFailed = true;
      renderView();
    }
  }

  /* ===== Bind Events ===== */
  function bindEvents() {
    // Delegated click & middle-click Cookie frequency tracking on BOTH main pad & expanded folder
    const trackClick = e => {
      if (e.defaultPrevented || e.button !== 0) return;
      const tile = e.target.closest('a.tile[data-code]');
      if (tile) recordHitByCode(tile.dataset.code);
    };
    const trackAux = e => {
      if (e.button !== 1) return;
      const tile = e.target.closest('a.tile[data-code]');
      if (tile) recordHitByCode(tile.dataset.code);
    };
    el.padStage.addEventListener('click', trackClick);
    el.padStage.addEventListener('auxclick', trackAux);
    el.folderGrid.addEventListener('click', trackClick);
    el.folderGrid.addEventListener('auxclick', trackAux);

    // Folder overlay interactions
    el.folderClose.addEventListener('click', () => closeFolder(true));
    el.folderPrev.addEventListener('click', () => stepFolder(-1));
    el.folderNext.addEventListener('click', () => stepFolder(1));
    el.folderBackdrop.addEventListener('click', e => {
      if (e.target === el.folderBackdrop) closeFolder(true);
    });

    // Search + IME safety
    el.searchInput.addEventListener('compositionstart', () => { isComposing = true; });
    el.searchInput.addEventListener('compositionend', () => {
      isComposing = false;
      onSearchInput();
    });
    el.searchInput.addEventListener('input', onSearchInput);

    function onSearchInput() {
      query = el.searchInput.value;
      el.searchClear.hidden = !query;
      renderView();
    }

    el.searchClear.addEventListener('click', () => {
      el.searchInput.value = '';
      onSearchInput();
      el.searchInput.focus();
    });

    el.searchForm.addEventListener('submit', e => {
      e.preventDefault();
      if (isComposing) return;
      runExternalSearch(el.searchInput.value);
    });

    el.searchInput.addEventListener('keydown', e => {
      if (isComposing || e.isComposing || e.keyCode === 229) return;
      if (e.key === 'ArrowDown') {
        const container = query.trim() ? el.searchResults : el.launchpad;
        const firstTile = container.querySelector('.tile');
        if (firstTile) {
          e.preventDefault();
          firstTile.focus();
        }
      } else if (e.key === 'Escape') {
        if (el.searchInput.value) {
          e.preventDefault();
          el.searchInput.value = '';
          onSearchInput();
        } else {
          el.searchInput.blur();
        }
      }
    });

    // Engine selector popover
    el.engineBtn.addEventListener('click', () => {
      renderEnginePopover();
      openPopover(el.enginePopover, el.engineBtn);
    });

    // Quick-Access Switcher (★ 星标收藏 / 最近使用 / 最常访问)
    el.quickBar.addEventListener('click', e => {
      const btn = e.target.closest('button[data-tab]');
      if (!btn) return;
      const tab = btn.dataset.tab;
      userPickedTab = true;
      if (quickTab === tab) {
        quickTab = null;
      } else {
        quickTab = tab;
        // Refresh Cookie snapshots on explicit tab switch so recently clicked items appear cleanly
        if (tab === 'recent') recentSnapshot = readRecentCookie();
        if (tab === 'frequent') freqSnapshot = readFreqCookie();
      }
      renderView();
    });

    // Bottom Dock: 分类 / 收藏与记录 / 壁纸
    el.btnSpaces.addEventListener('click', () => {
      renderSpacesPopover();
      openPopover(el.spacesPopover, el.btnSpaces);
    });

    el.btnPinned.addEventListener('click', () => {
      const hasUsage = Object.keys(readFreqCookie()).length > 0 || readRecentCookie().length > 0
        || Object.keys(freqSnapshot).length > 0 || recentSnapshot.length > 0;
      el.btnClearFreq.disabled = !hasUsage;
      openPopover(el.pinnedPopover, el.btnPinned);
    });

    el.btnAddFromPop.addEventListener('click', () => openLinkModal(null, el.btnPinned));
    el.btnExport.addEventListener('click', exportBackup);
    el.btnImport.addEventListener('click', () => el.importFile.click());
    el.importFile.addEventListener('change', () => {
      importBackup(el.importFile.files[0]);
      el.importFile.value = '';
    });
    el.btnClearFreq.addEventListener('click', () => {
      clearUsageCookies();
      renderView();
      closePopovers(false);
      showToast('已清空最近使用与访问频次记录（星标收藏与自定义链接已保留）。');
    });

    // Wallpaper popover + Local Upload
    el.btnWallpaper.addEventListener('click', async () => {
      if (!customWpMeta) {
        try {
          const saved = await idbGetWallpaper();
          if (saved && saved.blob) customWpMeta = { name: saved.name || '本地图片', size: saved.size || saved.blob.size };
        } catch {}
      }
      syncWallpaperUi();
      openPopover(el.wallpaperPopover, el.btnWallpaper);
    });

    el.btnWpNext.addEventListener('click', () => {
      if (wpCfg.mode === 'custom') el.wpFile.click();
      else loadWallpaper(true);
    });

    el.btnWpUpload.addEventListener('click', () => el.wpFile.click());
    el.btnWpClear.addEventListener('click', () => clearCustomWallpaper());
    el.wpFile.addEventListener('change', () => {
      const f = el.wpFile.files && el.wpFile.files[0];
      el.wpFile.value = '';
      if (f) handleCustomWallpaperFile(f);
    });

    el.wpModes.addEventListener('click', async e => {
      const btn = e.target.closest('button[data-mode]');
      if (!btn) return;
      const mode = btn.dataset.mode;
      if (mode === 'custom') {
        if (!customWpMeta) {
          try {
            const saved = await idbGetWallpaper();
            if (saved && saved.blob) customWpMeta = { name: saved.name || '本地图片', size: saved.size || saved.blob.size };
          } catch {}
        }
        if (!customWpMeta) {
          el.wpCustomBar.hidden = false;
          el.wpFile.click();
          return;
        }
      }
      if (mode === wpCfg.mode) return;
      wpCfg.mode = mode;
      saveWpConfig();
      syncWallpaperUi();
      loadWallpaper(true);
    });

    el.wpBlur.addEventListener('input', () => applyBlur(Number(el.wpBlur.value)));
    el.wpBlur.addEventListener('change', () => saveWpConfig());

    // Global shortcuts
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        if (activePopover) {
          e.preventDefault();
          closePopovers(true);
          return;
        }
        if (openFolderCatId) {
          e.preventDefault();
          closeFolder(true);
          return;
        }
        return;
      }
      if (openFolderCatId && !activePopover && !el.linkModal.open && !el.engineModal.open) {
        if (e.key === 'ArrowLeft') { e.preventDefault(); stepFolder(-1); return; }
        if (e.key === 'ArrowRight') { e.preventDefault(); stepFolder(1); return; }
      }
      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const tag = (document.activeElement && document.activeElement.tagName) || '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || el.linkModal.open || el.engineModal.open) return;
        e.preventDefault();
        closeFolder(false);
        closePopovers(false);
        el.searchInput.focus();
        el.searchInput.select();
      }
    });

    document.addEventListener('pointerdown', e => {
      if (!activePopover) return;
      if (activePopover.contains(e.target)) return;
      if (activePopoverTrigger && activePopoverTrigger.contains(e.target)) return;
      closePopovers(false);
    });

    // Modals
    [el.linkModal, el.engineModal].forEach(dlg => {
      dlg.addEventListener('click', e => {
        if (e.target === dlg || e.target.closest('[data-close]')) dlg.close();
      });
      dlg.addEventListener('close', () => {
        if (modalTrigger && modalTrigger.isConnected) modalTrigger.focus();
        modalTrigger = null;
      });
    });

    el.linkForm.addEventListener('submit', e => {
      e.preventDefault();
      const name = el.linkName.value.trim().slice(0, 40);
      const url = normalizeHttpUrl(el.linkUrl.value);
      const desc = el.linkDesc.value.trim().slice(0, 80);
      setFieldError(el.linkName, el.linkNameErr, name ? '' : '请填写站名。');
      setFieldError(el.linkUrl, el.linkUrlErr, url ? '' : '请填写有效的 http:// 或 https:// 网址。');
      if (!name || !url) {
        (!name ? el.linkName : el.linkUrl).focus();
        return;
      }
      if (editingLinkId) {
        const idx = state.customLinks.findIndex(x => x.id === editingLinkId);
        if (idx >= 0) state.customLinks[idx] = { ...state.customLinks[idx], name, url, desc };
        showToast(`已更新「${name}」`);
      } else {
        if (state.customLinks.length >= MAX_CUSTOM_LINKS) {
          showToast(`自定义链接已达上限（${MAX_CUSTOM_LINKS} 个）。`);
          return;
        }
        const id = `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        state.customLinks.push({ id, name, url, desc });
        state.pinnedOrder.push(id);
        quickTab = 'starred';
        userPickedTab = true;
        showToast(`已添加「${name}」到星标收藏`);
      }
      saveState();
      renderView();
      el.linkModal.close();
    });

    el.engineForm.addEventListener('submit', e => {
      e.preventDefault();
      const name = el.engineNameInput.value.trim().slice(0, 16);
      const checked = validateEngineTemplate(el.engineUrlInput.value);
      setFieldError(el.engineNameInput, el.engineNameErr, name ? '' : '请填写引擎名称。');
      setFieldError(el.engineUrlInput, el.engineUrlErr, checked.ok ? '' : checked.error);
      if (!name || !checked.ok) {
        (!name ? el.engineNameInput : el.engineUrlInput).focus();
        return;
      }
      if (state.customEngines.length >= MAX_CUSTOM_ENGINES) {
        showToast(`自定义引擎最多添加 ${MAX_CUSTOM_ENGINES} 个。`);
        return;
      }
      const id = `ce-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      state.customEngines.push({ id, name, url: checked.url });
      state.engineId = id;
      saveState();
      updateEngineUi();
      renderCustomEngineList();
      el.engineModal.close();
      showToast(`已切换到「${name}」`);
    });

    el.toastUndo.addEventListener('click', () => {
      const fn = undoAction;
      undoAction = null;
      clearTimeout(toastTimer);
      el.toast.hidden = true;
      if (fn) fn();
    });

    let resizeTimer = null;
    window.addEventListener('resize', () => {
      hideTip();
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        const orient = getOrientation();
        if (orient !== lastOrientation) {
          lastOrientation = orient;
          if (wpCfg.mode === 'anime' || wpCfg.mode === 'scenery') loadWallpaper(false);
        }
      }, 150);
    });
  }

  /* ===== Boot ===== */
  applyBlur(wpCfg.blur);
  syncWallpaperUi();
  updateEngineUi();
  startClock();
  bindEvents();
  loadCatalog();
  loadWallpaper(false);
})();
