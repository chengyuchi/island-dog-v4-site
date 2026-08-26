/* ============================================================
   shared/engine.js
   島犬神隊友・決選互動展示站 — 共用引擎（原生 JS，零依賴）

   職責：
     1. hash 路由        #/deck/07、#/sim/route、#/scenario/02，無 hash＝入口
     2. 鍵盤分發         全域 1/2/3/Esc/F；模式可註冊自己的優先處理器
     3. reduced-motion   偵測後在 <body> 掛 .no-motion（動效規格 §6-1）
     4. 舞台縮放         1920×1080 等比置中，四個文件共用
     5. 跨模式回路       記住來源頁碼，返回時回到原頁
     6. 模式載入器       跨文件導向（file:// 下不使用 fetch／ES modules）

   file:// 相容性備註：
     本站為多文件架構，四個模式各自是一份實體 HTML。路由器把「同模式」的
     hash 變更留在原地、把「跨模式」的路由轉為實體導向，因此雙擊直開與
     本機 http 伺服器行為一致。跨文件的暫存狀態走 sessionStorage，
     file:// 下若被封鎖則退回 window.name（同分頁導向間必定保留）。
   ============================================================ */

(function (global) {
  'use strict';

  /* ---------- 模式與文件對照 ---------- */
  var DOCS = {
    entry:    'index.html',
    deck:     'deck/index.html',
    sim:      'sim/index.html',
    scenario: 'scenario/index.html'
  };

  /* 23 頁頁序表：索引 1–18 為 P1–P18，19–23 為附A1–附A5 */
  var DECK_PAGES = [];
  (function buildPages() {
    var i;
    for (i = 1; i <= 18; i++) {
      DECK_PAGES.push({
        index: i,
        id: 'P' + i,
        slug: (i < 10 ? '0' : '') + i,
        label: String(i),
        file: '頁' + (i < 10 ? '0' : '') + i + '.html',
        thumb: 'p' + (i < 10 ? '0' : '') + i + '.jpg'
      });
    }
    for (i = 1; i <= 5; i++) {
      DECK_PAGES.push({
        index: 18 + i,
        id: 'A' + i,
        slug: 'A' + i,
        label: 'A' + i,
        file: '附A' + i + '.html',
        thumb: 'a' + i + '.jpg'
      });
    }
  }());

  /* ---------- 內部狀態 ---------- */
  var state = {
    mode: 'entry',
    root: '',
    handlers: [],
    routeCb: null,
    suppressHash: false
  };

  /* ============================================================
     一、reduced-motion 偵測（動效規格 §6-1）
     ============================================================ */
  var motionQuery = global.matchMedia
    ? global.matchMedia('(prefers-reduced-motion: reduce)')
    : null;

  function noMotion() {
    return !!(motionQuery && motionQuery.matches) ||
           !!(document.body && document.body.classList.contains('no-motion'));
  }

  function syncMotion() {
    if (!document.body) { return; }
    document.body.classList.toggle('no-motion', !!(motionQuery && motionQuery.matches));
  }

  if (motionQuery) {
    if (motionQuery.addEventListener) { motionQuery.addEventListener('change', syncMotion); }
    else if (motionQuery.addListener) { motionQuery.addListener(syncMotion); }
  }

  /* 動效規格 §6-1 要點 3：所有「等動畫播完再做下一步」的排程，
     在降級時一律同步執行，使用者不必白等。 */
  function after(ms, fn) {
    if (noMotion()) { fn(); return null; }
    return global.setTimeout(fn, ms);
  }

  /* ============================================================
     二、跨文件暫存（sessionStorage → window.name 後備）
     ============================================================ */
  function storeSet(key, val) {
    try {
      global.sessionStorage.setItem(key, val);
      return;
    } catch (e) { /* file:// 或隱私模式封鎖，改走 window.name */ }
    var bag = storeBag();
    bag[key] = val;
    global.name = 'OMS:' + JSON.stringify(bag);
  }

  function storeGet(key) {
    try {
      var v = global.sessionStorage.getItem(key);
      if (v !== null) { return v; }
    } catch (e) { /* 忽略 */ }
    var bag = storeBag();
    return Object.prototype.hasOwnProperty.call(bag, key) ? bag[key] : null;
  }

  function storeDel(key) {
    try { global.sessionStorage.removeItem(key); } catch (e) { /* 忽略 */ }
    var bag = storeBag();
    if (Object.prototype.hasOwnProperty.call(bag, key)) {
      delete bag[key];
      global.name = 'OMS:' + JSON.stringify(bag);
    }
  }

  function storeBag() {
    var n = global.name || '';
    if (n.indexOf('OMS:') !== 0) { return {}; }
    try { return JSON.parse(n.slice(4)) || {}; } catch (e) { return {}; }
  }

  /* 跨模式回路：deck 浮動鍵離開前記下來源頁，sim／scenario 用它回到原頁 */
  var RETURN_KEY = 'deck.return';
  function setReturn(slug) { storeSet(RETURN_KEY, slug); }
  function peekReturn() { return storeGet(RETURN_KEY); }
  function clearReturn() { storeDel(RETURN_KEY); }

  /* ============================================================
     三、hash 路由
     ============================================================ */
  function parseHash(hash) {
    var raw = (hash || global.location.hash || '').replace(/^#\/?/, '');
    if (!raw) { return { mode: 'entry', arg: '' }; }
    var parts = raw.split('/');
    var mode = parts.shift();
    if (!Object.prototype.hasOwnProperty.call(DOCS, mode)) {
      return { mode: 'entry', arg: '' };
    }
    return { mode: mode, arg: parts.join('/') };
  }

  function buildHash(mode, arg) {
    if (mode === 'entry') { return '#/'; }
    return '#/' + mode + (arg ? '/' + arg : '');
  }

  function go(mode, arg) {
    if (!Object.prototype.hasOwnProperty.call(DOCS, mode)) { return; }
    var hash = buildHash(mode, arg);
    if (mode === state.mode) {
      if (global.location.hash !== hash) {
        global.location.hash = hash;
      } else if (state.routeCb) {
        state.routeCb(parseHash());
      }
      return;
    }
    global.location.href = state.root + DOCS[mode] + hash;
  }

  /* 僅改寫本模式的 hash（不重繪，供頁碼／步驟同步用） */
  function replaceArg(arg) {
    var hash = buildHash(state.mode, arg);
    if (global.location.hash === hash) { return; }
    state.suppressHash = true;
    if (global.history && global.history.replaceState) {
      global.history.replaceState(null, '', hash);
      state.suppressHash = false;
    } else {
      global.location.hash = hash;
    }
  }

  function onHashChange() {
    if (state.suppressHash) { state.suppressHash = false; return; }
    var route = parseHash();
    if (route.mode !== state.mode) { go(route.mode, route.arg); return; }
    if (state.routeCb) { state.routeCb(route); }
  }

  /* ============================================================
     四、全螢幕
     ============================================================ */
  function toggleFullscreen() {
    var d = document;
    var el = d.documentElement;
    var isFs = d.fullscreenElement || d.webkitFullscreenElement;
    if (isFs) {
      if (d.exitFullscreen) { d.exitFullscreen(); }
      else if (d.webkitExitFullscreen) { d.webkitExitFullscreen(); }
    } else {
      if (el.requestFullscreen) { el.requestFullscreen(); }
      else if (el.webkitRequestFullscreen) { el.webkitRequestFullscreen(); }
    }
  }

  /* ============================================================
     五、鍵盤分發
       模式處理器先跑；回傳 true 代表已吃掉該鍵，全域不再處理。
       依《流程圖》鍵盤規格：
         全域    1 2 3 切模式、Esc 上一層、F 全螢幕
         簡報    ← → / Space 翻頁、T 目錄、N 講者備忘、數字直跳頁碼
         劇場    → 下一節／快進、← 上一節、V 翻面
         模擬    R 重置整段
       其中「數字直跳頁碼」為簡報模式專屬綁定，優先於全域 1/2/3；
       在簡報模式要換模式，先按 Esc 回入口再按 1/2/3。
     ============================================================ */
  function isTypingTarget(el) {
    if (!el) { return false; }
    var tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
  }

  function onKeyDown(ev) {
    if (ev.metaKey || ev.ctrlKey || ev.altKey) { return; }
    if (isTypingTarget(ev.target)) { return; }

    var i;
    for (i = 0; i < state.handlers.length; i++) {
      if (state.handlers[i](ev) === true) { ev.preventDefault(); return; }
    }

    var key = ev.key;
    if (key === '1') { ev.preventDefault(); go('deck', '01'); return; }
    if (key === '2') { ev.preventDefault(); go('sim', 'route'); return; }
    if (key === '3') { ev.preventDefault(); go('scenario', '00'); return; }
    if (key === 'f' || key === 'F') { ev.preventDefault(); toggleFullscreen(); return; }
    if (key === 'Escape') {
      ev.preventDefault();
      if (state.mode !== 'entry') { go('entry', ''); }
    }
  }

  /* ============================================================
     六、舞台縮放：scale = min(可用寬/1920, 可用高/1080)
     ============================================================ */
  function mountStage(wrap, stage) {
    function fit() {
      var w = wrap.clientWidth;
      var h = wrap.clientHeight;
      if (!w || !h) { return; }
      stage.style.setProperty('--scale', String(Math.min(w / 1920, h / 1080)));
    }
    if (global.ResizeObserver) { new global.ResizeObserver(fit).observe(wrap); }
    global.addEventListener('resize', fit, false);
    fit();
    return fit;
  }

  /* ============================================================
     七、模式載入器
     ============================================================ */
  function init(opts) {
    opts = opts || {};
    state.mode = opts.mode || 'entry';
    state.root = opts.root || '';
    state.routeCb = opts.onRoute || null;

    syncMotion();
    global.addEventListener('hashchange', onHashChange, false);
    document.addEventListener('keydown', onKeyDown, false);

    var route = parseHash();
    if (route.mode !== state.mode) {
      if (route.mode === 'entry' && state.mode !== 'entry') {
        /* 直接開啟子模式文件但沒帶 hash：補上正規 hash，留在原地 */
        replaceArg(opts.defaultArg || '');
        route = parseHash();
      } else {
        go(route.mode, route.arg);
        return;
      }
    }
    if (state.routeCb) { state.routeCb(route); }
  }

  /* ============================================================
     八、共用小工具
     ============================================================ */
  function deckPageBySlug(slug) {
    var i;
    if (!slug) { return null; }
    var norm = String(slug).toUpperCase();
    for (i = 0; i < DECK_PAGES.length; i++) {
      if (DECK_PAGES[i].slug.toUpperCase() === norm) { return DECK_PAGES[i]; }
    }
    var n = parseInt(slug, 10);
    if (n >= 1 && n <= DECK_PAGES.length) { return DECK_PAGES[n - 1]; }
    return null;
  }

  function clamp(n, lo, hi) { return n < lo ? lo : (n > hi ? hi : n); }

  global.Site = {
    DOCS: DOCS,
    DECK_PAGES: DECK_PAGES,
    init: init,
    go: go,
    replaceArg: replaceArg,
    parseHash: parseHash,
    buildHash: buildHash,
    toggleFullscreen: toggleFullscreen,
    noMotion: noMotion,
    after: after,
    mountStage: mountStage,
    deckPageBySlug: deckPageBySlug,
    clamp: clamp,
    setReturn: setReturn,
    peekReturn: peekReturn,
    clearReturn: clearReturn,
    onKey: function (fn) { state.handlers.push(fn); }
  };

}(window));
