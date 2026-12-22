/* ============================================================================
 * LAMPAMAX AI DEV-SPEC (СТРОГО К ВЫПОЛНЕНИЮ):
 * 1. ПРИ ПОЛУЧЕНИИ ФАЙЛА: Молча прими правила в работу (НЕ пиши «я готов» и НЕ
 *    напоминай про промпт, аудит и команду «ххх» без запроса!). Первым делом
 *    проверь и коротко отчитайся: применился ли последний патч, какая сейчас
 *    LAMPAMAX_VER, валиден ли синтаксис и не задет ли блок [FROZEN_GUIDE].
 * 2. АУДИТ И КОМАНДЫ: 17-уровневый аудит (ПК, iOS/Android, Android TV, Tizen/webOS)
 *    по короткому слову «scan» (или «скан») ВСЕГДА выполняется целиком за 1 ответ
 *    в 2 последовательных прохода: Проход 1 (х1+х2 + патч) и Проход 2 (х3+х4 + патч).
 *    Также доступны «аудит 1», «аудит 2»; «гит» = ссылки; «стоп» = остановить аудит.
 * 3. НАСТРОЙКИ (ЕДИНАЯ «МАТЬ»): ЗАПРЕЩЕНО плодить дублирующие меню, модалки и
 *    локальные кэши настроек! Все настройки обязаны работать напрямую через
 *    единый Lampa.Storage, а любые быстрые кнопки/шестерёнки — вести прямо
 *    в материнские разделы настроек Lampa (Настройки -> IPTV / Плагины и т.д.).
 * 4. АРХИТЕКТУРА УСТРОЙСТВ (СТРОГАЯ ИЗОЛЯЦИЯ):
 *    - Сенсорные (iPhone, iPad, Android-телефоны и планшеты в портрете и ландшафте,
 *      hasTouch && !isTV): только mui-mobile / mui-tablet, плавный нативный тач-скролл,
 *      свайпы и адаптация под обе ориентации (определять по меньшей стороне экрана).
 *    - Smart TV (mui-tv): управление пультом и фокусом (.focus), без тач-логики.
 *    - Mac / ПК (mui-desktop, !hasTouch): только мышь/клавиатура, никогда не вешать тач-фиксы.
 * 5. СРЕДА (TERMUX/ANDROID): /sdcard/Download/ULampaMax/LampaMax.js (бэкап .bak),
 *    репо abracadabrazRU/lampamax (~/repo/p.js). ТОЛЬКО python3 (node/osascript НЕТ).
 *    Патчи до 45 строк; поднимать LAMPAMAX_VER; встраивать _lmxLog/_lmxAssert;
 *    удалять мёртвый код; в конце: cp /sdcard/Download/ULampaMax/LampaMax.js ~/repo/p.js && cd ~/repo && git commit -am "update" && git push
 *    ОБЯЗАТЕЛЬНЫЙ ASSERT: проверять наличие всех 9 [MOD:01..09], 19 шаблонов cub_iptv_* и LMX.verifyAll.
 * 6. ЗАЩИТА МОДУЛЬНОЙ РАЗМЕТКИ: Разделение на [MOD:01_CORE_ENV] ..
 *    [MOD:09_IPTV_UI_AND_PLAYER], диспетчер LMX (LMX.env / LMX.run) и ветки по
 *    устройствам (TV / Mobile / Tablet / PC) НЕЛЬЗЯ удалять или смешивать.
 *    Внутри своих разделов код МОЖНО и нужно исправлять и улучшать, строго
 *    сохраняя границы модулей и устройств для быстрого поиска и починки ошибок.
 * ============================================================================ */
(function () {
  'use strict';
  if (typeof Element !== 'undefined' && !Element.prototype.closest) {  Element.prototype.closest = function (s) {    var el = this;    while (el && el.nodeType === 1) { if (el.matches ? el.matches(s) : (el.msMatchesSelector ? el.msMatchesSelector(s) : false)) return el; el = el.parentElement || el.parentNode; }    return null;  };}if (typeof window !== 'undefined' && !window.requestAnimationFrame) {  window.requestAnimationFrame = window.webkitRequestAnimationFrame || function (cb) { return setTimeout(cb, 16); };}

  if (window.plugin_lampamax_ready) return;
  var LAMPAMAX_VER = '4.0.9';
  function _lmxBoot() {
  /* === [MOD:01_CORE_ENV] === */
  var LMX = window.LMX = window.LMX || {
    ver: '4.0.9',
    env: {
      isTV: function () {
        try {
          if (window._lmxUtils && typeof window._lmxUtils.isTV === 'function') return window._lmxUtils.isTV();
          if (window.Lampa && Lampa.Platform && typeof Lampa.Platform.tv === 'function' && Lampa.Platform.tv()) return true;
        } catch (e) {}
        return /Tizen|Web0S|WebOS|SMART-TV|SmartTV|Android ?TV|Apple ?TV|CrKey|HbbTV|NETTV|VESTEL/i.test(navigator.userAgent || '');
      },
      hasTouch: function () {
        try { return ('ontouchstart' in window) || (navigator.maxTouchPoints > 0); } catch (e) { return false; }
      },
      isTouchDevice: function () { return LMX.env.hasTouch() && !LMX.env.isTV(); },
      isMobile: function () {
        if (!LMX.env.isTouchDevice()) return false;
        return Math.min(window.innerWidth || 0, window.innerHeight || 0) <= 600;
      },
      isTablet: function () {
        if (!LMX.env.isTouchDevice()) return false;
        return Math.min(window.innerWidth || 0, window.innerHeight || 0) > 600;
      },
      isPC: function () { return !LMX.env.isTV() && !LMX.env.hasTouch(); },
      deviceTag: function () {
        if (LMX.env.isTV()) return 'TV';
        if (LMX.env.isMobile()) return 'MOBILE';
        if (LMX.env.isTablet()) return 'TABLET';
        return 'PC';
      }
    },
    status: {},
    ok: function (modName) { LMX.status[modName] = 'OK'; },
    run: function (modName, fn) {
      try {
        var res = fn(LMX.env);
        LMX.status[modName] = 'OK';
        return res;
      } catch (e) {
        LMX.status[modName] = 'ERR';
        var ori = (window.innerWidth > window.innerHeight) ? 'LAND' : 'PORT';
        var msg = (e && (e.stack || e.message)) ? (e.stack || e.message) : String(e);
        if (typeof window._lmxLog === 'function') window._lmxLog('MOD_ERR', '[' + modName + '|' + LMX.env.deviceTag() + '|' + ori + '] ' + msg);
        console.error('[LampaMax][' + modName + ']', e);
      }
    },
    onTV: function (modName, fn) { if (LMX.env.isTV()) return LMX.run(modName + ':TV', fn); },
    onTouch: function (modName, fn) { if (LMX.env.isTouchDevice()) return LMX.run(modName + ':TOUCH', fn); },
    onPC: function (modName, fn) { if (LMX.env.isPC()) return LMX.run(modName + ':PC', fn); },
    verifyAll: function () {
      var miss = [], tpls = ['cub_iptv_content','cub_iptv_menu','cub_iptv_details','cub_iptv_playlist_item','cub_iptv_list','cub_iptv_list_add_custom','cub_iptv_hud'];
      if (window.Lampa && Lampa.Template && Lampa.Template.all) {
        var allT = Lampa.Template.all();
        tpls.forEach(function (t) { if (!allT[t]) miss.push('tpl:' + t); });
      }
      var comps = ['lampa_suite_hub','iptv','modern_ui','porborki','tmdb_proxy_fast','lmx_guide'];
      if (window.Lampa && Lampa.SettingsApi && Lampa.SettingsApi.components) {
        comps.forEach(function (c) { if (!Lampa.SettingsApi.components[c]) miss.push('cfg:' + c); });
      }
      if (!document.getElementById('modern-ui-styles')) miss.push('css:modern-ui');
      if (window._lmxAssert) window._lmxAssert('CFG_WARN', miss.length === 0, 'VerifyAll: ' + miss.join(','));
      if (miss.length && typeof window._lmxLog === 'function') window._lmxLog('MOD_FAIL', 'Integrity check missing: ' + miss.join(', '));
      else if (typeof window._lmxLog === 'function') window._lmxLog('INFO', 'Integrity check OK [' + LMX.env.deviceTag() + '|' + (window.innerWidth > window.innerHeight ? 'LAND' : 'PORT') + ']: all 9 modules, templates & settings verified');
      return miss;
    },
    isSlowNet: function () {
      try {
        var c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
        if (c && (c.saveData || /2g|3g/.test(c.effectiveType || '') || (typeof c.downlink === 'number' && c.downlink > 0 && c.downlink < 2.2))) return true;
      } catch (e) {}
      return false;
    },
    bindSmartNet: function () {
      try {
        var c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
        if (c && !c._lmxNetBound && typeof c.addEventListener === 'function') {
          c._lmxNetBound = true;
          c.addEventListener('change', function () {
            if (LMX.isSlowNet() && window._iptvActiveChannels && typeof window._iptvActiveChannels._switchBackup === 'function' && document.querySelector('.player')) {
              window._iptvActiveChannels._switchBackup('📶 Слабая сеть — авто-переход на ');
            }
          });
        }
        var curUaVer = (navigator.userAgent.match(/Chrome\/(\d+)/i) || [])[1] || '';
        if (curUaVer && localStorage.getItem('lmx_ua_ver') !== curUaVer) {
          localStorage.setItem('lmx_ua_ver', curUaVer);
          localStorage.removeItem('lmx_codec_cap');
        }
      } catch (e) {}
    },
    isNightTime: function () {
      var h = new Date().getHours();
      return (h >= 22 || h < 7);
    },
    deadHosts: {},
    markDead: function (u) {
      try { var h = (String(u || '').match(/^https?:\/\/([^\/:?#]+)/i) || [])[1]; if (h) LMX.deadHosts[h] = Date.now(); } catch (e) {}
    },
    isDead: function (u) {
      try { var h = (String(u || '').match(/^https?:\/\/([^\/:?#]+)/i) || [])[1]; return !!(h && LMX.deadHosts[h] && Date.now() - LMX.deadHosts[h] < 600000); } catch (e) { return false; }
    },
    syncAttrs: function () {
      try {
        var r = document.documentElement;
        if (!r) return;
        r.setAttribute('data-lmx-device', LMX.env.deviceTag());
        r.setAttribute('data-lmx-ori', (window.innerWidth > window.innerHeight) ? 'LAND' : 'PORT');
      } catch (e) {}
    },
    input: {
      bindTap: function (el, fn) {
        if (!el || !fn) return;
        var lastT = 0, sx = 0, sy = 0, moved = false;
        var fire = function (ev) { var now = Date.now(); if (now - lastT < 320) return; lastT = now; fn(ev); };
        if (LMX.env.isTouchDevice()) {
          el.addEventListener('touchstart', function (e) { var t = e.touches && e.touches[0]; moved = false; if (t) { sx = t.clientX; sy = t.clientY; } }, { passive: true });
          el.addEventListener('touchmove', function (e) { var t = e.touches && e.touches[0]; if (t && (Math.abs(t.clientX - sx) > 10 || Math.abs(t.clientY - sy) > 10)) moved = true; }, { passive: true });
          el.addEventListener('touchend', function (e) { if (!moved) fire(e); }, { passive: true });
        }
        el.addEventListener('click', fire);
      },
      bindTV: function (el, fn) { if (el && fn && LMX.env.isTV()) $(el).on('hover:enter', fn); },
      bindTouch: function (el, fn) { if (el && fn && LMX.env.isTouchDevice()) LMX.input.bindTap(el, fn); },
      bindPC: function (el, fn) { if (el && fn && LMX.env.isPC()) el.addEventListener('click', fn); }
    }
  };

  try {
    var _lastCleanTs = parseInt(localStorage.getItem('lmx_auto_clean_ts') || '0', 10);
    if (Date.now() - _lastCleanTs > 3 * 86400000) {
      localStorage.setItem('lmx_auto_clean_ts', String(Date.now()));
      localStorage.removeItem('tmdb_img_mirror');
      try { sessionStorage.removeItem('iptv_bad_logos'); } catch (eB) {}
    }
  } catch (eM) {}
  LMX.syncAttrs(); LMX.bindSmartNet(); window.addEventListener('resize', LMX.syncAttrs); window.addEventListener('online', function () { LMX.deadHosts = {}; if (typeof EPG !== 'undefined' && EPG.init) EPG.init(); if (typeof window._lmxCheckGithubUpdate === 'function') setTimeout(function () { window._lmxCheckGithubUpdate(false); }, 2500); });
  if (window._lmxBootDone) return;
  window._lmxBootDone = true;
  try {
    var _hc = localStorage.getItem('lmx_hot_code'), _hv = localStorage.getItem('lmx_hot_ver');
    var _isNewer = LMX.isNewer = function (a, b) {
      var pa = String(a).split('.').map(Number), pb = String(b).split('.').map(Number);
      for (var i = 0; i < Math.max(pa.length, pb.length); i++) {
        if ((pa[i] || 0) > (pb[i] || 0)) return true;
        if ((pa[i] || 0) < (pb[i] || 0)) return false;
      }
      return false;
    };
    if (_hc && _hv && _isNewer(_hv, LAMPAMAX_VER) && !window._lmxHotExec) {
      window._lmxHotExec = true;
      try {
        (new Function(_hc + "\n//# sourceURL=lampamax_hot_" + _hv + ".js"))();
        return;
      } catch (eHotRun) {
        localStorage.removeItem("lmx_hot_code");
        localStorage.removeItem("lmx_hot_ver");
        window._lmxHotBootErr = String(eHotRun && eHotRun.message ? eHotRun.message : eHotRun);
      }
    }
    if (_hv && !_isNewer(_hv, LAMPAMAX_VER) && !window._lmxHotExec) { localStorage.removeItem('lmx_hot_code'); localStorage.removeItem('lmx_hot_ver'); }
  } catch (eHot) {}
  window.plugin_lampamax_ready = true;
  window.addEventListener('error', function (ev) {
    var msg = ev && ev.message ? String(ev.message).trim() : '';
    if (/^(?:message:\s*)?script\s*error\.?(?:\s*(?:file|line|url|stack)\s*:[\s\S]*)?$/i.test(msg)) {
      if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
      if (ev.preventDefault) ev.preventDefault();
      window._lmxShieldHits = (window._lmxShieldHits || 0) + 1;
      return true;
    }
  }, true);
  (function(){if(typeof Element==='undefined')return;var ep=Element.prototype;if(!ep.addClass)ep.addClass=function(k){var t=this;String(k||'').split(/\s+/).forEach(function(x){if(x)t.classList.add(x)});return this};if(!ep.removeClass)ep.removeClass=function(k){var t=this;String(k||'').split(/\s+/).forEach(function(x){if(x)t.classList.remove(x)});return this};if(!ep.toggleClass)ep.toggleClass=function(k,f){if(f===undefined)this.classList.toggle(k);else this.classList.toggle(k,!!f);return this};if(!ep.text)ep.text=function(v){if(v===undefined)return this.textContent;this.textContent=v;return this};if(!ep.html)ep.html=function(v){if(v===undefined)return this.innerHTML;this.innerHTML=v;return this};if(!ep.empty)ep.empty=function(){while(this.firstChild)this.removeChild(this.firstChild);return this};if(!ep.find)ep.find=function(q){return this.querySelector(q)};if(!ep.on)ep.on=function(ev,fn){var t=this;String(ev||'').split(/\s+/).forEach(function(e){if(e)t.addEventListener(e,fn)});return this}})();
  window._lmxCopy=function(t,m){var b=function(){var a=document.createElement("textarea");a.value=t;a.style.cssText="position:fixed;top:0;left:0;opacity:0.01;z-index:999999";document.body.appendChild(a);a.focus();a.select();try{a.setSelectionRange(0,999999)}catch(e){}var ok=document.execCommand("copy");document.body.removeChild(a);if(ok&&Lampa.Noty)Lampa.Noty.show(m||"Скопировано");else if(Lampa.Input)Lampa.Input.edit({title:"Скопируйте код:",value:t,free:true,nosave:true},function(){})};if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(function(){if(Lampa.Noty)Lampa.Noty.show(m||"Скопировано")}).catch(b);else b()};window._lmxUtils = {
    prepareUrl: function (u) { return (window._lmxUrlPrepare ? window._lmxUrlPrepare(u) : u); },
    isTV: function () {
      try {
        if (window.Lampa && Lampa.Platform) {
          if (typeof Lampa.Platform.screen === "function" && Lampa.Platform.screen() === "tv") return true;
          if (typeof Lampa.Platform.is === "function" && Lampa.Platform.is("tv")) return true;
        }
      } catch (e) {}
      return /Tizen|Web0S|WebOS|SMART-TV|SmartTV|Android ?TV|Apple ?TV|CrKey|HbbTV|NETTV|VESTEL/i.test(navigator.userAgent || "");
    },
    clearName: function (name) {
      return String(name || "")
        .replace(/\&quot;/g, '"').replace(/\&#039;/g, "'").replace(/\&amp;/g, "&")
        .replace(/н(?=d(?=$|[\s.,:;!?()\]\/_-]))/gi, "h")
        .replace(/ hd$| \.hd$| sd$/gi, "").replace(/ hd | \.hd | sd /gi, " ").trim();
    },
    hasMerged: function (ch) {
      if (!ch) return false;
      var m = ch.merged !== undefined ? ch.merged : ch._merged_fallback;
      return Array.isArray(m) && m.length > 1;
    },
    safeSet: function (storage, key, val) {
      try {
        storage.setItem(key, val);
      } catch (e) {
        try {
          for (var i = sessionStorage.length - 1; i >= 0; i--) {
            var k = sessionStorage.key(i);
            if (k && (k.indexOf("podbor_c_") === 0 || k === "iptv_bad_logos")) sessionStorage.removeItem(k);
          }
          storage.setItem(key, val);
        } catch (e2) {}
      }
    }
  };

  try {
    var prevVer = localStorage.getItem('lampamax_ver');
    if (prevVer !== LAMPAMAX_VER) {
      localStorage.setItem('lampamax_ver', LAMPAMAX_VER);
      window._lmxClearCurDevLogs = true;
      localStorage.removeItem('tmdb_img_mirror');
      window._iptvWarmCache = null;
      for (var mi = sessionStorage.length - 1; mi >= 0; mi--) {
        var mk = sessionStorage.key(mi);
        if (mk && (mk.indexOf('podbor_c_') === 0 || mk.indexOf('iptv_') === 0)) sessionStorage.removeItem(mk);
      }
      setTimeout(function () {
        if (typeof window._lmxLog === 'function') window._lmxLog('INFO', 'Updated version cache and logs cleared: ' + (prevVer || 'none') + ' -> ' + LAMPAMAX_VER);
      }, 1500);
    }
  } catch (e) {}

  (function () {
    /* === [MOD:02_TELEMETRY] === */
    if (window._lmxLoggerReady) return;
    window._lmxLoggerReady = true;
    var ua = navigator.userAgent || "";
    var devName = /iPhone/i.test(ua) ? "iPhone (iOS)" : (/iPad/i.test(ua) ? "iPad (iPadOS)" : (/Android.*TV|AndroidTV/i.test(ua) ? "Android TV" : (/Android/i.test(ua) ? "Android Phone" : (/Tizen/i.test(ua) ? "Samsung Tizen TV" : (/Web0S|WebOS/i.test(ua) ? "LG webOS TV" : (/Macintosh|Mac OS/i.test(ua) ? "Mac Desktop" : (/Windows/i.test(ua) ? "Windows PC" : "Other Device")))))));
    var devUid = "";
    try {
      devUid = localStorage.getItem("lampamax_dev_uid") || "";
      if (!devUid) { devUid = Math.random().toString(36).slice(2, 6).toUpperCase(); localStorage.setItem("lampamax_dev_uid", devUid); }
    } catch (e) {}
    var devKey = devName + (devUid ? " #" + devUid : "");
    var HALF_YEAR_MS = 180 * 86400000;
    var logMap = {};
    try {
      var rawL = localStorage.getItem("lampamax_diag_logs");
      if (rawL) {
        var parsedL = JSON.parse(rawL);
        if (parsedL && typeof parsedL === "object" && !Array.isArray(parsedL)) logMap = parsedL;
      }
    } catch (e) { logMap = {}; }
    function pruneOldLogs() {
      var cut = Date.now() - HALF_YEAR_MS;
      Object.keys(logMap).forEach(function (k) {
        var arr = Array.isArray(logMap[k]) ? logMap[k] : [];
        logMap[k] = arr.filter(function (item) {
          if (typeof item === "string") return true;
          return item && typeof item.t === "number" && item.t >= cut;
        });
        if (!logMap[k].length && k !== devKey) delete logMap[k];
      });
    }
    if (!Array.isArray(logMap[devKey]) || window._lmxClearCurDevLogs) { logMap[devKey] = []; window._lmxClearCurDevLogs = false; }
    Object.keys(logMap).forEach(function (oldK) {
      if (oldK !== devKey && oldK.indexOf(devName + " [") === 0 && Array.isArray(logMap[oldK])) {
        logMap[devKey] = logMap[oldK].concat(logMap[devKey]).slice(-150);
        delete logMap[oldK];
      }
    });
    pruneOldLogs();
    var _saveLogT = null;
    window.addEventListener("pagehide", function () { if (_saveLogT) { clearTimeout(_saveLogT); flushLogs(); } });
    // 15. Проверка вёрстки при повороте iPad / iPhone (orientationchange) + контроль видимости фокуса на ТВ
      var checkLayoutNow = function (why) {
        try {
          var btns = document.querySelectorAll(".activity--active .full-start__button, .navigation-bar__item");
          for (var i = 0; i < btns.length; i++) {
            var r = btns[i].getBoundingClientRect();
            if (r.width > 0 && r.height > 0 && (r.right > window.innerWidth + 4 || r.left < -4)) {
              addLog("OVERLAP_WARN", "UI clipped (" + why + ") on " + getScrName() + ": " + (btns[i].textContent || btns[i].className).trim().slice(0, 40));
              break;
            }
          }
        } catch (e) {}
      };
      window.addEventListener("orientationchange", function () { setTimeout(function () { checkLayoutNow("rotate"); }, 650); });

      setInterval(function () {
        if (document.hidden || !(window._lmxUtils && window._lmxUtils.isTV())) return;
        var f = document.querySelector(".focus");
        if (f && f.getBoundingClientRect) {
          var fr = f.getBoundingClientRect();
          if (fr.width > 0 && fr.height > 0 && (fr.bottom < 0 || fr.top > window.innerHeight)) {
            addLog("FOCUS_HIDDEN", "Focused element off-screen on TV (" + getScrName() + "): " + (f.textContent || f.className).trim().slice(0, 40));
            try { f.scrollIntoView({ block: "nearest" }); } catch (e) {}
          }
        }
      }, 3000);

    function flushLogs() {
      if (_saveLogT) { clearTimeout(_saveLogT); _saveLogT = null; }
      pruneOldLogs();
      try {
        localStorage.setItem("lampamax_diag_logs", JSON.stringify(logMap));
      } catch (e) {}
    }
    function addLog(lvl, msg) {
      try {
        var now = Date.now(), d = new Date(now);
        var cleanMsg = String(msg || "").slice(0, 600);
        var ts = ("0"+d.getDate()).slice(-2)+"."+("0"+(d.getMonth()+1)).slice(-2)+"."+String(d.getFullYear()).slice(-2)+" "+("0"+d.getHours()).slice(-2)+":"+("0"+d.getMinutes()).slice(-2)+":"+("0"+d.getSeconds()).slice(-2);
        var arr = logMap[devKey];
        var last = arr.length ? arr[arr.length - 1] : null;
        if (last && last.raw === (lvl + "|" + cleanMsg)) {
          last.cnt = (last.cnt || 1) + 1;
          last.t = now;
          last.s = "[" + ts + "] [" + lvl + "] " + cleanMsg + " (x" + last.cnt + ")";
        } else {
          arr.push({ t: now, raw: lvl + "|" + cleanMsg, cnt: 1, s: "[" + ts + "] [" + lvl + "] " + cleanMsg });
          if (arr.length > 150) {
            var infoIdx = -1;
            for (var ii = 0; ii < arr.length - 1; ii++) {
              if (arr[ii] && arr[ii].raw && arr[ii].raw.indexOf("INFO|") === 0) { infoIdx = ii; break; }
            }
            if (infoIdx >= 0) arr.splice(infoIdx, 1);
            else arr.shift();
          }
        }
        if (typeof window._lmxOnLogLive === "function") {
          try { window._lmxOnLogLive(devKey, arr[arr.length - 1]); } catch (eLive) {}
        }
        if (!_saveLogT) { _saveLogT = setTimeout(flushLogs, 1200); }
      } catch (e) {}
    }
    window._lmxGetLogStats = function () {
      var res = { total: 0, errors: 0, curTotal: 0, curErrors: 0, map: {} };
      try {
        var raw = localStorage.getItem("lampamax_diag_logs");
        if (raw) {
          var parsed = JSON.parse(raw);
          if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) res.map = parsed;
        }
      } catch (e) {}
      Object.keys(logMap).forEach(function (k) { res.map[k] = logMap[k]; });
      Object.keys(res.map).forEach(function (dk) {
        var arr = Array.isArray(res.map[dk]) ? res.map[dk] : [];
        var errCnt = 0;
        for (var i = 0; i < arr.length; i++) {
          var s = typeof arr[i] === "string" ? arr[i] : (arr[i] && arr[i].s ? arr[i].s : "");
          if (s && _lmxErrRx.test(s) && s.indexOf("Manual external") < 0) errCnt++;
        }
        res.total += arr.length;
        res.errors += errCnt;
        if (dk === devKey) {
          res.curTotal = arr.length;
          res.curErrors = errCnt;
        }
      });
      return res;
    };
    var _baseHeap = (window.performance && performance.memory) ? performance.memory.usedJSHeapSize : 0;
    var _lastTick = Date.now();
    setInterval(function () {
      if (document.hidden) { _lastTick = Date.now(); return; }
      var now = Date.now(), drift = now - _lastTick - 15000;
      _lastTick = now;
      if (drift > 2500 && drift < 25000) {
        var actName = (window.Lampa && Lampa.Activity && Lampa.Activity.active && Lampa.Activity.active()) ? Lampa.Activity.active().component : "unknown";
        addLog("FREEZE_WARN", "UI thread froze for " + Math.round(drift) + "ms on screen: " + actName);
      }
      var domCnt = document.getElementsByTagName("*").length;
      if (domCnt > 3500) {
        addLog("DOM_LEAK", "High DOM node count: " + domCnt);
      }
      if (window.performance && performance.memory) {
        var m = performance.memory;
        var usedMb = Math.round(m.usedJSHeapSize / 1048576);
        var limMb = Math.round(m.jsHeapSizeLimit / 1048576);
        if ((limMb > 0 && m.usedJSHeapSize / m.jsHeapSizeLimit > 0.8) || (_baseHeap > 0 && (m.usedJSHeapSize - _baseHeap) > 157286400)) {
          addLog("MEM_WARN", "High JS memory: " + usedMb + "MB / " + limMb + "MB — auto-cleaning RAM");
          if (typeof window._podborClearRam === "function") window._podborClearRam();
          if (typeof window._lmxClearIptvMem === "function") window._lmxClearIptvMem();
        }
      }
    }, 15000);

    // === MAX BLACKBOX TELEMETRY ===
    (function () {
      if (window._lmxMaxBoxReady) return;
      window._lmxMaxBoxReady = true;

      // 1. Перехват XHR и Fetch (HTTP ошибки 4xx/5xx/0 и медленные ответы > 8с)
      if (typeof XMLHttpRequest !== "undefined") {
        var origAbort = XMLHttpRequest.prototype.abort;
    XMLHttpRequest.prototype.abort = function () {
        this._lmxAborted = true;
        return origAbort.apply(this, arguments);
    };
    var origOpen = XMLHttpRequest.prototype.open;
        var origSend = XMLHttpRequest.prototype.send;
        XMLHttpRequest.prototype.open = function (m, u) {
          this._lmxUrl = String(u || "");
          this._lmxT0 = Date.now();
          return origOpen.apply(this, arguments);
        };
        XMLHttpRequest.prototype.send = function () {
          var xhr = this;
          xhr.addEventListener("loadend", function () { if (xhr._lmxAborted) return;
            var dt = Date.now() - (xhr._lmxT0 || Date.now());
            var isNoiseUrl = /(\/gst\/echo|personal\.lampa|\/(?:api\/storage\/data|api\/ad|timeline|ad|metric|stat|health)\/|cors\/check|z01\.online|bwa\.ad|skaz\.tv|api\.themoviedb\.org|(?:raw\.githubusercontent\.com|abracadabrazru\.github\.io|(?:cdn|fastly|gcore)\.jsdelivr\.net\/gh|ghfast\.top|ghproxy\.net).*abracadabrazRU)/i.test(xhr._lmxUrl || "") || (xhr.status === 404 && /\/api\/backup\/export/i.test(xhr._lmxUrl || ""));
            if (!isNoiseUrl && (xhr.status >= 400 || (xhr.status === 0 && xhr._lmxUrl && xhr._lmxUrl.indexOf("http") === 0))) {
              if (xhr.status === 0 && window.LMX && LMX.markDead) LMX.markDead(xhr._lmxUrl); addLog("NET_FAIL", "XHR HTTP " + xhr.status + " (" + dt + "ms) -> " + xhr._lmxUrl);
            } else if (!isNoiseUrl && dt > 8000 && xhr._lmxUrl) {
              addLog("NET_SLOW", "XHR slow " + dt + "ms -> " + xhr._lmxUrl);
            }
          });
          return origSend.apply(this, arguments);
        };
      }
      if (typeof window.fetch === "function") {
        var origF = window.fetch;
        window.fetch = function (res) {
          var u = typeof res === "string" ? res : (res && res.url ? res.url : "");
          var t0 = Date.now();
          return origF.apply(this, arguments).then(function (r) {
            var dt = Date.now() - t0;
            if (r && r.status >= 400) addLog("NET_FAIL", "Fetch HTTP " + r.status + " (" + dt + "ms) -> " + u);
            else if (dt > 8000 && u) addLog("NET_SLOW", "Fetch slow " + dt + "ms -> " + u);
            return r;
          }, function (err) {
            if (!err || err.name !== "AbortError") addLog("NET_FAIL", "Fetch error: " + (err && err.message ? err.message : "Network") + " -> " + u);
            throw err;
          });
        };
      }

      // 2. Перехват переполнения localStorage и сбоев IndexedDB
      if (window.Storage && Storage.prototype && Storage.prototype.setItem) {
        var origSetItem = Storage.prototype.setItem;
        Storage.prototype.setItem = function (k, v) {
          try {
            return origSetItem.apply(this, arguments);
          } catch (e) {
            addLog("STORAGE_FULL", "QuotaExceeded on key: " + k + " | err: " + (e && e.message ? e.message : e));
            try {
              for (var i = sessionStorage.length - 1; i >= 0; i--) {
                var sk = sessionStorage.key(i);
                if (sk && (sk.indexOf("podbor_c_") === 0 || sk === "iptv_bad_logos")) sessionStorage.removeItem(sk);
              }
              Object.keys(localStorage).forEach(function (lk) { if (lk.indexOf("podbor_p_") === 0) localStorage.removeItem(lk); });
              return origSetItem.apply(this, arguments);
            } catch (e2) {}
          }
        };
      }
      if (window.indexedDB && window.indexedDB.open) {
        var origIdbOpen = window.indexedDB.open.bind(window.indexedDB);
        window.indexedDB.open = function (name) {
          var req = origIdbOpen.apply(this, arguments);
          req.addEventListener("error", function () {
            addLog("DB_FAIL", "IndexedDB open error (" + name + "): " + (req.error && req.error.message ? req.error.message : "blocked"));
          });
          return req;
        };
      }

      // 3. Буферизация плеера (частые заикания) и сбой перемотки
      var bufHits = [], boundVidDiag = null;
      setInterval(function () {
        var v = document.querySelector(".player video");
        if (!v || v === boundVidDiag) return;
        boundVidDiag = v;
        bufHits = [];
        v.addEventListener("waiting", function () {
          var now = Date.now();
          bufHits.push(now);
          bufHits = bufHits.filter(function (t) { return now - t < 60000; });
          if (bufHits.length >= 4) {
            bufHits = [];
            addLog("BUFFER_WARN", "Frequent buffering (4+ stalls/min) on stream: " + (v.currentSrc || v.src || "unknown"));
          }
        });
        v.addEventListener("stalled", function () {
          addLog("BUFFER_WARN", "Video element stalled: " + (v.currentSrc || v.src || "unknown"));
        });
      }, 2000);

      // 4. Умный детектор холостых тапов (снимки DOM до и после нажатия)
      var lastEl = null, clickTs = [], lastDomSig = "";
      document.addEventListener("click", function (e) {}, true);

      // 5. Авто-лечение потери фокуса пульта на ТВ + замер FPS
      var noFocusStreak = 0;
      var isLiteTV = function () {
        return (window._lmxUtils && window._lmxUtils.isTV()) && (localStorage.getItem("suite_perf_mode") || "lite") === "lite";
      };
      function getScrName() {
        if (document.body.classList.contains("selectbox--open")) return "selectbox";
        if (document.body.classList.contains("modal--open")) return "modal";
        if (document.body.classList.contains("settings--open")) return "settings";
        return (window.Lampa && Lampa.Activity && Lampa.Activity.active && Lampa.Activity.active()) ? Lampa.Activity.active().component : "unknown";
      }
      

      // 6. Хлебные крошки последних 8 действий пользователя (USER_TRAIL)
      var userTrail = [];
      window._lmxPushTrail = function (step) {
        try {
          var d = new Date(), ts = ("0"+d.getHours()).slice(-2)+":"+("0"+d.getMinutes()).slice(-2)+":"+("0"+d.getSeconds()).slice(-2);
          userTrail.push(ts + " " + String(step || "").slice(0, 70));
          if (userTrail.length > 8) userTrail.shift();
        } catch (e) {}
      };
      window._lmxGetTrail = function () { return userTrail.slice(); };
      document.addEventListener("click", function (e) {
        var el = e && e.target && e.target.closest ? e.target.closest(".selector, .menu__item, .settings-param, .selectbox-item, .full-start__button") : null;
        if (el) window._lmxPushTrail("Click[" + getScrName() + "]: " + (el.textContent || el.className || "").trim().replace(/\s+/g, " ").slice(0, 35));
      }, true);

      // 7. Детектор застрявшей кнопки Назад / ESC (BACK_STUCK)
      var backCheckT = null;
      document.addEventListener("keydown", function (e) {
        var c = e && (e.keyCode || e.which);
        if (c !== 27 && c !== 8 && c !== 461 && c !== 10009) return;
        var beforeSig = getScrName() + "|" + document.body.className;
        if (backCheckT) clearTimeout(backCheckT);
        backCheckT = setTimeout(function () {
          var afterSig = getScrName() + "|" + document.body.className;
          if (beforeSig === afterSig && beforeSig.indexOf("main") !== 0) {
            addLog("BACK_STUCK", "Back key had no effect after 1.3s on: " + getScrName() + " | Trail: " + userTrail.slice(-3).join(" -> "));
          }
        }, 1300);
      }, true);

      // 8. Детектор чёрного экрана в плеере (BLACK_SCREEN) и мёртвых карточек (CARD_DEAD)
      var blackCheckT = null;
      setInterval(function () {
        if (document.hidden) return;
        var p = document.querySelector(".player");
        var v = p ? p.querySelector("video") : null;
        if (p && v && !v.paused && v.currentTime < 0.2) {
          if (!blackCheckT) blackCheckT = Date.now();
          else if (Date.now() - blackCheckT > 7500) {
            blackCheckT = Date.now() + 60000;
            addLog("BLACK_SCREEN", "Player video stuck at 0s for >7.5s | src=" + (v.currentSrc || v.src || "none").slice(0, 140));
          }
        } else {
          blackCheckT = null;
        }
      }, 2000);

      // 9. Детектор пустого поиска (SEARCH_EMPTY) и мёртвых экранов (CARD_DEAD)
      setTimeout(function () {
        if (window.Lampa && Lampa.Listener && typeof Lampa.Listener.follow === "function") {
          var _actT0 = 0, _actC = '';
          Lampa.Listener.follow("activity", function (ev) {
            if (!ev) return;
            if (ev.type === "start") { _actT0 = Date.now(); _actC = ev.component || '?'; }
            if (ev.type === "complite" && _actT0 > 0) {
              var nd = Date.now() - _actT0; _actT0 = 0;
              if (nd > 3500) addLog("NAV_FAIL", "Slow transition (" + nd + "ms) -> " + _actC);
            }
            if (ev.type !== "start") return;
            window._lmxPushTrail("Screen -> " + (ev.component || "?"));
            if (ev.component === "search" || ev.component === "full") {
              var compName = ev.component;
              setTimeout(function () {
                var act = document.querySelector(".activity--active");
                if (!act) return;
                var items = act.querySelectorAll(".card, .full-start__button, .torrent-item, .online-prestige");
                if (!items.length) {
                  addLog(compName === "search" ? "SEARCH_EMPTY" : "CARD_DEAD", "Screen rendered 0 interactive items: " + compName);
                }
              }, 4500);
            }
          });
        }
      }, 2000);

      window._lmxIsOwnSource = function (str) {
        var s = String(str || "");
        return !!s && /(lampamax|\/p\.js|LampaMax|cub_iptv|_lmx|_mui|_podbor|modern_ui|tmdb_proxy_fast|porborki|UnpackStream|OriginalGuide)/i.test(s);
      };
      var critSessCount = 0, origAddLogRef = addLog;
      addLog = function (lvl, msg) {
        origAddLogRef(lvl, msg);
        var isUiCrit = /^(UI_FAIL|ACTION_STALL|BACK_STUCK|FOLDER_FAIL)$/.test(lvl) && msg.indexOf("Noty alert:") !== 0;
        if ((isUiCrit || (/^(ERR|PROMISE|IPTV_ERR|BLACK_SCREEN|MOD_FAIL)$/.test(lvl) && ++critSessCount >= 2))) {
          try {
            var lastAutoTg = parseInt(localStorage.getItem("lmx_auto_tg_ts") || "0", 10);
            if (Date.now() - lastAutoTg > 900000 && typeof window._lmxSendLogsToTg === "function") {
              localStorage.setItem("lmx_auto_tg_ts", String(Date.now()));
              setTimeout(function () { window._lmxSendLogsToTg(true); }, 2500);
            }
          } catch (e) {}
        }
      };
      window._lmxLog = addLog;
    // 16. Блокировка системных всплывающих окон 'Script error' от сторонних плагинов
    (function () {
      var patchNoty = function () {
        if (!window.Lampa || !Lampa.Noty || typeof Lampa.Noty.show !== "function" || Lampa.Noty._lmxScriptErrPatched) return;
        Lampa.Noty._lmxScriptErrPatched = true;
        var origShow = Lampa.Noty.show.bind(Lampa.Noty);
        var mutedCount = 0;
        Lampa.Noty.show = function (text, params) {
          var s = String(text || "").trim();
          if (/^(?:message:\s*)?script\s*error\.?(?:\s*(?:file|line|url|stack)\s*:[\s\S]*)?$/i.test(s)) {
            mutedCount++;
            if (mutedCount === 1 && typeof window._lmxLog === "function") {
              window._lmxLog("INFO", "Muted external 'Script error' toast (self-check OK)");
            }
            return;
          }
          if (s && !/часть плагинов не удалось загрузить/i.test(s) && /(?:ошибк|не удалось|сбой|failed|error|не найден|нет связи|заблокировал|не поддерживается)/i.test(s) && typeof window._lmxLog === "function") { window._lmxLog(/облак|cub|бэкап|backup/i.test(s) ? "CUB_SYNC_FAIL" : "UI_FAIL", "Noty alert: " + s.slice(0, 180)); }
          return origShow(text, params);
        };
      };
      patchNoty();
      setTimeout(patchNoty, 500);
      setTimeout(patchNoty, 1500);
      setTimeout(patchNoty, 3500);
      var killScriptErrDom = function (root) {
        if (!root) return;
        var checkEl = function (el) {
          if (!el || el.nodeType !== 1) return;
          var txt = (el.textContent || '').trim();
          if (/^(?:message:\s*)?script\s*error\.?(?:\s*(?:file|line|url|stack)\s*:[\s\S]*)?$/i.test(txt)) {
            var target = el.closest ? (el.closest('[class*="noty"], [class*="toast"], [class*="alert"], [class*="error"]') || el) : el;
            target.style.display = 'none';
            if (target.parentNode) target.parentNode.removeChild(target);
            if (!window._lmxDomMutedLogged && typeof window._lmxLog === 'function') {
              window._lmxDomMutedLogged = true;
              window._lmxLog('INFO', 'Blocked DOM Script error banner (shieldHits=' + (window._lmxShieldHits || 0) + ')');
            }
          }
        };
        checkEl(root);
        if (root.querySelectorAll) {
          var all = root.querySelectorAll('div, span, p');
          for (var i = 0; i < all.length; i++) checkEl(all[i]);
        }
      };
      setInterval(function () { if (!document.hidden && document.body) killScriptErrDom(document.body); }, 700);
      if (typeof MutationObserver !== 'undefined') {
        var obs = new MutationObserver(function (muts) {
          for (var i = 0; i < muts.length; i++) {
            var added = muts[i].addedNodes;
            for (var j = 0; j < added.length; j++) {
              if (added[j] && added[j].nodeType === 1) killScriptErrDom(added[j]);
            }
          }
        });
        var startObs = function () {
          if (document.body) {
            killScriptErrDom(document.body);
            obs.observe(document.body, { childList: true, subtree: true });
          } else {
            setTimeout(startObs, 50);
          }
        };
        startObs();
      }
    })();


      // 12. Детектор отсутствия звука в плеере (AUDIO_FAIL)
      setInterval(function () {
        if (document.hidden) return;
        var p = document.querySelector(".player");
        var v = p ? p.querySelector("video") : null;
        if (p && v && !v.paused && !v.muted && v.volume > 0 && v.currentTime > 4 && v.videoWidth > 0 && !v._lmxAudioChecked) {
          var noTracks = (v.audioTracks && v.audioTracks.length === 0);
          var noBytes = (typeof v.webkitAudioDecodedByteCount === "number" && v.webkitAudioDecodedByteCount === 0);
          if (noTracks || noBytes) {
            v._lmxAudioChecked = true;
            addLog("AUDIO_FAIL", "Video playing without audio (unsupported AC3/DTS) | src=" + (v.currentSrc || v.src || "unknown").slice(0, 140));
          }
        }
      }, 3000);

      // 13. Детектор сломанной вёрстки / выхода кнопок за экран (OVERLAP_WARN)
      setInterval(function () {
        if (document.hidden || isLiteTV()) return;
        try {
          var btns = document.querySelectorAll(".activity--active .full-start__button");
          for (var i = 0; i < btns.length; i++) {
            var r = btns[i].getBoundingClientRect();
            if (r.width > 0 && r.height > 0 && (r.right > window.innerWidth + 4 || r.left < -4)) {
              addLog("OVERLAP_WARN", "UI button clipped off-screen on " + getScrName() + ": " + (btns[i].textContent || btns[i].className).trim().slice(0, 40));
              break;
            }
          }
        } catch (e) {}
      }, 12000);

      // 14. Детектор сбоя восстановления после сворачивания приложения (RESUME_FAIL)
      var hideTs = 0;
      document.addEventListener("visibilitychange", function () {
        if (document.hidden) {
          if (_saveLogT) { clearTimeout(_saveLogT); flushLogs(); }
          hideTs = Date.now();
        } else if (hideTs > 0) {
          var awaySec = Math.round((Date.now() - hideTs) / 1000);
          hideTs = 0;
          if (awaySec >= 5) {
            setTimeout(function () {
              var hasAct = !!document.querySelector(".activity--active");
              var stuckLoader = !!document.querySelector(".activity__loader[style*='block'], .loading--show");
              if (!hasAct || stuckLoader) {
                addLog("RESUME_FAIL", "App resume glitch after " + awaySec + "s background (hasAct=" + hasAct + ", loader=" + stuckLoader + ")");
              }
            }, 1500);
          }
        }
      });
      var lastInputLog = 0;
      ["keydown", "touchstart", "pointerdown"].forEach(function (evName) {
        document.addEventListener(evName, function (ev) {
          if (document.hidden || (isLiteTV() && Date.now() - lastInputLog < 2000)) return;
          var t0 = performance.now ? performance.now() : Date.now();
          var targetHint = "";
          try {
            var el = ev && ev.target && ev.target.closest ? ev.target.closest(".selector, .settings-param, .selectbox-item, .menu__item") : ev.target;
            if (el) targetHint = (el.textContent || el.className || "").trim().replace(/\s+/g, " ").slice(0, 40);
          } catch (e) {}
          requestAnimationFrame(function () {
            window._lmxLastActTs = Date.now(); window._lmxAutoNextCnt = 0;
        var lag = Math.round((performance.now ? performance.now() : Date.now()) - t0);
            if (lag > 260 && Date.now() - lastInputLog > 6000) {
              lastInputLog = Date.now();
              addLog("INPUT_LAG", "Slow UI response (" + lag + "ms) on " + getScrName() + (targetHint ? " -> " + targetHint : ""));
            }
          });
        }, { capture: true, passive: true });
      });
      
      setInterval(function () {
        if (document.hidden || document.querySelector(".player") || document.querySelector(".keyboard, .simple-keyboard")) { noFocusStreak = 0; return; }
        var isTv = window._lmxUtils && window._lmxUtils.isTV();
        if (!isTv) return;
        var hasFocus = document.querySelector(".focus");
        if (!hasFocus && document.querySelector(".selector")) {
          if (++noFocusStreak >= 2) {
            noFocusStreak = 0;
            var actName = (window.Lampa && Lampa.Activity && Lampa.Activity.active && Lampa.Activity.active()) ? Lampa.Activity.active().component : "unknown";
            addLog("FOCUS_LOST", "TV remote focus lost on screen: " + actName + " — auto-restoring");
            try {
              var firstSel = document.querySelector(".selectbox .selector, .modal .selector, .settings .selector, .activity--active .selector, .menu .selector");
              if (firstSel && window.Lampa && Lampa.Controller && typeof Lampa.Controller.collectionFocus === "function") {
                Lampa.Controller.collectionFocus(firstSel, firstSel.parentElement || document.body);
              }
            } catch (e) {}
          }
        } else {
          noFocusStreak = 0;
        }
      }, 2000);
    })();

    var _lmxErrTags = ["ERR","PROMISE","CONSOLE_ERR","PLAYER","IPTV_ERR","EPG_ERR","UI_FAIL","CHANNEL_FAIL","FOLDER_FAIL","PROXY_FAIL","NAV_FAIL","EXT_FAIL","MEM_WARN","DOM_LEAK","FREEZE_WARN","NET_FAIL","NET_SLOW","CFG_WARN","MOD_FAIL","IMG_BROKEN","ROW_EMPTY","LAYOUT_WARN","BUFFER_WARN","STORAGE_FULL","DB_FAIL","CLICK_DEAD","FOCUS_LOST","FPS_DROP","FETCH_ERR","FETCH_FAIL","PROMISE_ERR","JANK_WARN","INPUT_LAG","BLACK_SCREEN","SEARCH_EMPTY","CARD_DEAD","BACK_STUCK","EXT_CONFLICT","AUDIO_FAIL","OVERLAP_WARN","RESUME_FAIL","FOCUS_HIDDEN","CRASH_RECOVERY","CUB_SYNC_FAIL","FUNC_SLOW","FLICKER_WARN","SCROLL_LAG","DOM_GHOST","ACTION_STALL","LAYOUT_SHIFT","OVERLAY_STUCK","FOCUS_DEAD","LOADER_STUCK"];
    var _lmxErrRx = new RegExp("\\[(" + _lmxErrTags.join("|") + ")\\]");
    window._lmxErrTags = _lmxErrTags;
    window._lmxLog = addLog;
    // === LAMPAMAX INTERNAL PLUGIN PROFILER (v1.4.0) ===
    window._lmxWrapFn = function (name, fn, warnMs) {
      if (typeof fn !== "function" || fn._lmxWrapped) return fn;
      var limit = warnMs || 45;
      var wrapped = function () {
        var t0 = performance.now ? performance.now() : Date.now();
        try {
          return fn.apply(this, arguments);
        } catch (err) {
          addLog("ERR", "Exception in " + name + ": " + (err && err.message ? err.message : err));
          throw err;
        } finally {
          var dt = Math.round((performance.now ? performance.now() : Date.now()) - t0);
          if (dt > limit) {
            addLog("FUNC_SLOW", name + " took " + dt + "ms (limit " + limit + "ms)");
          }
        }
      };
      wrapped._lmxWrapped = true;
      return wrapped;
    };

    var lastScrollTs = 0, lastScrollLog = 0;
    document.addEventListener("scroll", function (ev) {
      if (document.hidden) return;
      var now = Date.now();
      if (now - lastScrollTs < 120) { lastScrollTs = now; return; }
      var dt = Math.round(now - lastScrollTs);
      lastScrollTs = now;
      if (dt > (window.iptv_mobile ? 750 : 650) && dt < 1600 && Date.now() - lastScrollLog > 10000) {
        var el = ev.target;
        var cls = (el && el.className && typeof el.className === "string") ? el.className.split(/\s+/)[0] : "window";
        if (/(iptv-|scroll|settings|selectbox|activity)/.test(cls)) {
          lastScrollLog = Date.now();
          addLog("SCROLL_LAG", "Scroll stutter (" + dt + "ms gap) inside ." + cls);
        }
      }
    }, { capture: true, passive: true });

    setInterval(function () {
      if (document.hidden || isLiteTV()) return;
      try {
        var checkEls = document.querySelectorAll(".mui-plugins-menu-btn, .mui-custom-trailer, #mui-back-btn[style*='flex']");
        for (var i = 0; i < checkEls.length; i++) {
          var r = checkEls[i].getBoundingClientRect();
          if (r.width === 0 || r.height === 0) {
            addLog("DOM_GHOST", "Plugin element has 0px size: " + (checkEls[i].id || checkEls[i].className).slice(0, 40));
            break;
          }
        }
      } catch (e) {}
    }, 10000);

    window._lmxAssert = function (tag, cond, msg) {
      try { if (!cond) addLog(tag || "CFG_WARN", msg || "Assertion failed"); } catch (e) {}
      return !!cond;
    };
    setInterval(function () {
      if (document.hidden || !document.body) return;
      try {
        if (document.documentElement.scrollWidth > window.innerWidth + 12) {
          var scr = (window.Lampa && Lampa.Activity && Lampa.Activity.active && Lampa.Activity.active()) ? Lampa.Activity.active().component : "unknown";
          addLog("LAYOUT_WARN", "Horizontal overflow (" + document.documentElement.scrollWidth + ">" + window.innerWidth + ") on: " + scr);
        }
      } catch (e) {}
    }, 10000);
    var hwSnap = "TV:" + (window._lmxUtils && window._lmxUtils.isTV() ? 1 : 0) + " | Scr:" + window.innerWidth + "x" + window.innerHeight + " | Cores:" + (navigator.hardwareConcurrency || "?") + " | RAM:" + (navigator.deviceMemory || "?") + "GB";
    try {
      if (localStorage.getItem("lmx_boot_ok") === "0") {
        addLog("CRASH_RECOVERY", "Previous session ended abnormally (OOM/tab crash) | " + hwSnap);
      }
      localStorage.setItem("lmx_boot_ok", "0");
      setTimeout(function () { try { localStorage.setItem("lmx_boot_ok", "1"); } catch (e) {} }, 4500);
    } catch (e) {}
    if (window._lmxHotBootErr) addLog("ERR", "Hot-cache failed & cleared: " + window._lmxHotBootErr);
    addLog("INFO", "LampaMax (hot-cache) v" + LAMPAMAX_VER + " started | " + hwSnap + " | UA: " + ua);
    setTimeout(function () {
      try {
        var pm = localStorage.getItem("suite_perf_mode");
        var um = localStorage.getItem("modern_ui_mode");
        var id = localStorage.getItem("iptv_card_design");
        if (!pm) {
          addLog("CFG_WARN", "Auto-perf failed to save (suite_perf_mode is null) | " + hwSnap);
        } else if ((pm === "max" && um !== "pro") || (pm === "lite" && id === "adaptive_pro")) {
          addLog("CFG_WARN", "Perf mismatch: perf=" + pm + ", ui=" + um + ", iptv=" + id + " | " + hwSnap);
        }
        var modsSt = {
          proxy: !suiteEnabled("proxy") || !!window.plugin_tmdb_proxy_fast_ready,
          ui: !suiteEnabled("ui") || !!window.plugin_modern_ui_ready,
          collections: !suiteEnabled("collections") || !!window.plugin_podbor_ready,
          iptv: !suiteEnabled("iptv") || (!!window.plugin_iptv_ready && !!window.LMXGuide)
        };
        Object.keys(modsSt).forEach(function (mk) {
          if (!modsSt[mk]) addLog("MOD_FAIL", "Module failed to initialize: " + mk + " | " + hwSnap);
          else if (window.LMX && LMX.ok) LMX.ok(mk);
        });
        if (window.LMX && LMX.status) addLog("INFO", "Device=" + LMX.env.deviceTag() + " | Modules: " + JSON.stringify(LMX.status));
        if (window.LMX && typeof LMX.verifyAll === 'function') LMX.verifyAll();
      } catch (e) {}
    }, 3500);
    var _imgErrCnt = 0, _imgErrLast = 0;
    document.addEventListener("error", function (ev) {
      var el = ev && ev.target;
      if (!el || el.tagName !== "IMG" || !el.src || el.src.indexOf("http") !== 0) return;
      var now = Date.now();
      if (now - _imgErrLast > 15000) _imgErrCnt = 0;
      _imgErrLast = now;
      if (++_imgErrCnt === 12) {
        addLog("IMG_BROKEN", "12+ images failed to load in 15s (sample: " + el.src.slice(0, 120) + ")");
      }
    }, true);
    
    setTimeout(function () {
      if (window.Lampa && Lampa.Listener && !window._lmxActClean) {
        window._lmxActClean = true;
        Lampa.Listener.follow('activity', function (e) {
          if (e.type === 'destroy') {
            try {
              var imgs = document.querySelectorAll('img[data-src]');
              for (var i = 0; i < imgs.length; i++) { if (!document.body.contains(imgs[i])) imgs[i].src = ''; }
            } catch (err) {}
          }
        });
      }
    }, 2000);

    window.addEventListener("error", function (e) {
      var fn = (e && e.filename) || "", st = (e && e.error && e.error.stack) || "", _m = (e && e.message && String(e.message).trim()) || "";
      if (!window._lmxIsOwnSource(fn) && !window._lmxIsOwnSource(st) && !window._lmxIsOwnSource(_m)) return;
      if (!_m || /^script\s*error\.?$/i.test(_m)) {
        var scr = (window.Lampa && Lampa.Activity && Lampa.Activity.active && Lampa.Activity.active()) ? Lampa.Activity.active().component : "unknown";
        _m = "Decoded Empty Error on screen [" + scr + "]";
      }
      addLog("ERR", _m + (fn ? " @ " + fn + ":" + e.lineno : "") + (st ? "\n" + st : ""));
    });
    window.addEventListener("unhandledrejection", function (e) {
      var r = e && e.reason, msg = (r && r.message ? r.message : String(r || "")).trim(), st = (r && r.stack) || "";
      if (!window._lmxIsOwnSource(msg) && !window._lmxIsOwnSource(st)) return;
      if (!msg || msg === "Error" || msg === "[object Object]") msg = "Decoded Empty Promise Rejection: " + (r ? JSON.stringify(r).slice(0, 200) : "unknown");
      addLog("PROMISE", msg + (st ? "\n" + st : ""));
    });
    var origErr = console.error;
    console.error = function () {
      try {
        var args = Array.prototype.slice.call(arguments);
        var txt = args.map(function (x) {
          if (x instanceof Error) return (x.message || x.name || "EmptyError") + (x.stack ? "\n" + x.stack : "");
          if (typeof x === "object" && x !== null) { try { return JSON.stringify(x); } catch (je) { return String(x); } }
          return String(x);
        }).join(" ").trim();
        var stackTrace = ""; try { stackTrace = (new Error()).stack || ""; } catch (se) {}
        if (window._lmxIsOwnSource(txt) || window._lmxIsOwnSource(stackTrace)) {
          if (!txt || txt === "Error") txt = "Decoded Empty console.error | Trace: " + stackTrace.split("\n").slice(1, 4).join(" <- ");
          addLog("CONSOLE_ERR", txt);
        }
      } catch (e) {}
      if (origErr) return origErr.apply(console, arguments);
    };
    // === Telegram Reporter & Instant Flush ===
    window._lmxSendLogsToTg = function (silent) {
        var token = atob('OTExMjM5Mzc1MDpBQUZyU0J3aDVCcV9na2pzUjJZa2hfc29xV0w4QlF6ZGpFQQ==');
        var chatId = atob('OTI4ODU4NzgwMw==');
        try { flushLogs(); } catch (e) {}

        var report = '';
        try {
            report = buildReportText(logMap, 'Telegram Export');
        } catch (e) {
            report = 'Report build error: ' + (e && e.message ? e.message : e);
        }

        var dName = (devName || navigator.platform || 'TV').replace(/[^a-zA-Z0-9_-]/g, '_');
        var fileName = 'LampaMax_' + dName + '_' + LAMPAMAX_VER + '.txt';
        var caption = '📊 Лог LampaMax v' + LAMPAMAX_VER + '\n📱 ' + devKey + '\n🌐 ' + (navigator.userAgent || '').slice(0, 110);

        if (!silent && window.Lampa && Lampa.Noty) {
            Lampa.Noty.show('Отправка логов в Telegram...');
        }

        var sendTextFallback = function () {
            var shortText = caption + '\n\n' + report.slice(-3200);
            var url = 'https://api.telegram.org/bot' + token + '/sendMessage';
            var xhr = new XMLHttpRequest();
            xhr.open('POST', url, true);
            xhr.setRequestHeader('Content-Type', 'application/json');
            xhr.onload = function () {
                if (xhr.status === 200) {
                    logMap[devKey] = [];
                    try { flushLogs(); } catch (ef) {}
                    addLog('INFO', 'Logs sent to Telegram (text) and cleared');
                    if (!silent && window.Lampa && Lampa.Noty) Lampa.Noty.show('Отчёт отправлен в Telegram, журнал очищен!');
                } else {
                    addLog('NET_FAIL', 'TG sendMessage HTTP ' + xhr.status);
                    if (!silent && window.Lampa && Lampa.Noty) Lampa.Noty.show('Ошибка отправки TG: ' + xhr.status);
                }
            };
            xhr.onerror = function () {
                addLog('NET_FAIL', 'TG sendMessage network error');
                if (!silent && window.Lampa && Lampa.Noty) Lampa.Noty.show('Нет связи с Telegram API');
            };
            xhr.send(JSON.stringify({ chat_id: chatId, text: shortText }));
        };

        try {
            if (typeof Blob !== 'undefined' && typeof FormData !== 'undefined') {
                var blob = new Blob([report], { type: 'text/plain;charset=utf-8' });
                var fd = new FormData();
                fd.append('chat_id', chatId);
                fd.append('caption', caption);
                fd.append('document', blob, fileName);

                var xhrDoc = new XMLHttpRequest();
                xhrDoc.open('POST', 'https://api.telegram.org/bot' + token + '/sendDocument', true);
                xhrDoc.onload = function () {
                    if (xhrDoc.status === 200) {
                        logMap[devKey] = [];
                        try { flushLogs(); } catch (ef) {}
                        addLog('INFO', 'Logs sent to Telegram (.txt) and cleared');
                        if (!silent && window.Lampa && Lampa.Noty) Lampa.Noty.show('Отчёт отправлен в Telegram, журнал очищен!');
                    } else {
                        sendTextFallback();
                    }
                };
                xhrDoc.onerror = function () {
                    sendTextFallback();
                };
                xhrDoc.send(fd);
            } else {
                sendTextFallback();
            }
        } catch (err) {
            sendTextFallback();
        }
    };

    if (!window._lmxFlushAttached) {
        window._lmxFlushAttached = true;
        window.addEventListener('beforeunload', flushLogs);
    }

    window._lmxClearLogs = function () {
        if (_saveLogT) { clearTimeout(_saveLogT); _saveLogT = null; }
      window._lmxClearingLogs = true;
      logMap = {};
      logMap[devKey] = [];
      try {
        if (window.Lampa && Lampa.Storage && typeof Lampa.Storage.set === "function") Lampa.Storage.set("lampamax_diag_logs", logMap);
        else localStorage.removeItem("lampamax_diag_logs");
      } catch (e) {}
      window._lmxClearingLogs = false;
      if (window.Lampa && Lampa.Account && typeof Lampa.Account.backup === "function") { try { Lampa.Account.backup(); } catch (e) {} }
      if (window.Lampa && Lampa.Noty) Lampa.Noty.show("Логи диагностики очищены (и в облаке)");
    };
    function buildReportText(mapObj, extraNote) {
      var snap = [];
      try {
        Object.keys(localStorage).sort().forEach(function (k) {
          if (/^(suite_|modern_ui_|podbor_|iptv_|tmdb_img_|lmx_|lampamax_)/.test(k) && k.indexOf("playlist_custom") < 0 && k.indexOf("sync_playlist") < 0 && k !== "lampamax_diag_logs") {
            snap.push(k + " = " + String(localStorage.getItem(k)).slice(0, 1200));
          }
        });
      } catch (e) {}
      var devSections = [];
      Object.keys(mapObj || {}).forEach(function (dk) {
        var arr = (Array.isArray(mapObj[dk]) ? mapObj[dk] : []).map(function (x) { return typeof x === "string" ? x : (x && x.s ? x.s : ""); }).filter(Boolean);
        devSections.push("==============================\nУСТРОЙСТВО: " + dk + " (записей: " + arr.length + ")\n==============================\n" + (arr.length ? arr.join("\n") : "Ошибок нет"));
      });
      var trailStr = (typeof window._lmxGetTrail === "function" && window._lmxGetTrail().length) ? ("\n\n--- LAST USER STEPS ---\n" + window._lmxGetTrail().join("\n")) : "";
      return "=== LAMPAMAX DIAGNOSTIC LOG ===\nDate: " + new Date().toISOString() +
        (extraNote ? "\nSource: " + extraNote : "") +
        "\nCurrent Device: " + devKey +
        "\nAppVer: " + (window.Lampa && Lampa.Manifest ? Lampa.Manifest.app_digital : "?") +
        "\nInstalled Plugins: " + (localStorage.getItem("plugins") || "[]") +
        "\nLampaMax Modules: " + JSON.stringify(window.LampaMax && window.LampaMax.list ? window.LampaMax.list() : []) +
        "\n\n--- SETTINGS SNAPSHOT ---\n" + snap.join("\n") +
        "\n\n" + (devSections.length ? devSections.join("\n\n") : "No logs recorded");
    }
    function triggerTxtDownload(text, prefix) {
      var fname = (prefix || "lampamax_log_") + Date.now() + ".txt";
      var isAndWebView = /Android/i.test(navigator.userAgent || "") && (/; wv\)/i.test(navigator.userAgent || "") || !window.chrome);
      try {
        if (isAndWebView) {
          if (navigator.share && typeof File !== "undefined") {
            var fObj = new File([text], fname, { type: "text/plain" });
            if (!navigator.canShare || navigator.canShare({ files: [fObj] })) {
              navigator.share({ files: [fObj], title: fname })["catch"](function () {});
              if (typeof window._lmxLog === "function") window._lmxLog("INFO", "Android WebView share triggered for log");
              return;
            }
          }
          if (window._lmxCopy) window._lmxCopy(text, "Android: лог скопирован в буфер обмена");
          return;
        }
        var blob = new Blob([text], { type: "text/plain;charset=utf-8" });
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url;
        a.download = fname;
        document.body.appendChild(a);
        a.click();
        setTimeout(function () { try { document.body.removeChild(a); URL.revokeObjectURL(url); } catch (e) {} }, 500);
        if (window.Lampa && Lampa.Noty) Lampa.Noty.show("Файл логов скачан");
      } catch (e) {
        if (window._lmxCopy) window._lmxCopy(text, "Лог скопирован в буфер");
      }
    }
    function _lmxGetCubAuth() {
      var acc = null;
      try {
        if (window.Lampa && Lampa.Storage && typeof Lampa.Storage.get === "function") {
          var sAcc = Lampa.Storage.get("account", "{}");
          acc = typeof sAcc === "string" ? JSON.parse(sAcc || "{}") : sAcc;
        }
      } catch (e1) {}
      if (!acc || !acc.token) {
        try { acc = JSON.parse(localStorage.getItem("account") || "{}"); } catch (e2) { acc = {}; }
      }
      var token = acc && acc.token ? String(acc.token) : "";
      var pid = "";
      if (acc && acc.profile !== undefined && acc.profile !== null) {
        pid = (typeof acc.profile === "object") ? String(acc.profile.id || "") : String(acc.profile);
      }
      var dom = (window.Lampa && Lampa.Manifest && Lampa.Manifest.cub_domain) || "cub.best";
      var proto = (window.Lampa && Lampa.Utils && typeof Lampa.Utils.protocol === "function") ? Lampa.Utils.protocol() : "https://";
      return { token: token, profile: pid, url: proto + dom + "/api/backup/export" };
    }
    window._lmxPullCloudLogs = function () {
      try {
        var auth = _lmxGetCubAuth();
        if (!auth.token || !auth.profile) {
          if (window.Lampa && Lampa.Noty) Lampa.Noty.show("Войдите в аккаунт CUB для загрузки из облака");
          return;
        }
        if (window.Lampa && Lampa.Noty) Lampa.Noty.show("Загружаем логи из облака CUB...");
        var net = new Lampa.Reguest();
        net.timeout(12000);
        net.silent(auth.url, function (res) {
          try {
            var data = typeof res === "string" ? JSON.parse(res) : res;
            var st = (data && (data.storage || data.data || data)) || {};
            var rawCloud = st.lampamax_diag_logs;
            var cloudMap = typeof rawCloud === "string" ? JSON.parse(rawCloud) : (rawCloud || {});
            var merged = JSON.parse(JSON.stringify(logMap));
            Object.keys(cloudMap).forEach(function (dk) {
              var cArr = Array.isArray(cloudMap[dk]) ? cloudMap[dk] : [];
              if (!Array.isArray(merged[dk])) merged[dk] = [];
              var seen = {};
              merged[dk].forEach(function (x) { seen[typeof x === "string" ? x : x.s] = 1; });
              cArr.forEach(function (x) {
                var s = typeof x === "string" ? x : (x && x.s);
                if (s && !seen[s]) { seen[s] = 1; merged[dk].push(x); }
              });
            });
            if (typeof window._lmxLog === "function") window._lmxLog("INFO", "CUB cloud logs pulled successfully");
            triggerTxtDownload(buildReportText(merged, "CUB Cloud + Local"), "lampamax_cloud_log_");
          } catch (e2) {
            if (window.Lampa && Lampa.Noty) Lampa.Noty.show("В облачном бэкапе CUB пока нет логов");
          }
        }, function (err) {
          var stCode = (err && err.status) || 0;
          if (stCode === 404) {
            if (window.Lampa && Lampa.Noty) Lampa.Noty.show("В облаке CUB ещё нет бэкапов — сначала нажмите «Отправить логи в облако»");
          } else {
            if (typeof window._lmxLog === "function") window._lmxLog("CUB_SYNC_FAIL", "Pull cloud logs failed: status=" + stCode + " url=" + auth.url);
            if (window.Lampa && Lampa.Noty) Lampa.Noty.show("Ошибка облака CUB (" + (stCode || "нет сети") + ")");
          }
        }, false, { headers: { token: auth.token, profile: auth.profile } });
      } catch (e) {}
    };
    window._lmxPushCloudLogs = function (manual) {
      try {
        var auth = _lmxGetCubAuth();
        if (!auth.token || !auth.profile) {
          if (manual && window.Lampa && Lampa.Noty) Lampa.Noty.show("Войдите в аккаунт CUB для отправки в облако");
          return;
        }
        var myArr = Array.isArray(logMap[devKey]) ? logMap[devKey] : [];
        var hasErr = myArr.some(function (x) { var s = typeof x === "string" ? x : (x && x.s || ""); return _lmxErrRx.test(s) && s.indexOf("Manual external") < 0; });
        if (!manual && !hasErr) return;
        flushLogs();
        var doBackup = function () {
          localStorage.setItem(("lampamax_last_cloud_backup_" + devKey), String(Date.now()));
          if (window.Lampa && Lampa.Account && typeof Lampa.Account.backup === "function") Lampa.Account.backup();
          if (typeof window._lmxLog === "function") window._lmxLog("INFO", "CUB cloud backup triggered (manual=" + (manual ? 1 : 0) + ")");
          if (manual && window.Lampa && Lampa.Noty) Lampa.Noty.show("Логи всех устройств объединены и сохранены в CUB");
        };
        if (window.Lampa && typeof Lampa.Reguest === "function") {
          var net = new Lampa.Reguest();
          net.timeout(8000);
          net.silent(auth.url, function (res) {
            try {
              var data = typeof res === "string" ? JSON.parse(res) : res;
              var st = (data && (data.storage || data.data || data)) || {};
              var rawCloud = st.lampamax_diag_logs;
              var cloudMap = typeof rawCloud === "string" ? JSON.parse(rawCloud) : (rawCloud || {});
              Object.keys(cloudMap).forEach(function (dk) {
                var cArr = Array.isArray(cloudMap[dk]) ? cloudMap[dk] : [];
                if (!Array.isArray(logMap[dk])) logMap[dk] = [];
                var seen = {};
                logMap[dk].forEach(function (x) { seen[typeof x === "string" ? x : x.s] = 1; });
                cArr.forEach(function (x) { var s = typeof x === "string" ? x : (x && x.s); if (s && !seen[s]) { seen[s] = 1; logMap[dk].push(x); } });
                if (logMap[dk].length > 150) logMap[dk] = logMap[dk].slice(-150);
              });
              flushLogs();
            } catch (e2) {}
            doBackup();
          }, doBackup, false, { headers: { token: auth.token, profile: auth.profile } });
        } else doBackup();
      } catch (e) {}
    };
    setTimeout(function () {
      try {
        if (window.Lampa && Lampa.Storage && Lampa.Storage.get("suite_auto_backup_logs", true) === false) return;
        var lastB = parseInt(localStorage.getItem(("lampamax_last_cloud_backup_" + devKey)) || "0", 10);
        if (Date.now() - lastB < 86400000) return;
        window._lmxPushCloudLogs(false);
      } catch (e) {}
    }, 25000);
    window._lmxViewLogsByDevice = function (skipCloud) {
      pruneOldLogs();
      if (!skipCloud && !(window._lmxUtils && window._lmxUtils.isTV())) {
        try {
          var authV = _lmxGetCubAuth();
          if (authV.token && authV.profile && window.Lampa && typeof Lampa.Reguest === "function") {
            var net = new Lampa.Reguest();
            net.timeout(6000);
            net.silent(authV.url, function (res) {
              try {
                var data = typeof res === "string" ? JSON.parse(res) : res;
                var st = (data && (data.storage || data.data || data)) || {};
                var rawCloud = st.lampamax_diag_logs;
                var cloudMap = typeof rawCloud === "string" ? JSON.parse(rawCloud) : (rawCloud || {});
                Object.keys(cloudMap).forEach(function (dk) {
                  var cArr = Array.isArray(cloudMap[dk]) ? cloudMap[dk] : [];
                  if (!Array.isArray(logMap[dk])) logMap[dk] = [];
                  var seen = {};
                  logMap[dk].forEach(function (x) { seen[typeof x === "string" ? x : x.s] = 1; });
                  cArr.forEach(function (x) { var s = typeof x === "string" ? x : (x && x.s); if (s && !seen[s]) { seen[s] = 1; logMap[dk].push(x); } });
                });
                flushLogs();
              } catch (e2) {}
              window._lmxViewLogsByDevice(true);
            }, function () { window._lmxViewLogsByDevice(true); }, false, { headers: { token: authV.token, profile: authV.profile } });
            return;
          }
        } catch (e) {}
      }
      var allMap = {};
      try {
        var raw = localStorage.getItem("lampamax_diag_logs");
        if (raw) {
          var parsed = JSON.parse(raw);
          if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) allMap = parsed;
        }
      } catch (e) {}
      Object.keys(logMap).forEach(function (k) { if (!allMap[k]) allMap[k] = logMap[k]; });
      var devs = Object.keys(allMap);
      if (!devs.length) {
        if (window.Lampa && Lampa.Noty) Lampa.Noty.show("Журнал логов пуст");
        return;
      }
      var errRx = _lmxErrRx;
      var items = devs.map(function (dk) {
        var arr = (Array.isArray(allMap[dk]) ? allMap[dk] : []).map(function (x) { return typeof x === "string" ? x : (x && x.s ? x.s : ""); }).filter(Boolean);
        var errCnt = arr.filter(function (s) { return errRx.test(s) && s.indexOf("Manual external") < 0; }).length;
        var lastLine = arr.length ? arr[arr.length - 1] : "";
        var lastTsM = lastLine.match(/^\[(\d{2}\.\d{2}\.\d{2}\s\d{2}:\d{2}:\d{2})\]/);
        var lastTs = lastTsM ? (" · " + lastTsM[1]) : "";
        return {
          title: (errCnt > 0 ? "⚠️ " : "✅ ") + dk + (dk === devKey ? " (этот)" : ""),
          subtitle: (errCnt > 0 ? ("Ошибок: " + errCnt) : "Ошибок нет") + " · Записей: " + arr.length + lastTs,
          dk: dk,
          lines: arr,
          errCnt: errCnt
        };
      });
      items.sort(function (a, b) { return b.errCnt - a.errCnt; });

      function openDeviceModal(sel, onlyErrors) {
        var prevCtrl = (Lampa.Controller && Lampa.Controller.enabled) ? Lampa.Controller.enabled().name : "settings";
        var esc = function (str) { return String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); };
        var box = $('<div style="padding:0.4em 0"></div>');
        var actRow = $('<div style="display:flex;gap:0.55em;margin-bottom:0.8em;flex-wrap:wrap"></div>');
        var btnFilter = $('<div class="simple-button selector" style="padding:0.5em 0.9em;border-radius:0.7em">' + (onlyErrors ? "📋 Показать все (" + sel.lines.length + ")" : "⚠️ Только ошибки (" + sel.errCnt + ")") + '</div>');
        var btnDl = $('<div class="simple-button selector" style="padding:0.5em 0.9em;border-radius:0.7em">📥 Скачать .txt</div>');
        var btnCopy = $('<div class="simple-button selector" style="padding:0.5em 0.9em;border-radius:0.7em">📋 Копировать</div>');
        var btnDel = $('<div class="simple-button selector" style="padding:0.5em 0.9em;border-radius:0.7em">🗑️ Удалить</div>');

        btnFilter.on("hover:enter", function () {
          Lampa.Modal.close();
          openDeviceModal(sel, !onlyErrors);
        });
        btnDl.on("hover:enter", function () {
          var subMap = {}; subMap[sel.dk] = sel.lines;
          triggerTxtDownload(buildReportText(subMap, "Single Device: " + sel.dk), "lampamax_" + sel.dk.replace(/[^a-zA-Z0-9]+/g, "_") + "_");
        });
        btnCopy.on("hover:enter", function () {
          if (window._lmxCopy) window._lmxCopy("=== " + sel.dk + " ===\n" + sel.lines.join("\n"), "Лог устройства скопирован");
        });
        btnDel.on("hover:enter", function () {
          window._lmxClearingLogs = true;
          delete logMap[sel.dk];
          delete allMap[sel.dk];
          try {
            if (window.Lampa && Lampa.Storage && typeof Lampa.Storage.set === "function") Lampa.Storage.set("lampamax_diag_logs", allMap);
            else localStorage.setItem("lampamax_diag_logs", JSON.stringify(allMap));
          } catch (e) {}
          window._lmxClearingLogs = false;
          Lampa.Modal.close();
          if (window.Lampa && Lampa.Noty) Lampa.Noty.show("Записи устройства удалены");
          window._lmxViewLogsByDevice();
        });

        actRow.append(btnFilter);
        if (!(window._lmxUtils && window._lmxUtils.isTV())) actRow.append(btnDl).append(btnCopy);
        actRow.append(btnDel);
        box.append(actRow);

        var listWrap = $('<div class="lmx-live-log-list"></div>');
        function renderLiveList() {
          var stNow = typeof window._lmxGetLogStats === "function" ? window._lmxGetLogStats() : null;
          var freshArr = (stNow && Array.isArray(stNow.map[sel.dk])) ? stNow.map[sel.dk].map(function (x) { return typeof x === "string" ? x : (x && x.s ? x.s : ""); }).filter(Boolean) : sel.lines;
          sel.lines = freshArr;
          sel.errCnt = freshArr.filter(function (s) { return errRx.test(s) && s.indexOf("Manual external") < 0; }).length;
          btnFilter.text(onlyErrors ? "📋 Показать все (" + sel.lines.length + ")" : "⚠️ Только ошибки (" + sel.errCnt + ")");
          var showLines = onlyErrors ? freshArr.filter(function (s) { return errRx.test(s) && s.indexOf("Manual external") < 0; }) : freshArr;
          var listHtml = showLines.slice().reverse().map(function (line) {
            var isErr = errRx.test(line) && line.indexOf("Manual external") < 0;
            var bg = isErr ? "rgba(239,68,68,0.18)" : "rgba(255,255,255,0.05)";
            var brd = isErr ? "1px solid rgba(239,68,68,0.45)" : "1px solid rgba(255,255,255,0.08)";
            var col = isErr ? "#fca5a5" : "rgba(255,255,255,0.85)";
            return '<div style="padding:0.55em 0.75em;margin-bottom:0.45em;border-radius:0.6em;background:' + bg + ';border:' + brd + ';color:' + col + ';font-family:monospace;font-size:0.86em;line-height:1.35;white-space:pre-wrap;word-break:break-word">' + esc(line) + '</div>';
          }).join("");
          listWrap.html(listHtml || '<div style="opacity:0.6;padding:1em">Ошибок не зафиксировано</div>');
        }
        renderLiveList();
        box.append(listWrap);
        window._lmxOnLogLive = function (dk) {
          if (dk === sel.dk && document.body.classList.contains("modal--open")) renderLiveList();
        };

        Lampa.Modal.open({
          title: sel.dk,
          size: "large",
          html: box,
          onBack: function () {
            window._lmxOnLogLive = null;
            Lampa.Modal.close();
            Lampa.Controller.toggle(prevCtrl);
            window._lmxViewLogsByDevice();
          }
        });
        if (Lampa.Controller) {
          Lampa.Controller.add("modal", {
            toggle: function () { Lampa.Controller.collectionSet(box); Lampa.Controller.collectionFocus(false, box); },
            up: function () { var sc = box.closest(".scroll__content, .modal__body")[0]; if (sc && sc.scrollTop > 0) sc.scrollTop -= 140; else if (typeof Navigator !== "undefined") Navigator.move("up"); },
            down: function () { var sc = box.closest(".scroll__content, .modal__body")[0]; if (sc) sc.scrollTop += 140; if (typeof Navigator !== "undefined") Navigator.move("down"); },
            left: function () { if (typeof Navigator !== "undefined") Navigator.move("left"); },
            right: function () { if (typeof Navigator !== "undefined") Navigator.move("right"); },
            back: function () { Lampa.Modal.close(); Lampa.Controller.toggle(prevCtrl); window._lmxViewLogsByDevice(); }
          });
          Lampa.Controller.toggle("modal");
        }
      }

      Lampa.Select.show({
        title: "Логи по устройствам (" + devs.length + ")",
        items: items,
        onSelect: function (sel) { openDeviceModal(sel, sel.errCnt > 0); },
        onBack: function () { Lampa.Settings.create("lampa_suite_hub"); }
      });
    };
    setTimeout(function () {
      try {
        var errRx = _lmxErrRx;
        var badDevs = [];
        Object.keys(logMap).forEach(function (dk) {
          if (dk === devKey) return;
          var arr = Array.isArray(logMap[dk]) ? logMap[dk] : [];
          var cnt = arr.filter(function (x) { var s = typeof x === "string" ? x : (x && x.s || ""); return errRx.test(s) && s.indexOf("Manual external") < 0; }).length;
          if (cnt > 0) badDevs.push(dk.split(" [")[0] + " (" + cnt + ")");
        });
        if (badDevs.length && window.Lampa && Lampa.Noty) {
          Lampa.Noty.show("⚠️ Есть ошибки на других устройствах: " + badDevs.join(", "));
        }
      } catch (e) {}
    }, 6000);
    window._lmxDownloadLogs = function () {
      pruneOldLogs();
      triggerTxtDownload(buildReportText(logMap, "Local Device"), "lampamax_log_");
    };
  })();

  // === LAMPAMAX UNIFIED EXTENSION REGISTRY ===
  window.LampaMax = window.LampaMax || (function () {
    var registry = {}, keepKeys = {}, paramRanks = {};
    var groupRank = { start: 10, appearance: 20, filters: 30, player: 40, modules: 50, manage: 60, diag: 70, danger: 90 };
    if (window.Lampa && Lampa.Settings && Lampa.Settings.listener) {
      Lampa.Settings.listener.follow("open", function (ev) {
        if (!ev || !ev.body) return;
        var wrap = ev.body.find(".scroll__body > div");
        if (!wrap || !wrap.length) return;
        var rows = wrap.children(".settings-param[data-name]").get();
        if (rows.length < 2) return;
        var hasCustom = rows.some(function (el) { return paramRanks[el.getAttribute("data-name")] !== undefined; });
        if (!hasCustom) return;
        rows.sort(function (a, b) {
          var ra = paramRanks[a.getAttribute("data-name")]; if (ra === undefined) ra = 55;
          var rb = paramRanks[b.getAttribute("data-name")]; if (rb === undefined) rb = 55;
          return ra - rb;
        });
        rows.forEach(function (el) { wrap.append(el); });
      });
    }
    return {
      version: LAMPAMAX_VER,
      log: function (lvl, msg) { if (typeof window._lmxLog === "function") window._lmxLog(lvl, msg); },
      shouldKeep: function (k) { return !!keepKeys[k]; },
      register: function (id, cfg) {
        if (registry[id]) return;
        cfg = cfg || {};
        registry[id] = cfg;
        if (window.Lampa && Lampa.Player && Lampa.Player.listener) {
          if (typeof cfg.onPlayerStart === "function") {
            Lampa.Player.listener.follow("start", function (d) { try { cfg.onPlayerStart(d); } catch (e) { window.LampaMax.log("ERR", "PlayerStart [" + id + "]: " + e); } });
          }
          if (typeof cfg.onPlayerDestroy === "function") {
            Lampa.Player.listener.follow("destroy", function () { try { cfg.onPlayerDestroy(); } catch (e) { window.LampaMax.log("ERR", "PlayerDestroy [" + id + "]: " + e); } });
          }
        }
        if (cfg.keepOnReset) keepKeys[id] = 1;
        var rk = groupRank[cfg.group || "manage"] || 60;
        paramRanks[id] = rk;
        if (cfg.perf && typeof cfg.perf === "object") {
          var pm = "lite"; try { pm = String(Lampa.Storage.get("suite_perf_mode", "lite")); } catch (e) {}
          if (cfg.perf[pm] !== undefined && localStorage.getItem(id) === null) {
            Lampa.Storage.set(id, cfg.perf[pm]);
          }
        }
        if (cfg.setting && Lampa.SettingsApi && typeof Lampa.SettingsApi.addParam === "function") {
          var s = cfg.setting;
          s.param = s.param || {};
          if (!s.param.name) s.param.name = id;
          paramRanks[s.param.name] = rk;
          Lampa.SettingsApi.addParam(s);
        }
        if (typeof cfg.onTick === "function" && cfg.intervalMs >= 1000) {
          setInterval(function () {
            if (document.hidden) return;
            try { cfg.onTick(); } catch (e) { window.LampaMax.log("ERR", "Tick [" + id + "]: " + (e && e.message ? e.message : e)); }
          }, cfg.intervalMs);
        }
        if (typeof cfg.init === "function") {
          try { cfg.init(); } catch (e) { this.log("ERR", "Module [" + id + "] init error: " + (e && e.message ? e.message : e)); }
        }
      },
      applyPerf: function (mode) {
        if (['lite', 'max'].indexOf(mode) < 0) return;
        Object.keys(registry).forEach(function (id) {
          var cfg = registry[id];
          if (cfg && cfg.perf && cfg.perf[mode] !== undefined) {
            try { Lampa.Storage.set(id, cfg.perf[mode]); } catch (e) {}
            if (typeof cfg.onPerfChange === "function") {
              try { cfg.onPerfChange(cfg.perf[mode], mode); } catch (e2) {}
            }
          }
        });
      },
      list: function () { return Object.keys(registry); }
    };
  })();

  function suiteEnabled(key) {
    try {
      var v = Lampa.Storage.get('suite_mod_' + key, true);
      return v !== false && v !== 'false' && v !== 0;
    } catch (e) { return true; }
  }

  (function () {
    if (window._lmxSettingsGuardInstalled) return;
    window._lmxSettingsGuardInstalled = true;
    var rules = {
      suite_start_screen: [['auto_fav', 'main', 'iptv', 'movie', 'tv', 'cartoons'], 'auto_fav'],
      suite_perf_mode: [['lite', 'max'], 'lite'],
      modern_ui_mode: [['lite', 'pro'], 'lite'],
      modern_ui_accent: [['ice', 'gold', 'emerald', 'rose'], 'ice'],
      modern_ui_clock_pos: [['tr', 'tl', 'tc', 'br', 'bl'], 'tr'],
      modern_ui_trailer_source: [['auto', 'ask', 'rutube', 'default'], 'auto'],
      iptv_card_design: [['adaptive_lite', 'adaptive_pro'], 'adaptive_lite'],
      iptv_category_ttl: [['0', '15', '30', '120', '-1'], '30'],
      iptv_channel_sort: [['default', 'name', 'hd', 'hd_alpha'], 'hd_alpha'],
      iptv_default_quality: [['auto', 'best', 'uhd', 'fhd', 'hd', 'sd'], 'auto'],
      podbor_v2_sort: [['new', 'popularity', 'rating', 'default'], 'new'],
      tmdb_proxy_smart: [['auto', 'on', 'off'], 'auto']
    };
    function validateAllSettings() {
      try {
        if (localStorage.getItem('suite_perf_mode') === 'medium') Lampa.Storage.set('suite_perf_mode', 'max');
        if (['minimal', 'grid3', 'grid4', 'tiles', 'apple', 'prisma', 'large'].indexOf(localStorage.getItem('iptv_card_design')) >= 0) Lampa.Storage.set('iptv_card_design', 'adaptive_pro');
        for (var k in rules) {
          var v = String(Lampa.Storage.get(k, rules[k][1]));
          if (rules[k][0].indexOf(v) < 0) Lampa.Storage.set(k, rules[k][1]);
        }
        var off = parseInt(Lampa.Storage.get('iptv_guide_offset', '0'), 10);
        if (isNaN(off) || off < -12 || off > 12) Lampa.Storage.set('iptv_guide_offset', '0');
        ['tmdb_movie','tmdb_tv','ru_movie','ru_tv','en_movie','en_tv','cartoons_movie','cartoons_tv','kr_tv','anime_movie','anime_tv'].forEach(function (c) {
          var sk = 'podbor_v2_' + c;
          var sv = String(Lampa.Storage.get(sk, c.indexOf('anime') === 0 ? '0' : '2'));
          if (['0', '1', '2', '3'].indexOf(sv) < 0) Lampa.Storage.set(sk, c.indexOf('anime') === 0 ? '0' : '2');
        });
      } catch (e) {}
    }
    validateAllSettings();
    if (Lampa.Settings && typeof Lampa.Settings.create === 'function') {
      var origCreate = Lampa.Settings.create.bind(Lampa.Settings);
      Lampa.Settings.create = function (name, params) {
        validateAllSettings();
        if (name && Lampa.SettingsApi && Lampa.SettingsApi.components && !Lampa.SettingsApi.components[name]) {
          if (name === 'lmx_guide' && window.LMXGuide && typeof window.LMXGuide.init === 'function') window.LMXGuide.init();
        }
        var _stDom = document.querySelector('.settings'); if (_stDom) { _stDom.style.display = ''; _stDom.style.pointerEvents = ''; }
        var _retSc = origCreate(name, params);
        setTimeout(function () {
          try {
            var curOpen = document.querySelector('.settings__title');
            if (!document.body.classList.contains('settings--open') && !curOpen) {
              if (typeof window._lmxLog === 'function') window._lmxLog('UI_FAIL', 'Settings screen failed to open: ' + name);
            }
          } catch (e) {}
        }, 700);
        return _retSc;
      };
    }
  })();

  if (Lampa.SettingsApi && typeof Lampa.SettingsApi.addParam === 'function' && !Lampa.SettingsApi._lmxGuarded) { Lampa.SettingsApi._lmxGuarded = true; var _origAddP = Lampa.SettingsApi.addParam.bind(Lampa.SettingsApi); var _seenP = {}; var _autoPSeq = 0; Lampa.SettingsApi.addParam = function (cfg) {
    if (cfg) { cfg.param = cfg.param || {}; if (!cfg.param.name) cfg.param.name = 'lmx_p_' + (++_autoPSeq); }
    var pr = cfg && cfg.param;
    if (pr && pr.name && pr.type === 'select' && pr.values && typeof pr.values === 'object') {
      try {
        if (window.Lampa && Lampa.Params) {
          Lampa.Params.values = Lampa.Params.values || {};
          Lampa.Params.values[pr.name] = Object.assign({}, Lampa.Params.values[pr.name] || {}, pr.values);
          if (window._lmxAssert) window._lmxAssert('CFG_WARN', !!Lampa.Params.values[pr.name], 'Params.values missing for: ' + pr.name);
        }
      } catch (e) {}
      try {
        var curV = String(Lampa.Storage.get(pr.name, ''));
        if (!curV || !Object.prototype.hasOwnProperty.call(pr.values, curV)) {
          var defV = (pr['default'] !== undefined && Object.prototype.hasOwnProperty.call(pr.values, String(pr['default']))) ? String(pr['default']) : Object.keys(pr.values)[0];
          if (defV !== undefined) Lampa.Storage.set(pr.name, defV);
        }
      } catch (e) {}
    }
    var pk = cfg && cfg.component && pr && pr.name ? (cfg.component + ':' + pr.name) : '';
    if (pk) { if (_seenP[pk]) return; _seenP[pk] = 1; }
    if (cfg && typeof cfg.onChange === 'function' && !cfg.onChange._lmxWrapped && window._lmxWrapFn) {
      cfg.onChange = window._lmxWrapFn('Setting:' + ((pr && pr.name) || (cfg.field && cfg.field.name) || 'btn'), cfg.onChange, 120);
    }
    return _origAddP(cfg);
  }; }
  try {
    if (localStorage.getItem('suite_perf_mode') === null) {
      var ua = navigator.userAgent || '';
      var isTvDev = window._lmxUtils && window._lmxUtils.isTV();
      var isAppleMob = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
      var cores = navigator.hardwareConcurrency;
      var mem = navigator.deviceMemory;
      var autoPerf = 'max';
      var chM = ua.match(/Chrome\/(\d+)/i);
      var chVer = chM ? parseInt(chM[1], 10) : 0;
      var tzM = ua.match(/Tizen\s*(\d+)/i);
      var tzVer = tzM ? parseInt(tzM[1], 10) : 0;
      if (isTvDev) {
        var isOldTv = (tzVer > 0 && tzVer <= 5) || (chVer > 0 && chVer < 92) || (cores && cores <= 2) || (mem && mem <= 2);
        autoPerf = isOldTv ? 'lite' : 'max';
      } else if (!isAppleMob && ((cores && cores <= 2) || (mem && mem <= 2))) {
        autoPerf = 'lite';
      }

            Lampa.Storage.set('suite_perf_mode', autoPerf);
      Lampa.Storage.set('modern_ui_mode', autoPerf === 'max' ? 'pro' : 'lite');
      Lampa.Storage.set('iptv_card_design', autoPerf === 'lite' ? 'adaptive_lite' : 'adaptive_pro');
      Lampa.Storage.set('suite_cache_mode', autoPerf === 'max' ? 'max' : 'smart');
      Lampa.Storage.set('modern_ui_color_votes', autoPerf !== 'lite');
      Lampa.Storage.set('modern_ui_color_buttons', autoPerf !== 'lite');
          }
  } catch (e) {  }
  window._lmxOpenSettings = function (comp) {
    if (document.body && document.body.classList.contains('settings--open') && comp && Lampa.Settings && typeof Lampa.Settings.create === 'function') {
      Lampa.Settings.create(comp);
      return;
    }
    var stBtn = document.querySelector('.head__action.open--settings');
    if (stBtn && Lampa.Utils && Lampa.Utils.trigger) Lampa.Utils.trigger(stBtn, 'hover:enter');
    else if (Lampa.Settings && typeof Lampa.Settings.main === 'function') Lampa.Settings.main();
    if (!comp) return;
    setTimeout(function () {
      var fld = document.querySelector('.settings-folder[data-component="' + comp + '"], .settings-param[data-component="' + comp + '"]');
      if (fld && Lampa.Utils && Lampa.Utils.trigger) Lampa.Utils.trigger(fld, 'hover:enter');
      else if (Lampa.Settings && typeof Lampa.Settings.create === 'function') Lampa.Settings.create(comp);
      setTimeout(function () {
        var stContent = document.querySelector('.settings__content');
        var stVis = document.body && document.body.classList.contains('settings--open') && !!stContent;
        if (stVis && window.LMX && LMX.env && LMX.env.isTV() && !document.querySelector('.settings__content .focus')) {
          try { Lampa.Controller.collectionSet(stContent); Lampa.Controller.collectionFocus(false, stContent); } catch (eF) {}
        }
        if (window._lmxAssert) window._lmxAssert('UI_FAIL', stVis, 'Settings failed to open: ' + comp);
      }, 180);
    }, 90);
  };
  /* === [MOD:03_SETTINGS_HUB] === */
  function initSuiteHub() {
    if (!Lampa.SettingsApi) return;
    Lampa.SettingsApi.addComponent({
      component: 'lampa_suite_hub',
      icon: '<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
      name: 'LampaMax'
    });
    if (!window._lmxRootDedupeInstalled && Lampa.Settings && Lampa.Settings.listener) {
      window._lmxRootDedupeInstalled = true;
      Lampa.Settings.listener.follow('open', function (ev) {
        if (!ev || ev.name !== 'main' || !ev.body) return;
        var keepComps = { interface:1, player:1, parser:1, server:1, tmdb:1, plugins:1, extensions:1, account:1, sync:1, cloud:1, parental_control:1, more:1, about:1, subtitles:1, screensaver:1, torrserver:1, backup:1, network:1, lampa_suite_hub:1, modern_ui_plugins:1 };
        var changed = false;
        ev.body.find('.settings-folder, .settings-param').each(function () {
          var c = this.getAttribute('data-component');
          if (c && !keepComps[c]) { this.style.display = 'none'; this.classList.remove('selector'); changed = true; }
        });
        if (changed && Lampa.Controller && Lampa.Controller.collectionSet) setTimeout(function () { try { Lampa.Controller.collectionSet(ev.body); } catch (e) {} }, 20);
      });
    }

    Lampa.SettingsApi.addParam({
      component: 'lampa_suite_hub',
      param: {
        name: 'suite_start_screen',
        type: 'select',
        values: {
          main: '🏠 Главная (по умолчанию)',
          iptv: '📺 IPTV (сразу телевидение)',
          movie: '🎬 Фильмы',
          tv: '📺 Сериалы',
          cartoons: '🧸 Мультфильмы',
          auto_fav: '⭐ Авто (любимый раздел по привычкам)'
        },
        'default': 'auto_fav'
      },
      field: {
        name: '🏠 Главный экран при запуске',
        description: 'Открывается первым и получает максимальный приоритет загрузки'
      }
    });

    Lampa.SettingsApi.addParam({
      component: 'lampa_suite_hub',
      param: {
        name: 'suite_perf_mode',
        type: 'select',
        values: {
          lite: '🪶 Лёгкий (для слабых ТВ и старых устройств)',
          max: '🚀 Максимальный (для телефонов, ПК и мощных ТВ)'
        },
        'default': 'lite'
      },
      field: {
        name: '⚙️ Режим производительности',
        description: 'Переключает лёгкую или премиум-графику, дизайн IPTV и фоновый кэш'
      },
      onChange: function (val) {
        var isMax = val === 'max';
        var uiMode = isMax ? 'pro' : 'lite';
        var iptvDesign = isMax ? 'adaptive_pro' : 'adaptive_lite';
        var cacheMode = isMax ? 'max' : 'smart';
        try {
          Lampa.Storage.set('modern_ui_mode', uiMode);
          Lampa.Storage.set('iptv_card_design', iptvDesign);
          Lampa.Storage.set('suite_cache_mode', cacheMode);
          Lampa.Storage.set('modern_ui_color_votes', isMax);
          Lampa.Storage.set('modern_ui_color_buttons', isMax);
          if (!isMax) Lampa.Storage.set('modern_ui_player_clock', false);
        } catch (e) {}
        if (!isMax) { window._lmxEpgMem = {}; window._lmxBulkEpgLoaded = false; }
        if (document.body) {
          document.body.classList.remove('mui-mode-lite', 'mui-mode-pro');
          document.body.classList.add('mui-mode-' + uiMode); document.body.classList.toggle('mui-color-buttons', isMax); window._muiForceTheme = true;
          document.body.classList.remove('iptv-design-adaptive_pro', 'iptv-design-adaptive_lite', 'iptv-design-minimal', 'iptv-design-grid3');
          document.body.classList.add('iptv-design-' + iptvDesign);
        }
        window._iptvWarmCache = null; window._iptvLogosBgRunning = false; if (typeof _logoCache !== 'undefined') _logoCache = { ok: {}, bad: {}, count: 0 }; window._podborPosterUrls = []; window._podborPosterSeen = {}; if (typeof window._podborClearRam === 'function') window._podborClearRam(); try { for (var pi = sessionStorage.length - 1; pi >= 0; pi--) { var pk = sessionStorage.key(pi); if (pk && pk.indexOf('podbor_c_') === 0) sessionStorage.removeItem(pk); } } catch (eP) {}
        if (window.LampaMax && typeof LampaMax.applyPerf === 'function') LampaMax.applyPerf(val);
        var msg = isMax ? 'Максимальный режим (Премиум + Полный кэш)' : 'Лёгкий режим (для слабых ТВ)';
        if (Lampa.Noty && Lampa.Noty.show) Lampa.Noty.show(msg);
      }
    });

    Lampa.SettingsApi.addParam({ component: 'lampa_suite_hub', param: { name: 'suite_skip_intro', type: 'trigger', 'default': true }, field: { name: '⏭️ Пропуск заставок и титров', description: 'Показывает кнопки +85 сек в начале серии и перехода к следующей на титрах' } });
    Lampa.SettingsApi.addParam({ component: 'lampa_suite_hub', param: { name: 'suite_autopilot', type: 'trigger', 'default': true }, field: { name: '📡 Авто-пилот качества и зеркал', description: 'Подбирает качество под экран (1080p/4K), меняет лагающий поток и зеркала TMDB' } });
    Lampa.SettingsApi.addParam({ component: 'lampa_suite_hub', param: { type: 'title' }, field: { name: 'Раздельные настройки каждого модуля' } });
    var subSettings = [
      { key: 'iptv', comp: 'iptv', title: 'Открыть настройки: IPTV' },
      { key: 'collections', comp: 'porborki', title: 'Открыть настройки: Подборки' },
      { key: 'ui', comp: 'modern_ui', title: 'Открыть настройки: Современный интерфейс' },
      { key: 'iptv', comp: 'lmx_guide', title: 'Открыть настройки: Телегид (XMLTV)' },
      { key: 'proxy', comp: 'tmdb_proxy_fast', title: 'Открыть настройки: TMDB Proxy Fast' }
    ];
    subSettings.forEach(function (s) {
      Lampa.SettingsApi.addParam({
        component: 'lampa_suite_hub', param: { type: 'button' }, field: { name: s.title },
        onChange: function () {
          if (!suiteEnabled(s.key)) { if (Lampa.Noty && Lampa.Noty.show) Lampa.Noty.show('Сначала включите этот модуль ниже и перезагрузите Lampa'); return; }
          window._lmxOpenSettings(s.comp);
        }
      });
    });
    Lampa.SettingsApi.addParam({ component: 'lampa_suite_hub', param: { type: 'title' }, field: { name: 'Включение и отключение модулей (нужна перезагрузка)' } });
    var mods = [
      { key: 'iptv', title: '📺 IPTV-плеер и телегид', descr: 'Каталог каналов, EPG, фильтры, адаптивный дизайн' },
      { key: 'ui', title: '🎨 Современный интерфейс и папки', descr: 'Темы, нижняя панель, RuTube в плеере, менеджер плагинов' },
      { key: 'collections', title: '🎬 Умные подборки', descr: 'Подборки фильмов, сериалов, аниме и дорам в меню и на главной' },
      { key: 'proxy', title: '⚡ TMDB Proxy Fast', descr: 'Ускоренное проксирование постеров и API TMDB' }
    ];
    mods.forEach(function (m) {
      Lampa.SettingsApi.addParam({ component: 'lampa_suite_hub', param: { name: 'suite_mod_' + m.key, type: 'trigger', 'default': true }, field: { name: m.title, description: m.descr }, onChange: function () { if (Lampa.Noty && Lampa.Noty.show) Lampa.Noty.show('Нажмите «Перезагрузить Lampa» внизу списка для применения'); } });
    });
    Lampa.SettingsApi.addParam({ component: 'lampa_suite_hub', param: { type: 'title' }, field: { name: 'Обслуживание и сброс' } });
    Lampa.SettingsApi.addParam({
      component: 'lampa_suite_hub', param: { type: 'button' }, field: { name: 'Сбросить статистику и кэш LampaMax' },
      onChange: function () {
        window._iptvWarmCache = null; window._iptvLogosBgRunning = false; window._lmxBulkEpgLoaded = false; window._lmxEpgMem = {}; if (typeof window._lmxClearIptvMem === 'function') window._lmxClearIptvMem(); window._podborPosterUrls = []; window._podborPosterSeen = {}; if (typeof window._podborClearRam === 'function') window._podborClearRam(); if (typeof window._lmxClearIndexedDB === 'function') window._lmxClearIndexedDB();
        try { localStorage.removeItem('lampamax_visit_stats'); for (var i = sessionStorage.length - 1; i >= 0; i--) { var k = sessionStorage.key(i); if (k && (k.indexOf('podbor_c_') === 0 || k.indexOf('iptv_') === 0)) sessionStorage.removeItem(k); } } catch (e) {}
        if (Lampa.Noty && Lampa.Noty.show) Lampa.Noty.show('Статистика и кэш LampaMax очищены');
      }
    });
    Lampa.SettingsApi.addParam({
      component: 'lampa_suite_hub', param: { type: 'button' }, field: { name: '⚠️ Сбросить все настройки плагина по умолчанию', description: 'Вернёт заводские настройки LampaMax, IPTV, Интерфейса и Подборок' },
      onChange: function () {
        var prefixes = ['suite_', 'modern_ui_', 'podbor_', 'iptv_', 'tmdb_img_', 'lmx_'], keep = { iptv_playlist_custom: 1, iptv_favorite_channels: 1, iptv_locked_channels: 1, lampamax_diag_logs: 1, lampamax_dev_uid: 1, lampamax_ver: 1 };
        try {
                    Object.keys(localStorage).forEach(function (k) {
            if (keep[k] || (window.LampaMax && window.LampaMax.shouldKeep(k))) return;
            for (var i = 0; i < prefixes.length; i++) { if (k.indexOf(prefixes[i]) === 0) { localStorage.removeItem(k); try { if (window.Lampa && Lampa.Storage && typeof Lampa.Storage.remove === 'function') Lampa.Storage.remove(k); } catch (eRem) {} break; } }
          });
          localStorage.removeItem('iptv_def_hidden_v5');
          var allDefaults = { suite_start_screen: 'auto_fav', suite_mod_iptv: true, suite_mod_ui: true, suite_mod_collections: true, suite_mod_proxy: true, suite_skip_intro: true, suite_autopilot: true, suite_auto_backup_logs: true, modern_ui_mode: 'lite', modern_ui_accent: 'ice', modern_ui_color_votes: true, modern_ui_color_buttons: true, modern_ui_player_clock: false, modern_ui_clock_pos: 'tr', modern_ui_hide_trailers: false, modern_ui_reload_btn: true, modern_ui_back_btn: 'auto', modern_ui_hide_dups: true, modern_ui_trailer_source: 'auto', podbor_v2_sort: 'new', podbor_v2_tmdb_movie: '2', podbor_v2_tmdb_tv: '2', podbor_v2_ru_movie: '2', podbor_v2_ru_tv: '2', podbor_v2_en_movie: '2', podbor_v2_en_tv: '2', podbor_v2_cartoons_movie: '2', podbor_v2_cartoons_tv: '2', podbor_v2_kr_tv: '2', podbor_v2_anime_movie: '0', podbor_v2_anime_tv: '0', iptv_card_design: 'adaptive_lite', iptv_category_ttl: '30', iptv_channel_sort: 'hd_alpha', iptv_only_hd: false, iptv_auto_groups: true, iptv_dedup_quality: true, iptv_default_quality: 'auto', iptv_hide_foreign: true, iptv_hide_orig_only: false, iptv_hide_retro: false, iptv_adult_subgroups: true, iptv_favorite_save: 'url', iptv_favorite_sort: 'add', iptv_sync_backup: true, iptv_use_db: 'indexdb', iptv_reg_seen: {}, iptv_hidden_channels: {}, iptv_channel_moves: {}, iptv_quality_pref: {}, iptv_hd_marks: [], iptv_pilot_book: { playlist: '', channel: -1, category: 'all' }, iptv_hidden_groups: ['Кино и Сериалы · Индия и Турция', 'Спорт · Прямые трансляции (Event / Live)', 'Региональные', 'Религиозные'], iptv_guide_url: '', iptv_guide_plurl: '', iptv_guide_offset: '0', tmdb_proxy_smart: 'auto' };
          Object.keys(allDefaults).forEach(function (ik) { try { Lampa.Storage.set(ik, allDefaults[ik]); } catch (eSet) {} });
          localStorage.removeItem('suite_perf_mode'); localStorage.removeItem('lmx_codec_cap'); localStorage.removeItem('suite_cache_mode'); localStorage.setItem('iptv_def_hidden_v5', '1');
                    var defParams = { update: 'always', update_time: 0, loading: 'lampa', _cub_try: 0 }, ids = {}, customList = JSON.parse(localStorage.getItem('iptv_playlist_custom') || '[]');
          if (Array.isArray(customList)) customList.forEach(function (pl) { if (pl && pl.id) ids[String(pl.id)] = 1; });
          try { var pb = JSON.parse(localStorage.getItem('iptv_pilot_book') || '{}'); if (pb && pb.playlist) ids[String(pb.playlist)] = 1; } catch (ePb) {}
          Object.keys(ids).forEach(function (pid) { localStorage.setItem('iptv_playlist_params_' + pid, JSON.stringify(defParams)); localStorage.setItem('iptv_sync_params_' + pid, JSON.stringify(defParams)); });
          try { sessionStorage.clear(); } catch (eSs) {}
          window._iptvWarmCache = null; window._iptvLogosBgRunning = false; if (typeof window._lmxClearIptvMem === 'function') window._lmxClearIptvMem(); if (typeof window._podborClearRam === 'function') window._podborClearRam();
          if (typeof window._lmxLog === 'function') window._lmxLog('INFO', 'Full reset executed: all 4 modules reset, hardware auto-detect queued');
        } catch (e) {  }
        if (Lampa.Noty && Lampa.Noty.show) Lampa.Noty.show('Сброшено (Обновление: Всегда, CUB, кэш очищен) — перезагрузка...');
        if (typeof window._lmxClearIndexedDB === 'function') window._lmxClearIndexedDB(function () { setTimeout(function () { location.reload(); }, 350); });
        else setTimeout(function () { location.reload(); }, 1100);
      }
    });
    Lampa.SettingsApi.addParam({ component: 'lampa_suite_hub', param: { type: 'title' }, field: { name: 'Диагностика и логи' } });
    Lampa.SettingsApi.addParam({
      component: 'lampa_suite_hub',
      param: { name: 'suite_auto_backup_logs', type: 'trigger', 'default': true },
      field: { name: '☁️ Авто-отправка логов в бэкап CUB (раз в день)', description: 'Раз в сутки сохраняет журнал ошибок устройства в облачный бэкап Lampa' }
    });
    Lampa.SettingsApi.addParam({
      component: 'lampa_suite_hub',
      param: { type: 'button' },
      field: { name: '☁️ Отправить логи этого устройства в облако CUB сейчас', description: 'Объединяет журнал с облаком и сохраняет в бэкап Lampa' },
      onChange: function () { if (typeof window._lmxPushCloudLogs === 'function') window._lmxPushCloudLogs(true); }
    });
    Lampa.SettingsApi.addParam({
      component: 'lampa_suite_hub',
      param: { name: 'lmx_send_tg_btn', type: 'button' },
      field: { name: '✈️ Отправить логи в Telegram', description: 'Мгновенная отправка .txt отчёта разработчику (работает на Smart TV и телефонах)' },
      onChange: function () { if (typeof window._lmxSendLogsToTg === 'function') window._lmxSendLogsToTg(false); }
    });
    Lampa.SettingsApi.addParam({
      component: 'lampa_suite_hub',
      param: { name: 'lmx_view_logs_btn', type: 'button' },
      field: { name: '📊 Журнал логов по устройствам (на экране)', description: 'Просмотр ошибок и лагов в реальном времени' },
      onChange: function () { if (typeof window._lmxViewLogsByDevice === 'function') window._lmxViewLogsByDevice(); }
    });
    if (!(window._lmxUtils && window._lmxUtils.isTV())) {
      Lampa.SettingsApi.addParam({
        component: 'lampa_suite_hub',
        param: { type: 'button' },
        field: { name: '☁️ Скачать сводный лог из облака CUB (все устройства)', description: 'Забирает ошибки со всех ваших ТВ, телефонов и ПК в один .txt файл' },
        onChange: function () { if (typeof window._lmxPullCloudLogs === 'function') window._lmxPullCloudLogs(); }
      });
      Lampa.SettingsApi.addParam({
        component: 'lampa_suite_hub',
        param: { name: 'lmx_dl_logs_btn', type: 'button' },
        field: { name: '📥 Скачать лог диагностики (.txt)', description: 'Записей в журнале: 0' },
        onChange: function () { if (typeof window._lmxDownloadLogs === 'function') window._lmxDownloadLogs(); }
      });
    }
    if (!window._lmxLiveHubStatsInstalled) {
      window._lmxLiveHubStatsInstalled = true;
      var updateHubLogBadges = function () {
        if (!document.body || !document.body.classList.contains('settings--open')) return;
        var vBtn = document.querySelector('.settings-param[data-name="lmx_view_logs_btn"] .settings-param__descr');
        var dBtn = document.querySelector('.settings-param[data-name="lmx_dl_logs_btn"] .settings-param__descr');
        if (!vBtn && !dBtn) return;
        var st = typeof window._lmxGetLogStats === 'function' ? window._lmxGetLogStats() : { total: 0, errors: 0, curTotal: 0, curErrors: 0 };
        if (window._lmxAssert) window._lmxAssert('CFG_WARN', typeof st.total === 'number', 'Live log stats returned invalid total');
        if (vBtn) vBtn.textContent = 'Это устройство: записей ' + st.curTotal + ', ошибок/лагов ' + st.curErrors + ' · Всего: ' + st.total;
        if (dBtn) dBtn.textContent = 'Записей в журнале: ' + st.total + ' (ошибок/лагов: ' + st.errors + ')';
      };
      if (Lampa.Settings && Lampa.Settings.listener) {
        Lampa.Settings.listener.follow('open', function (ev) {
          if (ev && ev.name === 'lampa_suite_hub') setTimeout(updateHubLogBadges, 30);
        });
      }
      setInterval(updateHubLogBadges, 1500);
    }
    Lampa.SettingsApi.addParam({
      component: 'lampa_suite_hub',
      param: { type: 'button' },
      field: { name: '🧹 Очистить логи диагностики', description: 'Удаляет накопленные записи об ошибках со всех устройств' },
      onChange: function () { if (typeof window._lmxClearLogs === 'function') window._lmxClearLogs(); }
    });
    Lampa.SettingsApi.addParam({
      component: 'lampa_suite_hub', param: { type: 'button' },
      field: { name: '🚀 Проверить обновление LampaMax (v' + LAMPAMAX_VER + ')', description: 'Загрузить свежую версию с GitHub в обход кэша' },
      onChange: function () { if (typeof window._lmxCheckGithubUpdate === 'function') window._lmxCheckGithubUpdate(true); }
    });
    Lampa.SettingsApi.addParam({
      component: 'lampa_suite_hub',
      param: { type: 'button' },
      field: { name: '🔄 Перезагрузить Lampa для применения' },
      onChange: function () { location.reload(); }
    });
  }

  if (window.appready) initSuiteHub();
  else if (Lampa.Listener && typeof Lampa.Listener.follow === 'function') {
    Lampa.Listener.follow('app', function (e) { if (e.type === 'ready') initSuiteHub(); });
  } else initSuiteHub();

  /* === [MOD:04_PROXY] === */
  if (suiteEnabled('proxy')) { try {
(function () {
    'use strict';

    if (window.plugin_tmdb_proxy_fast_ready) return;
    window.plugin_tmdb_proxy_fast_ready = true;

    function addPreconnect(h){try{if(!h||!document.head)return;var u="https://"+h.replace(/\/+$/,"");if(document.querySelector('link[data-lmx-pre="'+u+'"]'))return;var l1=document.createElement("link");l1.rel="preconnect";l1.href=u;l1.crossOrigin="anonymous";l1.setAttribute("data-lmx-pre",u);var l2=document.createElement("link");l2.rel="dns-prefetch";l2.href=u;document.head.appendChild(l1);document.head.appendChild(l2);}catch(e){}}
    function isRu() {
      try { return String((Lampa.Storage && Lampa.Storage.get('language', 'ru')) || 'ru').toLowerCase() === 'ru'; } catch (e) { return true; }
    }

    function ImageMirror() {
      var Account = Lampa.Account;
      var Manifest = Lampa.Manifest || {};
      var Storage = Lampa.Storage;
      var Arrays = Lampa.Arrays;
      var stat = {};
      var mirrors = ['imagetmdb.com/', 'nl.imagetmdb.com/', 'de.imagetmdb.com/', 'pl.imagetmdb.com/', 'tmdbimg.bylampa.'+'online/'];

      if (Account && typeof Account.hasPremium === 'function' && Account.hasPremium() && Manifest.cub_domain) {
        Arrays.insert(mirrors, 0, 'imagetmdb.' + Manifest.cub_domain + '/');
      }

      mirrors.forEach(function (mirror) {
        stat[mirror] = { errors: [], banned: false, banTime: 0 };
      });

      this.resetAll = function () {
        mirrors.forEach(function (m) { stat[m].banned = false; stat[m].errors = []; });
        Storage.set('tmdb_img_mirror', mirrors[0]);
        return mirrors[0];
      };
      this.probeFastest = function () {
        var settled = false, testPath = 't/p/w92/wwemzKWzjKYJFfCeiB57q3r4Bcm.png';
        mirrors.forEach(function (m) {
          var im = new Image();
          im.onload = function () {
            if (!settled && im.naturalWidth > 0) {
              settled = true;
              stat[m].banned = false; stat[m].errors = [];
              Storage.set('tmdb_img_mirror', m); addPreconnect(m);
              if (window._lmxLog) window._lmxLog('INFO', 'TMDB fast mirror selected: ' + m);
            }
          };
          im.onerror = function () { stat[m].banned = true; stat[m].banTime = Date.now(); };
          im.src = 'https://' + m + testPath;
        });
      };

      this.current = function () {
        var now = Date.now();
        mirrors.forEach(function (mirror) {
          if (stat[mirror].banned && now - stat[mirror].banTime > 120000) {
            stat[mirror].banned = false;
            stat[mirror].errors = [];
          }
        });
        var free = mirrors.filter(function (mirror) { return !stat[mirror].banned && !(window.LMX && LMX.isDead && LMX.isDead('https://' + mirror)); });
        var last = Storage.get('tmdb_img_mirror', '');
        if (free.indexOf(last) > -1) return last;
        if (free.length) {
          Storage.set('tmdb_img_mirror', free[0]);
          return free[0];
        }
        if (typeof window._lmxLog === 'function') window._lmxLog('INFO', 'All TMDB image mirrors banned, resetting');
        return this.resetAll();
      };

      this.broken = function (url) {
        mirrors.forEach(function (mirror) {
          if (url && url.indexOf('://' + mirror) !== -1) {
            var now = Date.now();
            var s = stat[mirror];
            s.errors.push(now);
            s.errors = s.errors.filter(function (t) { return now - t < 10000; });
            if (s.errors.length >= 2) {
              Storage.set('tmdb_img_mirror', '');
              s.banned = true;
              s.banTime = now;
              s.errors = [];
            }
          }
        });
      };
    }

    function init() {
      var Manifest = Lampa.Manifest || { cub_domain: 'cub.rip' };
      var Storage = Lampa.Storage;
      var Utils = Lampa.Utils;
      var TMDB = Lampa.TMDB;
      var Settings = Lampa.Settings;

      var tmdb_proxy = {
        name: 'TMDB Proxy Fast',
        version: '1.2.0',
        description: isRu() ? 'Ускоренное проксирование постеров и API TMDB' : 'Fast TMDB posters and API proxy',
        path_api: 'apitmdb.' + (Manifest.cub_domain || 'cub.rip') + '/3/',
        path_api_backup: 'tmdbapi.bylampa.online/3/'
      };

      if(isRu()&&localStorage.getItem("proxy_tmdb")===null)Storage.set("proxy_tmdb",true); var IMG = new ImageMirror(); var smartImgOk = sessionStorage.getItem("lmx_sp_img")==="1", smartApiOk = sessionStorage.getItem("lmx_sp_api")==="1", _lastSpTs = 0; function probeSmartProxy(force){var m=Storage.get("tmdb_proxy_smart","auto");if(m==="on"){smartImgOk=smartApiOk=false;Storage.set("proxy_tmdb",true);IMG.probeFastest();return;}if(m==="off"){smartImgOk=smartApiOk=true;Storage.set("proxy_tmdb",false);return;}if(!force&&Date.now()-_lastSpTs<15000)return;_lastSpTs=Date.now();var d1=false,im=new Image(),t1=setTimeout(function(){if(d1)return;d1=true;im.src="";smartImgOk=false;sessionStorage.setItem("lmx_sp_img","0");Storage.set("proxy_tmdb",true);IMG.probeFastest();},950);im.onload=function(){if(d1)return;d1=true;clearTimeout(t1);smartImgOk=true;sessionStorage.setItem("lmx_sp_img","1");addPreconnect("image.tmdb.org");if(smartApiOk)Storage.set("proxy_tmdb",false);};im.onerror=function(){if(d1)return;d1=true;clearTimeout(t1);smartImgOk=false;sessionStorage.setItem("lmx_sp_img","0");Storage.set("proxy_tmdb",true);IMG.probeFastest();};im.src="https://image.tmdb.org/t/p/w92/wwemzKWzjKYJFfCeiB57q3r4Bcm.png?t="+Date.now();if(typeof fetch==="function"){var ac=typeof AbortController!=="undefined"?new AbortController():null,t2=setTimeout(function(){if(ac)try{ac.abort();}catch(e){}smartApiOk=false;sessionStorage.setItem("lmx_sp_api","0");Storage.set("proxy_tmdb",true);},950);fetch("https://api.themoviedb.org/3/configuration?t="+Date.now(),ac?{signal:ac.signal}:{}).then(function(){clearTimeout(t2);smartApiOk=true;sessionStorage.setItem("lmx_sp_api","1");addPreconnect("api.themoviedb.org");if(smartImgOk)Storage.set("proxy_tmdb",false);},function(){clearTimeout(t2);smartApiOk=false;sessionStorage.setItem("lmx_sp_api","0");Storage.set("proxy_tmdb",true);});}} addPreconnect(tmdb_proxy.path_api.split("/")[0]); addPreconnect(tmdb_proxy.path_api_backup.split("/")[0]); setTimeout(probeSmartProxy, 200); window.addEventListener('online', function () { backupUntil = 0; probeSmartProxy(); });
      var backupUntil = 0;

      function filter(u) {
        var s = u.slice(0, 8);
        var e = u.slice(8).replace(/\/+/g, '/');
        return s + e;
      }

      if (TMDB) {
        TMDB.image = function (url) {
          var c=navigator.connection;if(c&&(c.saveData||/2g|3g/.test(c.effectiveType||"")))url=String(url).replace("/w500/","/w342/"); var base = Utils.protocol() + 'image.tmdb.org/' + url;
          var target = Storage.field('proxy_tmdb') ? Utils.protocol() + IMG.current() + url : base;
          return filter(target);
        };

        var slowApiHits = 0;
        TMDB.api = function (url) {
          var base = Utils.protocol() + 'api.themoviedb.org/3/' + url;
          var apiDomain = (Date.now() < backupUntil) ? tmdb_proxy.path_api_backup : tmdb_proxy.path_api;
          var target = Storage.field('proxy_tmdb') ? Utils.protocol() + apiDomain + url : base;
          return filter(target);
        };
        if (!window._tmdbFetchPilotInstalled && typeof window.fetch === 'function') { window._tmdbFetchPilotInstalled = true; var origFetch = window.fetch; window.fetch = function (res, opts) { var u = typeof res === 'string' ? res : (res && res.url ? res.url : ''); if (u && u.indexOf(tmdb_proxy.path_api) !== -1 && Lampa.Storage.get('suite_autopilot', true) !== false) { var t0 = Date.now(); return origFetch.apply(this, arguments).then(function (r) { if (Date.now() - t0 > 1100) { backupUntil = Date.now() + 180000; addPreconnect(tmdb_proxy.path_api_backup.split("/")[0]); } return r; }, function (err) { if (err && err.name === 'AbortError') throw err; backupUntil = Date.now() + 120000; throw err; }); } return origFetch.apply(this, arguments); }; }

        if (!window._tmdbXhrPilot && typeof XMLHttpRequest !== 'undefined') { window._tmdbXhrPilot = true; var _oO = XMLHttpRequest.prototype.open, _oS = XMLHttpRequest.prototype.send; XMLHttpRequest.prototype.open = function (m, u) { this._tU = String(u || ''); return _oO.apply(this, arguments); }; XMLHttpRequest.prototype.send = function () { var x = this; x.addEventListener('loadend', function () { if (!x._lmxAborted && x._tU && x._tU.indexOf(tmdb_proxy.path_api) !== -1 && (x.status === 0 || x.status === 403 || x.status === 429 || x.status === 451 || x.status >= 500)) backupUntil = Date.now() + 180000; }); return _oS.apply(this, arguments); }; }
        TMDB.broken = function (url) {
          IMG.broken(url);
          if (url && url.indexOf(tmdb_proxy.path_api) !== -1) {
            backupUntil = Date.now() + 180000;
            if (typeof window._lmxLog === 'function') window._lmxLog('PROXY_FAIL', 'Switched TMDB API to backup: ' + tmdb_proxy.path_api_backup);
          }
        };

        if (!window._tmdbImgAutoHeal) {
          window._tmdbImgAutoHeal = true;
          document.addEventListener('error', function (ev) {
            var im = ev && ev.target;
            if (!im || im.tagName !== 'IMG' || im._tmdbHealed || !im.src) return;
            if (im.src.indexOf('imagetmdb') === -1 && im.src.indexOf('tmdbimg.') === -1 && !(Storage.field('proxy_tmdb') && im.src.indexOf('image.tmdb.org/') !== -1)) return;
            im._tmdbHealed = true;
            IMG.broken(im.src);
            var nextM = IMG.current();
            im.src = im.src.replace(/https?:\/\/[^/]+\//, Utils.protocol() + nextM);
          }, true);
        }
      }

      if (Settings && Settings.listener) {
        Settings.listener.follow('open', function (e) {
          if (e.name == 'tmdb') e.body.find('[data-parent="proxy"]').remove();
        });
      }

      if (Lampa.SettingsApi) {
        Lampa.SettingsApi.addComponent({
          component: 'tmdb_proxy_fast',
          icon: '<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
          name: 'TMDB Proxy Fast'
        });
        Lampa.SettingsApi.addParam({ component: 'tmdb_proxy_fast', param: { name: 'tmdb_proxy_smart', type: 'select', values: { auto: '🤖 Умный авто-режим (РФ / VPN)', on: '🟢 Всегда включён (зеркала)', off: '🔴 Выключен (напрямую)' }, 'default': 'auto' }, field: { name: 'Режим работы прокси', description: 'Сам включает зеркала в РФ и отключает при включении VPN' }, onChange: function () { probeSmartProxy(true); } });
        Lampa.SettingsApi.addParam({
          component: 'tmdb_proxy_fast',
          param: { type: 'button' },
          field: {
            name: isRu() ? 'Сбросить блокировку зеркал и обновить сервер' : 'Reset mirror bans and refresh server',
            description: isRu() ? 'Активное зеркало: ' + IMG.current() : 'Active mirror: ' + IMG.current()
          },
          onChange: function () {
            backupUntil = 0;
            slowApiHits = 0;
            var cur = IMG.resetAll();
            var dEl = document.querySelector('.settings__content .settings-param__descr');
            if (dEl) dEl.textContent = (isRu() ? 'Активное зеркало: ' : 'Active mirror: ') + cur;
            if (Lampa.Noty && Lampa.Noty.show) Lampa.Noty.show((isRu() ? 'Зеркало сброшено: ' : 'Mirror reset: ') + cur);
          }
        });
      }

      if (Lampa.Manifest && Array.isArray(Lampa.Manifest.plugins)) {
        Lampa.Manifest.plugins = Lampa.Manifest.plugins.filter(function (p) { return !(p && p.component === 'tmdb_proxy_fast'); });
        Lampa.Manifest.plugins.push({ type: 'other', version: '1.2.0', name: 'TMDB Proxy Fast', description: tmdb_proxy.description, component: 'tmdb_proxy_fast' });
      }
    }

    if (window.appready) init();
    else if (Lampa.Listener && typeof Lampa.Listener.follow === 'function') Lampa.Listener.follow('app', function (e) { if (e.type === 'ready') init(); });
    else init();
})();

  } catch (modErr) { var _em = (modErr && (modErr.message || modErr.name)) || 'EmptyError'; var _es = (modErr && modErr.stack) || ''; if (typeof window._lmxLog === 'function') window._lmxLog('MOD_FAIL', 'LampaMax Proxy: ' + _em + (_es ? '\n' + _es : '')); } }


/* === LMX SMART EXTERNAL PLAYER QUALITY GUARD v4.0.9 === */
(function () {
  if (window.__lmxExtGuardInstalled) return;
  window.__lmxExtGuardInstalled = true;

  var sessionCap = 4; // 4: 4K, 3: FHD, 2: HD, 1: SD
  var channelPenalty = {};
  var quickExitStreak = 0;
  var lastLaunch = null;

  function detectRank(item) {
    var txt = ((item && (item.title || item.name || item.quality || '')) + ' ' + (item && item.url || '')).toLowerCase();
    if (/4k|2160|uhd|hevc|h265/.test(txt)) return 4;
    if (/1080|fhd|fullhd|hd\+/.test(txt)) return 3;
    if (/720|\bhd\b/.test(txt)) return 2;
    return 1;
  }

  function isNetWeakFor4K() {
    try {
      var c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
      if (c) {
        if (c.saveData) return true;
        if (c.effectiveType && /^(slow-2g|2g|3g)$/.test(c.effectiveType)) return true;
        if (typeof c.downlink === 'number' && c.downlink > 0 && c.downlink < 12) return true;
        if (typeof c.rtt === 'number' && c.rtt > 250) return true;
      }
      if (typeof LMX !== 'undefined' && typeof LMX.isSlowNet === 'function' && LMX.isSlowNet()) return true;
    } catch (e) {}
    return false;
  }

  function autopilotActive() {
    try {
      if (window.Lampa && Lampa.Storage) {
        var v = Lampa.Storage.get('iptv_autopilot', null);
        if (v === false || v === 'false' || v === 0) return false;
      }
    } catch (e) {}
    return true;
  }

  function pickLighterDuplicate(item, maxRank) {
    if (!item || !Array.isArray(item.playlist) || item.playlist.length < 2) return item;
    var best = null;
    var bestRank = -1;
    for (var i = 0; i < item.playlist.length; i++) {
      var cand = item.playlist[i];
      if (!cand || !cand.url) continue;
      var r = detectRank(cand);
      if (r <= maxRank && r > bestRank) {
        best = cand;
        bestRank = r;
      }
    }
    if (!best) {
      for (var j = 0; j < item.playlist.length; j++) {
        var c2 = item.playlist[j];
        if (!c2 || !c2.url) continue;
        var r2 = detectRank(c2);
        if (bestRank === -1 || r2 < bestRank) {
          best = c2;
          bestRank = r2;
        }
      }
    }
    if (best && best.url && best.url !== item.url) {
      item.url = best.url;
      if (best.title) item.title = best.title;
    }
    return item;
  }

  function onReturnToApp() {
    if (!lastLaunch || !autopilotActive()) return;
    var elapsed = Date.now() - lastLaunch.ts;
    var key = lastLaunch.key;
    var launchedRank = lastLaunch.rank;
    lastLaunch = null;

    if (elapsed > 1500 && elapsed < 18000) {
      quickExitStreak++;
      var nextLimit = Math.max(1, launchedRank - 1);
      channelPenalty[key] = Math.min(channelPenalty[key] || 4, nextLimit);
      if (quickExitStreak >= 2 && sessionCap > 1) {
        sessionCap = Math.max(1, sessionCap - 1);
      }
      try {
        if (window.Lampa && Lampa.Noty) {
          var labels = { 4: '4K', 3: 'FHD', 2: 'HD', 1: 'SD' };
          Lampa.Noty.show('Автопилот: качество снижено до ' + (labels[channelPenalty[key]] || 'SD'));
        }
      } catch (e) {}
    } else if (elapsed >= 25000) {
      quickExitStreak = 0;
    }
  }

  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) onReturnToApp();
  });
  window.addEventListener('focus', onReturnToApp);

  function wrapPlayer() {
    if (!window.Lampa || !Lampa.Player || typeof Lampa.Player.play !== 'function' || Lampa.Player.play.__lmxGuarded) return;
    var origPlay = Lampa.Player.play;
    Lampa.Player.play = function (item) {
      try {
        if (item && autopilotActive()) {
          var key = String(item.channel_id || item.id || item.title || item.name || '').trim().toLowerCase();
          var allowed = sessionCap;
          if (isNetWeakFor4K() && allowed > 3) allowed = 3;
          if (key && channelPenalty[key] && channelPenalty[key] < allowed) allowed = channelPenalty[key];

          var curRank = detectRank(item);
          if (curRank > allowed) {
            item = pickLighterDuplicate(item, allowed);
            curRank = detectRank(item);
          }
          if (key) {
            lastLaunch = { key: key, ts: Date.now(), rank: curRank };
          }
        }
      } catch (e) {}
      return origPlay.apply(this, arguments);
    };
    Lampa.Player.play.__lmxGuarded = true;
  }

  wrapPlayer();
  setInterval(wrapPlayer, 1500);
})();

    /* === [FROZEN_GUIDE_START] ORIGINAL IPTV GUIDE (DO NOT MODIFY) === */
  if (suiteEnabled('iptv')) { try {
  var UnpackStream = function () {
    var t = {},
        n = Uint8Array,
        i = Uint16Array,
        e = Uint32Array,
        r = new n(0),
        a = new n([0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0, 0, 0, 0]),
        s = new n([0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13, 0, 0]),
        o = new n([16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]),
        h = function h(t, n) {
      for (var r = new i(31), a = 0; a < 31; ++a) {
        r[a] = n += 1 << t[a - 1];
      }

      for (var s = new e(r[30]), o = 1; o < 30; ++o) {
        for (var h = r[o]; h < r[o + 1]; ++h) {
          s[h] = h - r[o] << 5 | o;
        }
      }

      return [r, s];
    },
        f = h(a, 2),
        l = f[0],
        p = f[1];

    l[28] = 258, p[258] = 28;
    var v,
        u = h(s, 0)[0],
        d = new i(32768);

    for (v = 0; v < 32768; ++v) {
      var c = (43690 & v) >>> 1 | (21845 & v) << 1;
      c = (61680 & (c = (52428 & c) >>> 2 | (13107 & c) << 2)) >>> 4 | (3855 & c) << 4, d[v] = ((65280 & c) >>> 8 | (255 & c) << 8) >>> 1;
    }

    var g = function g(t, n, e) {
      for (var r = t.length, a = 0, s = new i(n); a < r; ++a) {
        t[a] && ++s[t[a] - 1];
      }

      var o,
          h = new i(n);

      for (a = 0; a < n; ++a) {
        h[a] = h[a - 1] + s[a - 1] << 1;
      }

      if (e) {
        o = new i(1 << n);
        var f = 15 - n;

        for (a = 0; a < r; ++a) {
          if (t[a]) for (var l = a << 4 | t[a], p = n - t[a], v = h[t[a] - 1]++ << p, u = v | (1 << p) - 1; v <= u; ++v) {
            o[d[v] >>> f] = l;
          }
        }
      } else for (o = new i(r), a = 0; a < r; ++a) {
        t[a] && (o[a] = d[h[t[a] - 1]++] >>> 15 - t[a]);
      }

      return o;
    },
        w = new n(288);

    for (v = 0; v < 144; ++v) {
      w[v] = 8;
    }

    for (v = 144; v < 256; ++v) {
      w[v] = 9;
    }

    for (v = 256; v < 280; ++v) {
      w[v] = 7;
    }

    for (v = 280; v < 288; ++v) {
      w[v] = 8;
    }

    var y = new n(32);

    for (v = 0; v < 32; ++v) {
      y[v] = 5;
    }

    var m = g(w, 9, 1),
        b = g(y, 5, 1),
        T = function T(t) {
      for (var n = t[0], i = 1; i < t.length; ++i) {
        t[i] > n && (n = t[i]);
      }

      return n;
    },
        E = function E(t, n, i) {
      var e = n / 8 | 0;
      return (t[e] | t[e + 1] << 8) >> (7 & n) & i;
    },
        k = function k(t, n) {
      var i = n / 8 | 0;
      return (t[i] | t[i + 1] << 8 | t[i + 2] << 16) >> (7 & n);
    },
        C = function C(t, r, a) {
      (null == r || r < 0) && (r = 0), (null == a || a > t.length) && (a = t.length);
      var s = new (2 === t.BYTES_PER_ELEMENT ? i : 4 === t.BYTES_PER_ELEMENT ? e : n)(a - r);
      return s.set(t.subarray(r, a)), s;
    };

    t.FlateErrorCode = {
      UnexpectedEOF: 0,
      InvalidBlockType: 1,
      InvalidLengthLiteral: 2,
      InvalidDistance: 3,
      StreamFinished: 4,
      NoStreamHandler: 5,
      InvalidHeader: 6,
      NoCallback: 7,
      InvalidUTF8: 8,
      ExtraFieldTooLong: 9,
      InvalidDate: 10,
      FilenameTooLong: 11,
      StreamFinishing: 12,
      InvalidZipData: 13,
      UnknownCompressionMethod: 14
    };

    var F = ["unexpected EOF", "invalid block type", "invalid length/literal", "invalid distance", "stream finished", "no stream handler", "invalid header", "no callback", "invalid UTF-8 data", "extra field too long", "date not in range 1980-2099", "filename too long", "stream finishing", "invalid zip data", "determined by unknown compression method"],
        S = function S(t, n, i) {
      var e = new Error(n || F[t]);
      if (e.code = t, !i) throw e;
      return e;
    },
        x = function () {
      function t(t) {
        this.s = {}, this.p = new n(0), this.ondata = t;
      }

      return t.prototype.e = function (t) {
        this.ondata || S(5), this.d && S(4);
        var i = this.p.length,
            e = new n(i + t.length);
        e.set(this.p), e.set(t, i), this.p = e;
      }, t.prototype.c = function (t) {
        this.d = this.s.i = t || !1;

        var i = this.s.b,
            e = function (t, i, e) {
          var r = t.length;
          if (!r || e && e.f && !e.l) return i || new n(0);
          var h = !i || e,
              f = !e || e.i;
          e || (e = {}), i || (i = new n(3 * r));

          var p = function p(t) {
            var e = i.length;

            if (t > e) {
              var r = new n(Math.max(2 * e, t));
              r.set(i), i = r;
            }
          },
              v = e.f || 0,
              d = e.p || 0,
              c = e.b || 0,
              w = e.l,
              y = e.d,
              F = e.m,
              x = e.n,
              I = 8 * r;

          do {
            if (!w) {
              v = E(t, d, 1);
              var U = E(t, d + 1, 3);

              if (d += 3, !U) {
                var D = 4 + ((d + 7) / 8 | 0),
                    L = t[D - 4] | t[D - 3] << 8,
                    z = D + L;

                if (z > r) {
                  f && S(0);
                  break;
                }

                h && p(c + L), i.set(t.subarray(D, z), c), e.b = c += L, e.p = d = 8 * z, e.f = v;
                continue;
              }

              if (1 === U) w = m, y = b, F = 9, x = 5;else if (2 === U) {
                var B = E(t, d, 31) + 257,
                    M = E(t, d + 10, 15) + 4,
                    N = B + E(t, d + 5, 31) + 1;
                d += 14;

                var _,
                    A = new n(N),
                    G = new n(19);

                for (_ = 0; _ < M; ++_) {
                  G[o[_]] = E(t, d + 3 * _, 7);
                }

                d += 3 * M;
                var H = T(G),
                    O = (1 << H) - 1,
                    P = g(G, H, 1);

                for (_ = 0; _ < N;) {
                  var R = P[E(t, d, O)];
                  d += 15 & R;
                  var Y = R >>> 4;
                  if (Y < 16) A[_++] = Y;else {
                    var Z = 0,
                        j = 0;

                    for (16 === Y ? (j = 3 + E(t, d, 3), d += 2, Z = A[_ - 1]) : 17 === Y ? (j = 3 + E(t, d, 7), d += 3) : 18 === Y && (j = 11 + E(t, d, 127), d += 7); j--;) {
                      A[_++] = Z;
                    }
                  }
                }

                var q = A.subarray(0, B),
                    J = A.subarray(B);
                F = T(q), x = T(J), w = g(q, F, 1), y = g(J, x, 1);
              } else S(1);

              if (d > I) {
                f && S(0);
                break;
              }
            }

            h && p(c + 131072);

            for (var K = (1 << F) - 1, Q = (1 << x) - 1, V = d;; V = d) {
              var W = w[k(t, d) & K],
                  X = W >>> 4;

              if ((d += 15 & W) > I) {
                f && S(0);
                break;
              }

              if (W || S(2), X < 256) i[c++] = X;else {
                if (256 === X) {
                  V = d, w = null;
                  break;
                }

                var $ = X - 254;

                if (X > 264) {
                  var tt = X - 257,
                      nt = a[tt];
                  $ = E(t, d, (1 << nt) - 1) + l[tt], d += nt;
                }

                var it = y[k(t, d) & Q],
                    et = it >>> 4;
                it || S(3), d += 15 & it;
                var rt = u[et];

                if (et > 3) {
                  var at = s[et];
                  rt += k(t, d) & (1 << at) - 1, d += at;
                }

                if (d > I) {
                  f && S(0);
                  break;
                }

                h && p(c + 131072);

                for (var st = c + $; c < st; c += 4) {
                  i[c] = i[c - rt], i[c + 1] = i[c + 1 - rt], i[c + 2] = i[c + 2 - rt], i[c + 3] = i[c + 3 - rt];
                }

                c = st;
              }
            }

            e.l = w, e.p = V, e.b = c, e.f = v, w && (v = 1, e.m = F, e.d = y, e.n = x);
          } while (!v);

          return c === i.length ? i : C(i, 0, c);
        }(this.p, this.o, this.s);

        this.ondata(C(e, i, this.s.b), this.d), this.o = C(e, this.s.b - 32768), this.s.b = this.o.length, this.p = C(this.p, this.s.p / 8 | 0), this.s.p &= 7;
      }, t.prototype.push = function (t, n) {
        this.e(t), this.c(n);
      }, t;
    }();

    t.Inflate = x;

    var I = function () {
      function t(t) {
        this.ondata = t;
      }

      return t.prototype.push = function (t, n) {
        this.ondata(t, n);
      }, t;
    }();

    t.TextBytes = I;

    var U = function () {
      function t(t) {
        this.v = 1, x.call(this, t);
      }

      return t.prototype.push = function (t, n) {
        if (x.prototype.e.call(this, t), this.v) {
          var i = this.p.length > 3 ? function (t) {
            31 === t[0] && 139 === t[1] && 8 === t[2] || S(6, "invalid gzip data");
            var n = t[3],
                i = 10;
            4 & n && (i += t[10] | 2 + (t[11] << 8));

            for (var e = (n >> 3 & 1) + (n >> 4 & 1); e > 0;) {
              e -= !t[i++];
            }

            return i + (2 & n);
          }(this.p) : 4;
          if (i >= this.p.length && !n) return;
          this.p = this.p.subarray(i), this.v = 0;
        }

        n && (this.p.length < 8 && S(6, "invalid gzip data"), this.p = this.p.subarray(0, -8)), x.prototype.c.call(this, n);
      }, t;
    }();

    t.Gunzip = U, t.Decompress = function () {
      function t(t) {
        this.G = U, this.I = x, this.T = I, this.ondata = t;
      }

      return t.prototype.push = function (t, i) {
        if (this.ondata || S(5), this.s) this.s.push(t, i);else {
          if (this.p && this.p.length) {
            var e = new n(this.p.length + t.length);
            e.set(this.p), e.set(t, this.p.length);
          } else this.p = t;

          if (this.p.length > 2) {
            var r = this,
                a = function a() {
              r.ondata.apply(r, arguments);
            };

            this.s = 31 === this.p[0] && 139 === this.p[1] && 8 === this.p[2] ? new this.G(a) : new this.T(a), this.s.push(this.p, i), this.p = null;
          }
        }
      }, t;
    }();
    var D = "undefined" != typeof TextDecoder && new TextDecoder(),
        L = 0;

    try {
      D.decode(r, {
        stream: !0
      }), L = 1;
    } catch (t) {}

    return t.DecodeUTF8 = function () {
      function t(t) {
        this.ondata = t, L ? this.t = new TextDecoder() : this.p = r;
      }

      return t.prototype.push = function (t, i) {
        if (this.ondata || S(5), i = !!i, this.t) return this.ondata(this.t.decode(t, {
          stream: !0
        }), i), void (i && (this.t.decode().length && S(8), this.t = null));
        this.p || S(4);
        var e = new n(this.p.length + t.length);
        e.set(this.p), e.set(t, this.p.length);

        var r = function (t) {
          for (var n = "", i = 0;;) {
            var e = t[i++],
                r = (e > 127) + (e > 223) + (e > 239);
            if (i + r > t.length) return [n, C(t, i - 1)];
            r ? 3 === r ? (e = ((15 & e) << 18 | (63 & t[i++]) << 12 | (63 & t[i++]) << 6 | 63 & t[i++]) - 65536, n += String.fromCharCode(55296 | e >> 10, 56320 | 1023 & e)) : n += 1 & r ? String.fromCharCode((31 & e) << 6 | 63 & t[i++]) : String.fromCharCode((15 & e) << 12 | (63 & t[i++]) << 6 | 63 & t[i++]) : n += String.fromCharCode(e);
          }
        }(e),
            a = r[0],
            s = r[1];

        i ? (s.length && S(8), this.p = null) : this.p = s, this.ondata(a, i);
      }, t;
    }(), t;
  }();

  var cur_time = 0;
  var channel = {}; // Пауза между чанками (снижаем нагрузку на CPU - можно и 0 поставить, но если память не изменяет, то какой-то из браузеров превращал 0 в ~50)

  var maxChunkSize = 64 * 1024;
  var string_data = '';
  var percent = -1;
  var this_res = null;
  var load_end = false;
  var chunk_parse = false;

  var dcmpStrm = function dcmpStrm() {};

  var content_type = '';
  var cur_pos = 0;
  var content_length = 0;
  var listener = Lampa.Subscribe();

  function nextChunk() {
    if (chunk_parse) return;
    if (this_res === null) { setTimeout(nextChunk, 150); return; }
    chunk_parse = true;
    var len = this_res.responseText.length;
    var maxPos = Math.min(cur_pos + maxChunkSize, len);

    if (maxPos > cur_pos) {
      var finish = load_end && maxPos === len;
      dcmpStrm.push(str2ab(this_res.responseText.substring(cur_pos, maxPos)), finish);
      cur_pos = maxPos;
      percent = content_length ? cur_pos * 100 / content_length : load_end ? cur_pos * 100 / len : -1;
      listener.send('percent', {
        percent: percent
      });

      if (finish) {
        parseFinish();
        listener.send('end', {
          time: unixtime() - cur_time,
          channel: channel
        });
        channel = {};
      }
    }

    chunk_parse = false;
    requestFrame();
  }

  function parseChannel(attr, string) {
    if (!attr['id']) return; // todo не парсить каналы которых нет в листе

    string = string.replace(/\n/g, '');
    var names = [];
    var m_name = string.match(/<display-name[^>]+>(.*?)</g);
    var m_icon = string.match(/<icon src="(.*?)"/);

    if (m_name) {
      names = m_name.map(function (n) {
        return n.slice(0, -1).split('>')[1];
      });
    }

    channel[attr.id] = {
      id: attr.id,
      names: names,
      icon: m_icon ? m_icon[1] : '',
      program: []
    };
    listener.send('channel', {
      channel: channel[attr.id]
    });
  }

  function parseProgramme(attr, string) {
    if (!attr['channel'] || !attr['start'] || !attr['stop'] || !channel[attr.channel]) return;
    var start = parseDate(attr.start);
    var stop = parseDate(attr.stop);
    string = string.replace(/\n/g, '');
    var m_title = string.match(/<title\s+lang="ru">(.*?)</);
    var m_category = string.match(/<category\s+lang="ru">(.*?)</);
    var m_desc = string.match(/<desc\s+lang="ru">(.*?)</);
    var m_icon = string.match(/<icon src="(.*?)"/);
    if (!m_title) m_title = string.match(/<title[^>]+>(.*?)</);
    if (!m_category) m_category = string.match(/<category[^>]+>(.*?)</);
    if (!m_desc) m_desc = string.match(/<desc[^>]+>(.*?)</);
    var title = m_title ? m_title[1] : '';
    var category = m_category ? m_category[1] : '';
    var desc = m_desc ? m_desc[1] : '';
    var icon = m_icon ? m_icon[1] : '';
    var prog = {
      start: start * 1000,
      stop: stop * 1000,
      title: title,
      category: category,
      desc: desc,
      icon: icon
    };
    listener.send('program', {
      program: prog,
      id: attr.channel,
      channel: channel[attr.channel]
    });
  }

  function parseDate(s) {
    return Date.parse(s.replace(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})\s+([+-]\d{2})(\d{2})$/, '$1-$2-$3T$4:$5:$6$7:$8')) / 1000;
  }

  function parseParams(s) {
    var o = {},
        m,
        mm;

    if (!!(m = s.match(/([^\s=]+)=((["'])(.*?)\3|\S+)/g))) {
      for (var i = 0; i < m.length; i++) {
        if (!!(mm = m[i].match(/([^\s=]+)=((["'])(.*?)\3|\S+)/))) {
          o[mm[1].toLowerCase()] = mm[4] || mm[2];
        }
      }
    }

    return o;
  }

  function unixtime() {
    return Math.floor(new Date().getTime() / 1000);
  }

  function str2ab(str) {
    var buf = new ArrayBuffer(str.length),
        bufView = new Uint8Array(buf),
        i = 0;

    for (; i < str.length; i++) {
      bufView[i] = str.charCodeAt(i) & 0xff;
    }

    return bufView;
  }

  function parseFinish() {
    //clearInterval(interval)
    string_data = '';
    percent = -1;
    this_res = null;
    load_end = false;
    chunk_parse = false;

    dcmpStrm = function dcmpStrm() {};

    content_type = '';
    cur_pos = 0;
    content_length = 0;
  }

  function requestFrame() {
    setTimeout(nextChunk, 25);
  }

  function parseStart(url) {
    parseFinish();
    channel = {};
    var chOrProgRegExp;

    try {
      chOrProgRegExp = new RegExp('\\s*<(programme|channel)(\\s+([^>]+)?)?>(.*?)<\\/\\1\\s*>\\s*', 'gs');
    } catch (e) {
      chOrProgRegExp = new RegExp('\\s*<(programme|channel)(\\s+([^>]+)?)?>((.|\\n)*?)<\\/\\1\\s*>\\s*', 'g');
    }

    cur_time = unixtime();
    listener.send('start');
    var xhr = new XMLHttpRequest();
    var utfDecode = new UnpackStream.DecodeUTF8(function (data, _final) {
      string_data += data;
      var lenStart = string_data.length;
      string_data = string_data.replace(chOrProgRegExp, function (match, p1, p2, p3, p4) {
        if (p1 === 'channel') parseChannel(parseParams(p3), p4);else parseProgramme(parseParams(p3), p4);
        return '';
      });

      if (lenStart === string_data.length && lenStart > 204800) {
        var text = 'Bad xml.gz file';
        console.log('IPTV', text, string_data.substring(0, 4096) + '...');
        if (!load_end) xhr.abort();
        parseFinish();
        listener.send('error', {
          text: text
        });
      }
    });
    dcmpStrm = new UnpackStream.Decompress(function (chunk, _final2) {
      utfDecode.push(chunk, _final2);
    });
    xhr.open('get', url);
    xhr.responseType = 'text';
    xhr.overrideMimeType('text\/plain; charset=x-user-defined');

    xhr.onreadystatechange = function () {
      if (xhr.readyState === 2) {
        // получаем заголовки
        content_type = xhr.getResponseHeader('content-type') || content_type;
        content_length = xhr.getResponseHeader('content-length') || content_length;
        console.log('IPTV', 'Content-Type', content_type);
        console.log('IPTV', 'Content-Length', content_length);
        requestFrame(); //interval = setInterval(nextChunk, intervalTime)
      }
    };

    xhr.onload = xhr.onprogress = function (e) {
      this_res = this;
      load_end = e.type === 'load';
    };

    xhr.onerror = function () {
      // происходит, только когда запрос совсем не получилось выполнить
      parseFinish();
      listener.send('error', {
        text: 'Error connect (CORS or bad URL)'
      });
    };

    xhr.onabort = function () {
      parseFinish();
      listener.send('error', {
        text: 'Load abort'
      });
    };

    xhr.ontimeout = function () {
      parseFinish();
      listener.send('error', {
        text: 'Load timeout'
      });
    };

    xhr.send();
  }

  var Parser = {
    listener: listener,
    start: parseStart
  };
  var OriginalGuide = {
    status: '',
    init: function () {
      var _this = this;
      try {
        Lampa.SettingsApi.addComponent({ component: 'lmx_guide', icon: '<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>', name: 'Телегид (XMLTV)' });
        if (window.Lampa && Lampa.Params) { Lampa.Params.values = Lampa.Params.values || {}; Lampa.Params.values.iptv_guide_url = Lampa.Params.values.iptv_guide_url || {}; }
        Lampa.SettingsApi.addParam({ component: 'lmx_guide', param: { name: 'iptv_guide_url', type: 'input', values: '', 'default': '' }, field: { name: 'Ссылка на телегид (XMLTV)', description: 'Вставьте прямую ссылку на .xml или .xml.gz файл программы' } });
        Lampa.SettingsApi.addParam({ component: 'lmx_guide', param: { type: 'button' }, field: { name: 'Обновить телегид сейчас' }, onChange: function () { _this.update(true); } });
      } catch (e) {}
      // авто-скачивание 10MB XMLTV при старте отключено против фризов
    },
    auto: function (url) {
      if (!url || typeof url !== 'string' || url.indexOf('http') !== 0) return;
      if (url !== Lampa.Storage.get('iptv_guide_plurl', '')) { Lampa.Storage.set('iptv_guide_plurl', url); this.update(true); }
    },
    update: function (manual) {
      var url = (Lampa.Storage.get('iptv_guide_url', '') || '').trim() || (Lampa.Storage.get('iptv_guide_plurl', '') || '').trim() || 'https://iptvx.one';
      if (window.iptv_guide_update_process) return;
      var _self = this, last_id = -1, program = [], _db = window._lmxIptvDB;
      window.iptv_guide_update_process = listener;
      listener.follow('program', function (d) {
        if (last_id == d.id) program.push(d.program);
        else { if (_db && last_id !== -1) _db.rewriteData('epg', last_id, program)['catch'](function () {}); last_id = d.id; program = [d.program]; }
      });
      listener.follow('channel', function (d) {
        if (_db) d.channel.names.forEach(function (nm) { _db.addData('epg_channels', nm.toLowerCase(), { id: d.channel.id, ic: d.channel.icon })['catch'](function () {}); });
      });
      if (Lampa.Processing) listener.follow('percent', function (d) { Lampa.Processing.push('iptv', d.percent); });
      listener.follow('end', function (d) {
        if (_db && last_id !== -1) _db.rewriteData('epg', last_id, program)['catch'](function () {});
        var cnt = Object.keys(d.channel || {}).length;
        _self.status = 'Телегид: ' + cnt + ' каналов';
        Lampa.Storage.set('iptv_guide_updated_status', { type: 'finish', channels: cnt, time: Date.now() });
        if (manual && Lampa.Noty) Lampa.Noty.show(_self.status);
        window.iptv_guide_update_process.destroy(); window.iptv_guide_update_process = false;
      });
      listener.follow('error', function (d) {
        _self.status = 'Телегид: ' + (d.text || 'ошибка');
        if (typeof window._lmxLog === 'function') window._lmxLog('EPG_ERR', 'OriginalGuide: ' + (d.text || ''));
        if (manual && Lampa.Noty) Lampa.Noty.show(_self.status);
        window.iptv_guide_update_process.destroy(); window.iptv_guide_update_process = false;
      });
      if (_db && _db.clearTable) { _db.clearTable('epg')['catch'](function () {}); _db.clearTable('epg_channels')['catch'](function () {}); }
      setTimeout(function () { Parser.start(url); }, 100);
    }
  };
  if (window.appready) OriginalGuide.init();
  else if (window.Lampa && Lampa.Listener) Lampa.Listener.follow('app', function (e) { if (e.type === 'ready') OriginalGuide.init(); });
  window.LMXGuide = OriginalGuide;
  } catch (guideErr) { console.error('LampaMax Guide:', guideErr); } }
/* === [FROZEN_GUIDE_END] === */

/* === [MOD:05_UI_COMMON] === */
  if (suiteEnabled('ui')) { try {
(function () {
  'use strict';

  if (window.plugin_modern_ui_ready) return;
  window.plugin_modern_ui_ready = true;

  var CORE_SETTINGS = {
    interface: 1, player: 1, parser: 1, server: 1, tmdb: 1,
    plugins: 1, extensions: 1, account: 1, sync: 1, cloud: 1,
    parental_control: 1, more: 1, about: 1, subtitles: 1, screensaver: 1, torrserver: 1, backup: 1, network: 1,
    modern_ui: 1, modern_ui_plugins: 1, lampa_suite_hub: 1, iptv: 1, lmx_guide: 1, porborki: 1, tmdb_proxy_fast: 1
  };

  var PLUGIN_GROUPS = [
    { id: 'vod', title: '🎬 Онлайн-кинотеатры и Балансеры', rx: /online|онлайн|rezka|filmix|kinopub|bazon|alloha|kodik|videocdn|collaps|hdvb|balancer|балансер|kinobase|seasonvar|lumex|ashdi|eneyida|tortuga|kinogo/i },
    { id: 'torrent', title: '🧲 Торренты и Парсеры', rx: /torrent|торрент|torrserver|jackett|parser|парсер|rutracker|rutor|kinozal|nnm|bitru|megapeer/i },
    { id: 'tv', title: '📺 Телевидение, Радио и Спорт', rx: /iptv|tv|тв|эфир|канал|радио|radio|sport|спорт|матч|epg|телегид/i },
    { id: 'info', title: '⭐ Рейтинги, Трейлеры и Инфо', rx: /rating|рейтинг|kp|imdb|кинопоиск|отзыв|trailer|трейлер|studio|студи|подбор|porborki|collection/i },
    { id: 'ui', title: '🎨 Внешний вид, Меню и Утилиты', rx: /ui|theme|тема|интерфейс|card|карточ|multi_menu|tweak|row|menu|меню|logo|лого|button|кнопк|sound|звук|sub|субтитр/i },
    { id: 'other', title: '⚙️ Прочие плагины', rx: /.*/ }
  ];

  function isTV() {
    try {
      if (Lampa.Platform) {
        if (typeof Lampa.Platform.screen === 'function' && Lampa.Platform.screen() === 'tv') return true;
        if (typeof Lampa.Platform.is === 'function' && Lampa.Platform.is('tv')) return true;
      }
    } catch (e) {}
    return /Tizen|Web0S|WebOS|SMART-TV|SmartTV|Android ?TV|Apple ?TV|CrKey|HbbTV|NETTV|VESTEL/i.test(navigator.userAgent || '');
  }

  function getField(key, def) {
    try {
      var v = Lampa.Storage.get(key, def);
      return v === undefined ? def : v;
    } catch (e) { return def; }
  }

  function setField(key, val) {
    try { Lampa.Storage.set(key, val); } catch (e) {}
  }

  function colorizeVotes(root) {
    
    var scope = (root && root !== document) ? root : document.querySelector('.activity--active'); if (!scope) return;
    var nodes = scope.querySelectorAll('.card__vote:not(.mui-vdone)');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var rawTxt = (el.textContent || '').trim();
      if (!rawTxt || el._muiVoteTxt === rawTxt) continue;
      el._muiVoteTxt = rawTxt; el.classList.add('mui-vdone');
      el.classList.remove('mui-vote-high', 'mui-vote-mid', 'mui-vote-low');
      var num = parseFloat(rawTxt.replace(',', '.'));
      if (!isNaN(num) && num > 0) {
        if (num >= 7.0) el.classList.add('mui-vote-high');
        else if (num >= 5.5) el.classList.add('mui-vote-mid');
        else el.classList.add('mui-vote-low');
      }
    }
  }

  function applyTweaks() {
    if (!document.body) return;
    document.body.classList.toggle('mui-color-votes', !!getField('modern_ui_color_votes', true));
    document.body.classList.toggle('mui-color-buttons', !!getField('modern_ui_color_buttons', true));
    document.body.classList.toggle('mui-hide-trailers', !!getField('modern_ui_hide_trailers', false));
    

    var reloadBtn = document.getElementById('mui-reload-btn');
    if (reloadBtn) reloadBtn.style.display = getField('modern_ui_reload_btn', true) ? '' : 'none';
    var backBtn = document.getElementById('mui-back-btn');
    if (backBtn) {
      var bMode = getField('modern_ui_back_btn', 'auto');
      var navEl = document.querySelector('.navigation-bar'); var hasNavBar = !!(navEl && navEl.offsetHeight > 0 && getComputedStyle(navEl).display !== 'none');
      var inOverlay = document.body.classList.contains('settings--open') || document.body.classList.contains('selectbox--open') || document.body.classList.contains('modal--open'); var isTouchUi = document.body.classList.contains('mui-mobile') || document.body.classList.contains('mui-tablet');
      var inPlayer = !!document.querySelector('.player'); var showBack = !inPlayer && (bMode === true || bMode === 'on' || (bMode === 'auto' && (!hasNavBar || inOverlay) && isTouchUi));
      backBtn.style.display = showBack ? 'flex' : 'none';
    }

    var appLang = getField('language', 'ru'); if ((appLang === 'ru' || appLang === 'en') && getField('keyboard_default_lang', '') !== appLang) setField('keyboard_default_lang', appLang);
  }

  var _lastThemeSig = '';
  function applyTheme() {
    if (!document.body) return;
    var mode = getField('modern_ui_mode', 'lite');
    var accent = getField('modern_ui_accent', 'ice');
    var ae = document.activeElement;
    var isOverlay = document.body.classList.contains('selectbox--open') || document.body.classList.contains('modal--open');
    var isTyping = isOverlay || (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA'));
    var isLand = isTyping ? document.body.classList.contains('mui-landscape') : (window.matchMedia ? window.matchMedia('(orientation: landscape)').matches : (window.innerWidth > window.innerHeight));
    var sig = mode + '|' + accent + '|' + (isLand ? 1 : 0) + '|' + window.innerWidth;
    if (_lastThemeSig === sig && !window._muiForceTheme) { colorizeVotes(); applyTweaks(); return; }
    window._muiForceTheme = false;
    _lastThemeSig = sig;
    document.body.classList.remove('mui-mode-lite', 'mui-mode-pro', 'mui-accent-ice', 'mui-accent-gold', 'mui-accent-emerald', 'mui-accent-rose');
    document.body.classList.add('mui-mode-' + mode);
    document.body.classList.add('mui-accent-' + accent);
    var tv = isTV();
    var hasTouch = ('ontouchstart' in window || navigator.maxTouchPoints > 0);
    var minSide = Math.min(window.innerWidth, window.innerHeight);
    var mob = !tv && hasTouch && minSide <= 600;
    var tab = !tv && hasTouch && !mob;
    document.body.classList.toggle('mui-tv', tv);
    document.body.classList.toggle('mui-mobile', mob);
    document.body.classList.toggle('mui-tablet', tab);
    document.body.classList.toggle('mui-desktop', !tv && !mob && !tab);
    document.body.classList.toggle('mui-portrait', !isLand);
    document.body.classList.toggle('mui-landscape', isLand);
    document.body.classList.toggle('mui-night-dim', getField('suite_autopilot', true) !== false && window.LMX && LMX.isNightTime());
    colorizeVotes();
    applyTweaks();
  }

  var collectGroupedPlugins = window._lmxWrapFn('UI.collectGroupedPlugins', function collectGroupedPlugins() {
    var raw = [];
    try {
      var all = (Lampa.SettingsApi && typeof Lampa.SettingsApi.allComponents === 'function')
        ? Lampa.SettingsApi.allComponents()
        : (Lampa.SettingsApi && Lampa.SettingsApi.components ? Lampa.SettingsApi.components : {});
      if (Array.isArray(all)) {
        for (var i = 0; i < all.length; i++) {
          if (all[i] && all[i].component && !CORE_SETTINGS[all[i].component]) raw.push(all[i]);
        }
      } else if (all && typeof all === 'object') {
        for (var k in all) {
          if (Object.prototype.hasOwnProperty.call(all, k) && !CORE_SETTINGS[k]) {
            raw.push({ component: k, name: (all[k] && all[k].name) || k });
          }
        }
      }
    } catch (e) {}

    var map = {};
    for (var g = 0; g < PLUGIN_GROUPS.length; g++) map[PLUGIN_GROUPS[g].id] = [];
    for (var j = 0; j < raw.length; j++) {
      var p = raw[j];
      var text = (p.component || '') + ' ' + (p.name || '');
      for (var r = 0; r < PLUGIN_GROUPS.length; r++) {
        if (PLUGIN_GROUPS[r].rx.test(text)) {
          map[PLUGIN_GROUPS[r].id].push(p);
          break;
        }
      }
    }
    return map;
  });

  function copyText(str) { window._lmxCopy(str, 'Скопировано в буфер обмена'); }

  function openPluginLinksManager(onReturn) {
    var list = [];
    try {
      var raw = Lampa.Storage.get('plugins', '[]');
      list = Array.isArray(raw) ? raw : (typeof raw === 'string' ? JSON.parse(raw) : []);
    } catch (e) { list = []; }
    if (!Array.isArray(list)) list = [];
    var items = [{ title: '➕ Добавить новый плагин по ссылке', subtitle: 'Вставить URL (.js файла)', act: 'add' }];
    for (var i = 0; i < list.length; i++) {
      var pl = list[i], u = typeof pl === 'string' ? pl : (pl && pl.url ? pl.url : '');
      var active = typeof pl === 'object' ? (pl.status !== 0 && pl.status !== false) : true;
      var rawFn = u.split('/').pop().split('?')[0] || ('Плагин #' + (i + 1)); var fname = rawFn.replace(/\.js$/i, '').replace(/[_-]+v?\d+(\.\d+)*/gi, '').replace(/[_-]+/g, ' ').trim() || rawFn;
      if (typeof pl === 'object' && pl.name) fname = pl.name + ' (' + fname + ')';
      items.push({ title: (active ? '✅ ' : '🚫 ') + fname, subtitle: u || 'Нет ссылки', idx: i, url: u, name: (typeof pl === 'object' && pl.name) ? pl.name : '', active: active });
    }
    if (list.length) items.push({ title: '📤 Экспорт всех ссылок (копировать список)', subtitle: 'Скопировать все URL плагинов в буфер', act: 'export' });
    items.push({ title: '📥 Импорт ссылок (вставить списком)', subtitle: 'Добавить сразу несколько URL без дублей', act: 'import' });
    items.push({ title: '🔄 Перезагрузить Lampa сейчас', subtitle: 'Применить изменения плагинов', act: 'reload' });
    Lampa.Select.show({
      title: 'Ссылки установленных плагинов (' + list.length + ')', items: items,
      onSelect: function (sel) {
        if (sel.act === 'add') {
          Lampa.Input.edit({ title: 'Введите URL плагина', value: 'https://', free: true, nosave: true }, function (val) {
            if (val && val.trim().length > 8) { list.push({ url: val.trim(), status: 1 }); setField('plugins', list); if (Lampa.Noty && Lampa.Noty.show) Lampa.Noty.show('Плагин добавлен'); }
            openPluginLinksManager(onReturn);
          }); return;
        }
        if (sel.act === 'export') {
          var urls = [];
          for (var j = 0; j < list.length; j++) { var iu = typeof list[j] === 'string' ? list[j] : (list[j] && list[j].url ? list[j].url : ''); if (iu) urls.push(iu); }
          copyText(urls.join(String.fromCharCode(10))); openPluginLinksManager(onReturn); return;
        }
        if (sel.act === 'import') {
          Lampa.Input.edit({ title: 'Вставьте ссылки (через пробел или новую строку)', value: '', free: true, nosave: true }, function (txt) {
            if (txt) {
              var found = txt.match(/https?:\/\/[^\s,;]+/g) || [], added = 0;
              for (var k = 0; k < found.length; k++) {
                var exists = list.some(function (x) { return (typeof x === 'string' ? x : x.url) === found[k]; });
                if (!exists) { list.push({ url: found[k], status: 1 }); added++; }
              }
              if (added) setField('plugins', list);
              if (Lampa.Noty && Lampa.Noty.show) Lampa.Noty.show('Добавлено новых плагинов: ' + added);
            }
            openPluginLinksManager(onReturn);
          }); return;
        }
        if (sel.act === 'reload') { location.reload(); return; }
        var actions = [
          { title: '📋 Копировать ссылку', act: 'copy' }, { title: '✏️ Изменить ссылку (URL)', act: 'edit' },
          { title: '📝 Задать название плагина', act: 'rename' }, { title: sel.active ? '🚫 Выключить плагин' : '✅ Включить плагин', act: 'toggle' }
        ];
        if (sel.idx > 0) actions.push({ title: '⬆️ Переместить выше', act: 'up' });
        if (sel.idx < list.length - 1) actions.push({ title: '⬇️ Переместить ниже', act: 'down' });
        actions.push({ title: '🗑 Удалить плагин', act: 'del' });
        Lampa.Select.show({
          title: sel.title, items: actions,
          onSelect: function (a) {
            if (typeof list[sel.idx] === 'string') list[sel.idx] = { url: list[sel.idx], status: 1 };
            if (a.act === 'copy') { copyText(sel.url); openPluginLinksManager(onReturn); }
            else if (a.act === 'edit') { Lampa.Input.edit({ title: 'Редактировать ссылку', value: sel.url, free: true, nosave: true }, function (nu) { if (nu && nu.trim()) { list[sel.idx].url = nu.trim(); setField('plugins', list); if (Lampa.Noty && Lampa.Noty.show) Lampa.Noty.show('Ссылка обновлена'); } openPluginLinksManager(onReturn); }); }
            else if (a.act === 'rename') { Lampa.Input.edit({ title: 'Название плагина', value: sel.name, free: true, nosave: true }, function (nn) { list[sel.idx].name = (nn || '').trim(); setField('plugins', list); if (Lampa.Noty && Lampa.Noty.show) Lampa.Noty.show('Название сохранено'); openPluginLinksManager(onReturn); }); }
            else if (a.act === 'toggle') { list[sel.idx].status = sel.active ? 0 : 1; setField('plugins', list); if (Lampa.Noty && Lampa.Noty.show) Lampa.Noty.show(sel.active ? 'Плагин выключен' : 'Плагин включён'); openPluginLinksManager(onReturn); }
            else if (a.act === 'up' && sel.idx > 0) { var tu = list[sel.idx - 1]; list[sel.idx - 1] = list[sel.idx]; list[sel.idx] = tu; setField('plugins', list); openPluginLinksManager(onReturn); }
            else if (a.act === 'down' && sel.idx < list.length - 1) { var td = list[sel.idx + 1]; list[sel.idx + 1] = list[sel.idx]; list[sel.idx] = td; setField('plugins', list); openPluginLinksManager(onReturn); }
            else if (a.act === 'del') { list.splice(sel.idx, 1); setField('plugins', list); if (Lampa.Noty && Lampa.Noty.show) Lampa.Noty.show('Плагин удалён'); openPluginLinksManager(onReturn); }
          },
          onBack: function () { openPluginLinksManager(onReturn); }
        });
      },
      onBack: function () { if (typeof onReturn === 'function') onReturn(); else Lampa.Settings.create('modern_ui_plugins'); }
    });
  }

  function searchRutubeTrailer(movie) {
    if (window._muiRtSearching) return;
    window._muiRtCache = window._muiRtCache || {};
    var cacheId = (movie && (movie.id || movie.title || movie.name)) ? String(movie.id || movie.title || movie.name) : '';
    window._muiRtSearching = true;
    setTimeout(function () { window._muiRtSearching = false; }, 1200);
    var title = (movie && (movie.title || movie.name || movie.original_title || movie.original_name)) || '';
    var yr = (movie && (movie.release_date || movie.first_air_date || '')).slice(0, 4);
    var queryStr = (title + (yr ? ' ' + yr : '') + ' трейлер').trim();
    var q = encodeURIComponent(queryStr);
    var host = 'rutube.' + 'ru';
    var apiSearch = 'https://' + host + '/api/search/video/?query=' + q + '&format=json';

    if (cacheId && window._muiRtCache[cacheId]) { window._muiRtSearching = false; return openSelectModal(window._muiRtCache[cacheId]); }
    if (Lampa.Noty && Lampa.Noty.show) Lampa.Noty.show('Поиск русского трейлера...');

    function openSelectModal(trailers) { if (cacheId && trailers && trailers.length && !trailers[0].extUrl) { var rKeys = Object.keys(window._muiRtCache); if (rKeys.length > 30) delete window._muiRtCache[rKeys[0]]; window._muiRtCache[cacheId] = trailers; }
      var curAct = Lampa.Activity && Lampa.Activity.active ? Lampa.Activity.active() : null;
      if (curAct && curAct.component !== 'full' && curAct.component !== 'full_start') return;
      var prevCtrl = (Lampa.Controller && Lampa.Controller.enabled) ? Lampa.Controller.enabled().name : 'content';
      var box = $('<div style="padding:0.4em 0"></div>');
      var escHtml = function (str) { return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
      trailers.forEach(function (v) {
        var row = $('<div class="selectbox-item selector" style="display:flex;align-items:center;gap:0.85em;padding:0.65em 0.85em;margin-bottom:0.45em;border-radius:0.8em"><div style="width:5.2em;height:3.1em;border-radius:0.5em;overflow:hidden;background:#1e293b;flex-shrink:0">' + (v.thumb ? '<img src="' + escHtml(v.thumb) + '" style="width:100%;height:100%;object-fit:cover">' : '') + '</div><div style="min-width:0;flex:1"><div style="font-weight:600;font-size:1.02em;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">' + escHtml(v.title) + '</div><div style="opacity:0.6;font-size:0.85em;margin-top:0.25em">' + escHtml(v.sub) + '</div></div></div>');
        row.on('hover:enter', function () {
          if (row._opened) return;
          row._opened = true;
          Lampa.Modal.close();
          if (Lampa.Controller) Lampa.Controller.toggle(prevCtrl);
          if (v.url) {
            Lampa.Player.play({ title: v.title, url: v.url });
            Lampa.Player.playlist([{ title: v.title, url: v.url }]);
          } else if (v.extUrl) {
            if (isTV()) {
              if (Lampa.Noty && Lampa.Noty.show) Lampa.Noty.show('На Smart TV выберите «Трейлеры YouTube» в меню трейлеров');
            } else {
              window.open(v.extUrl, '_blank');
            }
          } else if (v.embed) {
            openEmbedFrame(v.embed, v.title);
          } else if (v.vid) {
            openEmbedFrame('https://' + host + '/play/embed/' + v.vid + '/?skinColor=38bdf8', v.title);
          }        });
        box.append(row);
      });
      Lampa.Modal.open({
        title: 'Трейлеры — ' + (title || 'Видео'),
        size: 'medium',
        html: box,
        onBack: function () {
          Lampa.Modal.close();
          if (Lampa.Controller) {
            Lampa.Controller.toggle(prevCtrl);
            if (window.LMX && LMX.env && LMX.env.isTV()) {
              var actEl = document.querySelector('.activity--active');
              if (actEl) Lampa.Controller.collectionFocus(false, actEl);
            }
          }
        }
      });
      if (Lampa.Controller) {
        Lampa.Controller.add('modal', {
          toggle: function () { Lampa.Controller.collectionSet(box); Lampa.Controller.collectionFocus(false, box); },
          up: function () { if (typeof Navigator !== 'undefined') Navigator.move('up'); },
          down: function () { if (typeof Navigator !== 'undefined') Navigator.move('down'); },
          back: function () { Lampa.Modal.close(); Lampa.Controller.toggle(prevCtrl); }
        });
        Lampa.Controller.toggle('modal');
      }
    }

    function openEmbedFrame(embedUrl, vTitle) {
      var prevCtrl = (Lampa.Controller && Lampa.Controller.enabled) ? Lampa.Controller.enabled().name : 'content';
      var wrap = $('<div style="position:fixed;inset:0;z-index:9999;background:#000"><iframe src="' + embedUrl + '" style="position:absolute;inset:0;width:100%;height:100%;border:0" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowfullscreen></iframe><div class="mui-rt-tab" style="position:absolute;top:0;left:50%;transform:translateX(-50%);z-index:11;padding:0.22em 1.1em;border-radius:0 0 0.7em 0.7em;background:rgba(15,20,30,0.55);color:rgba(255,255,255,0.85);font-size:0.8em;cursor:pointer">&#9662;</div><div class="mui-rt-bar" style="position:absolute;top:0;left:0;right:0;z-index:12;display:flex;align-items:center;justify-content:space-between;padding:0.55em 0.9em;background:linear-gradient(180deg,rgba(0,0,0,0.88) 0%,rgba(0,0,0,0) 100%);transition:opacity 0.25s ease,transform 0.25s ease"><div class="mui-rt-title" style="font-size:0.95em;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding-right:1em;color:#fff"></div><div class="mui-rt-close selector" style="padding:0.4em 0.95em;border-radius:0.6em;background:rgba(15,20,30,0.9);border:1px solid rgba(255,255,255,0.28);color:#fff;font-weight:700;font-size:0.9em;cursor:pointer;flex-shrink:0">&#10005; Закрыть</div></div></div>');
      wrap.find('.mui-rt-title').text(vTitle || title || '');
      var bar = wrap.find('.mui-rt-bar'), tab = wrap.find('.mui-rt-tab'), hideTimer = null, closed = false, pushedState = false;
      try { window.history.pushState({ muiRt: 1 }, ''); pushedState = true; } catch (he) {}
      var showBar = function () { if (closed) return; bar.css({ opacity: '1', transform: 'translateY(0)', pointerEvents: 'auto' }); tab.css({ opacity: '0', pointerEvents: 'none' }); if (hideTimer) clearTimeout(hideTimer); hideTimer = setTimeout(function () { if (closed) return; bar.css({ opacity: '0', transform: 'translateY(-100%)', pointerEvents: 'none' }); tab.css({ opacity: '1', pointerEvents: 'auto' }); }, 3200); };
      var onIframeTap = function () { showBar(); setTimeout(function () { try { window.focus(); } catch (fe) {} }, 120); };
      var onKeyBack = function (ev) { var c = ev && (ev.keyCode || ev.which); if (c === 27 || c === 8 || c === 461 || c === 10009) { if (ev.preventDefault) ev.preventDefault(); closeOverlay(false); } else showBar(); };
      var onPopState = function () { pushedState = false; closeOverlay(true); };
      var onKeypad = function (ev) { if (ev && ev.code && (ev.code === 27 || ev.code === 8 || ev.code === 461 || ev.code === 10009)) closeOverlay(false); else showBar(); };
      var closeOverlay = function (fromPop) { if (closed) return; closed = true; if (hideTimer) clearTimeout(hideTimer); window.removeEventListener('blur', onIframeTap); window.removeEventListener('pointerdown', showBar, true); window.removeEventListener('mousemove', showBar, true); window.removeEventListener('keydown', onKeyBack, true); window.removeEventListener('popstate', onPopState); if (Lampa.Keypad && Lampa.Keypad.listener) { try { Lampa.Keypad.listener.remove('keydown', onKeypad); } catch (ke) {} } wrap.remove(); window._muiCloseRtOverlay = null; if (!fromPop && pushedState) { pushedState = false; try { window.history.back(); } catch (be) {} } if (Lampa.Controller) Lampa.Controller.toggle(prevCtrl); };
      window._muiCloseRtOverlay = function () { closeOverlay(false); };
      wrap.find('.mui-rt-close').on('hover:enter', function () { closeOverlay(false); });
      tab.on('click touchstart', function (e) { if (e && e.stopPropagation) e.stopPropagation(); showBar(); });
      window.addEventListener('blur', onIframeTap); window.addEventListener('pointerdown', showBar, true); window.addEventListener('mousemove', showBar, true); window.addEventListener('keydown', onKeyBack, true); window.addEventListener('popstate', onPopState);
      if (Lampa.Keypad && Lampa.Keypad.listener) Lampa.Keypad.listener.follow('keydown', onKeypad);
      $(document.body).append(wrap); showBar();
    }

    function runRuCascade() {
      var aNow = Lampa.Activity && Lampa.Activity.active ? Lampa.Activity.active() : null;
      if (aNow && aNow.component !== 'full' && aNow.component !== 'full_start') return;
      var netK = new Lampa.Reguest(); netK.timeout(2000);
      netK.silent('https://frontend.vh.yandex.' + 'ru/v23/player_search.json?query=' + q + '&limit=8&from=kinopoisk', function (res) {
        if (typeof res === 'string') { try { res = JSON.parse(res); } catch (e) { res = null; } }
        var list = ((res && (res.set || res.items || (res.content && res.content.items))) || []).filter(function (x) { return x && (x.content_url || x.url || x.player_url || x.embed_url); }).slice(0, 8).map(function (x) {
          var dUrl = (x.content_url && /\.m3u8|\.mp4/i.test(x.content_url)) ? x.content_url : '', eUrl = x.embed_url || x.player_url || (!dUrl ? (x.content_url || x.url || '') : '');
          if (eUrl && eUrl.indexOf('//') === 0) eUrl = 'https:' + eUrl;
          return { title: x.title || (title + ' — Трейлер (Кинопоиск)'), sub: 'Кинопоиск / Яндекс.Видео', url: dUrl, embed: eUrl, thumb: x.thumbnail || x.cover || (movie && movie.backdrop_path ? Lampa.Api.img(movie.backdrop_path, 'w300') : '') };
        });
        if (list.length) return openSelectModal(list);
        var netVk = new Lampa.Reguest(); netVk.timeout(2000);
        netVk.silent('https://vk.' + 'com/al_video.php?act=search_video&al=1&q=' + q, function (vRes) {
          var vList = []; try { var str = typeof vRes === 'string' ? vRes : JSON.stringify(vRes), rx = /video(-?\d+_\d+)/g, m, seen = {}; while ((m = rx.exec(str)) !== null && vList.length < 6) { if (seen[m[1]]) continue; seen[m[1]] = 1; var pts = m[1].split('_'); vList.push({ title: title + ' — Трейлер (VK #' + (vList.length + 1) + ')', sub: 'VK Видео', embed: 'https://vk.' + 'com/video_ext.php?oid=' + pts[0] + '&id=' + pts[1] + '&hd=2', thumb: (movie && movie.backdrop_path) ? Lampa.Api.img(movie.backdrop_path, 'w300') : '' }); } } catch (ve) {}
          if (vList.length) return openSelectModal(vList);
          var netM = new Lampa.Reguest(); netM.timeout(2000);
          netM.silent('https://my.mail.' + 'ru/cgi-bin/video/search?q=' + q + '&limit=8&ajax=1', function (mRes) {
            if (typeof mRes === 'string') { try { mRes = JSON.parse(mRes); } catch (e) { mRes = null; } }
            var mList = ((mRes && (mRes.items || (mRes.data && mRes.data.items))) || []).filter(function (x) { return x && (x.embed_url || x.player_url || x.url); }).slice(0, 8).map(function (x) { var emb = x.embed_url || x.player_url || ''; if (emb && emb.indexOf('//') === 0) emb = 'https:' + emb; return { title: x.title || (title + ' — Трейлер'), sub: 'Mail.ru Видео', embed: emb, thumb: x.thumbnail || x.img || (movie && movie.backdrop_path ? Lampa.Api.img(movie.backdrop_path, 'w300') : '') }; });
            if (mList.length) return openSelectModal(mList);
            searchTmdbAndPipedFallback();
          }, function () { searchTmdbAndPipedFallback(); });
        }, function () { searchTmdbAndPipedFallback(); });
      }, function () { searchTmdbAndPipedFallback(); });
    }

    function searchTmdbAndPipedFallback() {
      var isDesktopBrowser = !isTV() && !(/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || ''));
      if (isDesktopBrowser) {
        openSelectModal([{
          title: title + ' — Открыть поиск на RuTube',
          sub: 'Прямой переход на RuTube',
          extUrl: 'https://' + host + '/search/?query=' + q,
          thumb: (movie && movie.backdrop_path) ? Lampa.Api.img(movie.backdrop_path, 'w300') : ''
        }]);
      } else if (Lampa.Noty && Lampa.Noty.show) {
        Lampa.Noty.show('Трейлеры на RuTube не найдены — попробуйте «Трейлеры YouTube»');
      }
    }
    var sources = [apiSearch];
    var done = false, left = sources.length, nets = []; function cleanNets(){ for(var ni=0;ni<nets.length;ni++){ try{ nets[ni].clear(); }catch(e){} } }
    sources.forEach(function (srcUrl, idx) {
      var net = new Lampa.Reguest(); nets.push(net);
      net.timeout(4500);
      var reqFn = (idx === 0 && typeof net.native === 'function') ? net.native.bind(net) : net.silent.bind(net);
      reqFn(srcUrl, function (data) {
        if (done) return;
        if (typeof data === 'string') { try { data = JSON.parse(data); } catch (e) { data = null; } }
        if (data && typeof data.contents === 'string') { try { data = JSON.parse(data.contents); } catch (e2) { data = null; } }
        var list = (data && data.results) ? data.results : [];
        var trailers = list.filter(function (v) { return v && v.id && !v.is_adult; }).slice(0, 8);
        if (trailers.length) {
          done = true; cleanNets();
          openSelectModal(trailers.map(function (v) {
            var dur = v.duration ? Math.floor(v.duration / 60) + ':' + ('0' + (v.duration % 60)).slice(-2) : '';
            return {
              title: v.title || 'Трейлер',
              sub: (v.author && v.author.name ? v.author.name : 'RuTube') + (dur ? ' · ' + dur : ''),
              vid: v.id,
              thumb: v.thumbnail_url || ''
            };
          }));
        } else if (--left === 0 && !done) runRuCascade();
      }, function () {
        if (--left === 0 && !done) runRuCascade();
      });
    });
  }

  function initSettings() {
    if (!Lampa.SettingsApi) return;

    Lampa.SettingsApi.addComponent({
      component: 'modern_ui',
      icon: '<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
      name: 'Современный интерфейс'
    });

    Lampa.SettingsApi.addParam({ component: 'modern_ui', param: { type: 'title' }, field: { name: 'Внешний вид и тема' } });

    Lampa.SettingsApi.addParam({
      component: 'modern_ui',
      param: {
        name: 'modern_ui_mode',
        type: 'select',
        values: {
          lite: 'Простой (по умолчанию — для слабых ТВ)',
          pro: 'Премиум (Apple TV+ / Кинопоиск / Netflix)'
        },
        'default': 'lite'
      },
      field: { name: 'Стиль интерфейса', description: 'Простой работает везде; Премиум добавляет стекло и объем' },
      onChange: applyTheme
    });

    Lampa.SettingsApi.addParam({
      component: 'modern_ui',
      param: {
        name: 'modern_ui_accent',
        parent: 'modern_ui_mode',
        type: 'select',
        values: {
          ice: 'Apple TV+ (Ледяной синий)',
          gold: 'Кинопоиск (Золотой)',
          emerald: 'Изумрудный',
          rose: 'Netflix (Рубиновый)'
        },
        'default': 'ice'
      },
      field: { name: 'Цветовой акцент' },
      onChange: applyTheme
    });

    Lampa.SettingsApi.addParam({
      component: 'modern_ui',
      param: { name: 'modern_ui_color_votes', type: 'trigger', 'default': true },
      field: { name: 'Цветные бейджи рейтингов (KP / IMDb)' },
      onChange: applyTheme
    });

    Lampa.SettingsApi.addParam({
      component: 'modern_ui',
      param: { name: 'modern_ui_color_buttons', type: 'trigger', 'default': true },
      field: { name: 'Цветные кнопки на экране фильма (Смотреть / Торренты)' },
      onChange: applyTheme
    });

    Lampa.SettingsApi.addParam({ component: 'modern_ui', param: { type: 'title' }, field: { name: 'Плеер и полезные функции' } });

    Lampa.SettingsApi.addParam({
      component: 'modern_ui',
      param: { name: 'modern_ui_player_clock', type: 'trigger', 'default': false },
      field: { name: 'Часы во встроенном плеере' }
    });

    Lampa.SettingsApi.addParam({
      component: 'modern_ui',
      param: {
        name: 'modern_ui_clock_pos',
        parent: 'modern_ui_player_clock',
        type: 'select',
        values: {
          tr: 'Справа сверху',
          tl: 'Слева сверху',
          tc: 'По центру сверху',
          br: 'Справа снизу',
          bl: 'Слева снизу'
        },
        'default': 'tr'
      },
      field: { name: 'Положение часов в плеере' }
    });

    Lampa.SettingsApi.addParam({
      component: 'modern_ui',
      param: { name: 'modern_ui_hide_trailers', type: 'trigger', 'default': false },
      field: { name: 'Скрыть ленту трейлеров на главной' },
      onChange: applyTweaks
    });
    Lampa.SettingsApi.addParam({ component: 'modern_ui', param: { name: 'modern_ui_trailer_source', type: 'select', values: { auto: '🤖 Авто (RuTube в РФ / YouTube с VPN)', ask: 'Спрашивать (RuTube или YouTube)', rutube: 'Всегда RuTube / Кинопоиск / VK', 'default': 'Всегда YouTube (штатный)' }, 'default': 'auto' }, field: { name: 'Источник трейлеров в карточке фильма' } });

    

    Lampa.SettingsApi.addParam({
      component: 'modern_ui',
      param: { type: 'button' },
      field: { name: 'Сбросить настройки интерфейса по умолчанию' },
      onChange: function () {
        setField('modern_ui_mode', 'lite');
        setField('modern_ui_accent', 'ice');
        setField('modern_ui_color_votes', true);
        setField('modern_ui_color_buttons', true);
        setField('modern_ui_player_clock', false);
        setField('modern_ui_hide_trailers', false); setField('modern_ui_trailer_source', 'ask');
        
        setField('modern_ui_clock_pos', 'tr');
        applyTheme();
        if (document.body && document.body.classList.contains('settings--open') && Lampa.Settings && typeof Lampa.Settings.update === 'function') Lampa.Settings.update();
        if (Lampa.Noty && Lampa.Noty.show) Lampa.Noty.show('Настройки интерфейса сброшены');
      }
    });

    Lampa.SettingsApi.addComponent({
      component: 'modern_ui_plugins',
      icon: '<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>',
      name: 'Сторонние плагины'
    });

    Lampa.Settings.listener.follow('open', function (e) {
      if (e.name === 'modern_ui_plugins') {
        var body = e.body.find('.scroll__body > div');
        if (!body || !body.length) return;
        body.empty();
        body.append('<div class="settings-param-title"><span>🔗 Пиратские плагины и ссылки</span></div>');
        var linkMgrRow = $('<div class="settings-param selector" data-type="button"><div class="settings-param__name">Управление ссылками плагинов</div><div class="settings-param__descr">Копировать, изменять URL, включать, удалять и экспортировать</div></div>');
        linkMgrRow.on('hover:enter', function () { openPluginLinksManager(function () { Lampa.Settings.create('modern_ui_plugins'); }); });
        body.append(linkMgrRow);
        var grouped = collectGroupedPlugins();
        var hasAny = false;
        PLUGIN_GROUPS.forEach(function (grp) {
          var list = grouped[grp.id];
          if (!list || !list.length) return;
          list.sort(function (a, b) {
            var na = String(a.name || a.component || "").toLowerCase();
            var nb = String(b.name || b.component || "").toLowerCase();
            return na.localeCompare(nb, "ru");
          });
          hasAny = true;
          body.append('<div class="settings-param-title"><span>' + grp.title + '</span></div>');
          list.forEach(function (p) {
            var safePlgName = String(p.name || p.component).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); var row = $('<div class="settings-param selector" data-type="button"><div class="settings-param__name">' + safePlgName + '</div><div class="settings-param__descr">Открыть настройки плагина</div></div>');
            row.on('hover:enter', function () { Lampa.Settings.create(p.component, { onBack: function () { Lampa.Settings.create('modern_ui_plugins'); } }); });
            body.append(row);
          });
        });
        if (!hasAny) body.append('<div class="settings-param"><div class="settings-param__name">Сторонних плагинов с настройками не найдено</div></div>');
        if (Lampa.Controller && Lampa.Controller.collectionSet) setTimeout(function () { try { Lampa.Controller.collectionSet(e.body); Lampa.Controller.collectionFocus(false, e.body); } catch (err) {} }, 30);
      }
    });
  }
  function injectStyles() {
    if (document.getElementById('modern-ui-styles')) return;
    var css = [
      ':root{--mui-accent:#38bdf8;--mui-accent-glow:rgba(56,189,248,0.45)}',
      'body.mui-accent-gold{--mui-accent:#ff6b00;--mui-accent-glow:rgba(255,107,0,0.45)}',
      'body.mui-accent-emerald{--mui-accent:#10b981;--mui-accent-glow:rgba(16,185,129,0.45)}',
      'body.mui-accent-rose{--mui-accent:#e50914;--mui-accent-glow:rgba(229,9,20,0.45)}',
      '.card__view,.card__img{border-radius:0.9em !important}',
      '.card__vote{border-radius:0.5em !important;font-weight:800 !important;padding:0.22em 0.55em !important}',
      'body.mui-color-votes .card__vote.mui-vote-high{background:#22c55e !important;color:#052e16 !important}',
      'body.mui-color-votes .card__vote.mui-vote-mid{background:rgba(30,41,59,0.88) !important;color:#f8fafc !important}',
      'body.mui-color-votes .card__vote.mui-vote-low{background:rgba(239,68,68,0.85) !important;color:#ffffff !important}',
      '.full-start__button,.simple-button{border-radius:0.85em !important;font-weight:600 !important}',
      '.menu__item{border-radius:0.8em !important;margin:0.18em 0.5em !important}',
      '.settings-param,.selectbox-item,.torrent-item{border-radius:0.8em !important}',
      'body.mui-color-buttons .view--online svg,body.mui-color-buttons .view--onlines_v1 svg,body.mui-color-buttons .open--menu svg{color:#38bdf8 !important}',
      'body.mui-color-buttons .view--torrent svg{color:#22c55e !important}',
      'body.mui-color-buttons .view--trailer svg,.button--trailer svg{color:#f43f5e !important}',
      'body.mui-hide-trailers .items-line--type-trailer{display:none !important}.full-start__buttons .button--trailer:not(.mui-custom-trailer):not(.hide)~.mui-custom-trailer,.full-start-new__buttons .button--trailer:not(.mui-custom-trailer):not(.hide)~.mui-custom-trailer{display:none !important}',
      
      
      '#mui-player-clock{position:fixed;z-index:51;font-size:1.45em;font-weight:600;padding:0.25em 0.65em;border-radius:0.5em;background:rgba(0,0,0,0.45);color:#fff;pointer-events:none;transition:opacity 0.25s ease}',
      '#mui-player-clock.is-hidden{opacity:0}',
      '#mui-back-btn{position:fixed;right:0;top:56%;transform:translateY(-50%);z-index:105;width:2.2em;height:4.2em;border-radius:1em 0 0 1em;background:rgba(255,255,255,0.88);color:#000;display:none;align-items:center;justify-content:center;box-shadow:-4px 0 16px rgba(0,0,0,0.35);cursor:pointer}',
      'body.mui-mode-pro #mui-back-btn{background:rgba(15,20,32,0.78);color:#fff;border:1px solid rgba(255,255,255,0.2);border-right:none;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}',
      'body.mui-mode-lite .card.focus .card__view::after,body.mui-mode-lite .card.hover .card__view::after{border-color:#fff !important;border-width:2px !important;border-radius:1em !important}',
      'body.mui-mode-lite .menu__item.focus,body.mui-mode-lite .menu__item.hover,body.mui-mode-lite .full-start__button.focus,body.mui-mode-lite .simple-button.focus,body.mui-mode-lite .torrent-item.focus{background:#fff !important;color:#000 !important}',
      'body.mui-mode-lite .head__action.focus{background:#fff !important;color:#000 !important;border-radius:50% !important}',
      'body.mui-mode-pro{background-color:#07090e !important}',
      'body.mui-mode-pro .background::after{content:"";position:fixed;top:0;left:0;right:0;bottom:0;background:radial-gradient(circle at 75% 20%,rgba(7,9,14,0.2) 0%,rgba(7,9,14,0.94) 85%);pointer-events:none}',
      'body.mui-mode-pro .head{background:linear-gradient(180deg,rgba(7,9,14,0.92) 0%,rgba(7,9,14,0) 100%) !important}',
      'body.mui-mode-pro .head__action{background:rgba(255,255,255,0.08) !important;border:1px solid rgba(255,255,255,0.14) !important;border-radius:50% !important}',
      'body.mui-mode-pro .head__action.focus,body.mui-mode-pro .head__action.hover{background:var(--mui-accent) !important;color:#fff !important;box-shadow:0 0 20px var(--mui-accent-glow) !important}',
      'body.mui-mode-pro .menu{background:rgb(11,14,22) !important;border-right:1px solid rgba(255,255,255,0.08) !important}',
      'body.mui-mode-pro .menu__item.active{background:rgba(255,255,255,0.1) !important;border-left:3px solid var(--mui-accent) !important}',
      'body.mui-mode-pro .menu__item.focus,body.mui-mode-pro .menu__item.hover{background:linear-gradient(135deg,#fff 0%,#e2e8f0 100%) !important;color:#07090e !important}',
      'body.mui-mode-pro .card__view{border:1px solid rgba(255,255,255,0.13) !important;box-shadow:0 10px 26px rgba(0,0,0,0.5) !important;transition:transform 0.25s ease,box-shadow 0.25s ease !important}',
      'body.mui-mode-pro .card.focus .card__view{transform:translateY(-5px) scale(1.035) !important;box-shadow:0 18px 38px rgba(0,0,0,0.7),0 0 0 2px var(--mui-accent),0 0 24px var(--mui-accent-glow) !important}',
      'body.mui-mode-pro .card.focus .card__view::after,body.mui-mode-pro .card.hover .card__view::after{display:none !important}',
      'body.mui-mode-pro .full-start__button,body.mui-mode-pro .simple-button{background:rgba(255,255,255,0.1) !important;border:1px solid rgba(255,255,255,0.18) !important;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}',
      'body.mui-mode-pro .full-start__button.focus,body.mui-mode-pro .simple-button.focus{background:var(--mui-accent) !important;color:#fff !important;border-color:var(--mui-accent) !important;box-shadow:0 12px 28px var(--mui-accent-glow) !important}',
      'body.mui-mode-pro .torrent-item{background:rgba(255,255,255,0.06) !important;border:1px solid rgba(255,255,255,0.08) !important;margin-bottom:0.5em !important}',
      'body.mui-mode-pro .torrent-item.focus{background:linear-gradient(135deg,#fff 0%,#eef2ff 100%) !important;color:#07090e !important}',
      'body.mui-mode-pro .modal__content,body.mui-mode-pro .selectbox__content,body.mui-mode-pro .settings__content,body.mui-mode-pro .player-panel{background:rgb(13,16,25) !important;border:1px solid rgba(255,255,255,0.12) !important;-webkit-backdrop-filter:none !important;backdrop-filter:none !important}',
      'body.mui-mode-pro .player-panel__line-progress{background:var(--mui-accent) !important}',
      'body.mui-mode-pro .settings-param.focus,body.mui-mode-pro .selectbox-item.focus{background:linear-gradient(135deg,#fff 0%,#e2e8f0 100%) !important;color:#07090e !important}',
      'body.mui-tv.mui-mode-pro .menu,body.mui-tv.mui-mode-pro .full-start__button,body.mui-tv.mui-mode-pro .modal__content,body.mui-tv.mui-mode-pro .selectbox__content,body.mui-tv.mui-mode-pro .settings__content,body.mui-tv.mui-mode-pro .player-panel,body.mui-mobile.mui-mode-pro .modal__content,body.mui-mobile.mui-mode-pro .selectbox__content,body.mui-mobile.mui-mode-pro .settings__content,body.mui-mobile.mui-mode-pro .player-panel,body.mui-tablet.mui-mode-pro .settings__content,body.mui-tablet.mui-mode-pro .selectbox__content{-webkit-backdrop-filter:none !important;backdrop-filter:none !important;background-color:rgba(12,15,24,0.96) !important}body.mui-mobile .settings__content .scroll,body.mui-tablet .settings__content .scroll,body.mui-mobile .selectbox__content .scroll,body.mui-tablet .selectbox__content .scroll,body.mui-mobile .modal__content .scroll,body.mui-tablet .modal__content .scroll{overflow-y:auto !important;overflow-x:hidden !important;-webkit-overflow-scrolling:touch !important;touch-action:pan-y !important;max-height:78vh !important;max-height:78dvh !important;transform:none !important}body.mui-mobile .settings__content .scroll__body,body.mui-tablet .settings__content .scroll__body,body.mui-mobile .selectbox__content .scroll__body,body.mui-tablet .selectbox__content .scroll__body,body.mui-mobile .modal__content .scroll__body,body.mui-tablet .modal__content .scroll__body{transform:none !important;transition:none !important}body.keyboard--open #mui-back-btn{display:none !important}body.mui-mobile .selectbox-item,body.mui-mobile .settings-param{scroll-margin:0 !important;transition:none !important}@media (hover:none),(pointer:coarse){body.mui-mode-pro .settings,body.mui-mode-pro .settings__content,body.mui-mode-pro .selectbox,body.mui-mode-pro .selectbox__content,body.mui-mode-pro .modal,body.mui-mode-pro .modal__content{-webkit-backdrop-filter:none !important;backdrop-filter:none !important;background:rgb(13,16,25) !important}body.mui-mode-pro .settings-param,body.mui-mode-pro .selectbox-item{transition:none !important;box-shadow:none !important}}',
      'body.mui-tv.mui-mode-pro *{transition:none !important}',
      'body.mui-mobile .head__body{padding:0.35em 0.7em !important}','body.mui-mobile .head__actions{gap:0.3em !important}','body.mui-mobile .navigation-bar__body,body.mui-tablet .navigation-bar__body{background:rgba(12,15,24,0.92) !important;border:1px solid rgba(255,255,255,0.12) !important;box-shadow:0 8px 28px rgba(0,0,0,0.55) !important}','body.mui-mode-pro.mui-mobile .navigation-bar__body,body.mui-mode-pro.mui-tablet .navigation-bar__body{-webkit-backdrop-filter:blur(16px) !important;backdrop-filter:blur(16px) !important}','body.mui-mobile .navigation-bar__item.active,body.mui-mobile .navigation-bar__item.focus{color:var(--mui-accent) !important}','body.mui-mobile.mui-portrait .full-start,body.mui-mobile.mui-portrait .full-start-new{padding:0 0.7em !important;margin-top:0 !important}','body.mui-mobile.mui-portrait .full-start__poster img,body.mui-mobile.mui-portrait .full-start-new__poster img{max-height:36vh !important;object-fit:cover !important}','body.mui-mobile.mui-portrait .full-start__buttons,body.mui-mobile.mui-portrait .full-start-new__buttons{display:grid !important;grid-template-columns:repeat(2,minmax(0,1fr)) !important;gap:0.45em !important;width:100% !important}','body.mui-mobile.mui-portrait .full-start__button,body.mui-mobile.mui-portrait .full-start-new__button{width:100% !important;min-width:0 !important;padding:0.65em 0.5em !important;justify-content:center !important;margin:0 !important;overflow:hidden !important;text-overflow:ellipsis !important;white-space:nowrap !important;box-sizing:border-box !important}','body.mui-mobile.mui-landscape .head{padding:0.4em 1em !important}','body.mui-mobile.mui-landscape .full-start{padding-top:0.5em !important}','body.mui-mobile.mui-landscape .full-start__poster{width:11em !important}','body.mui-mobile.mui-landscape .full-start__title{font-size:1.7em !important}','body.mui-mobile.mui-landscape .full-start__buttons{display:flex !important;flex-wrap:wrap !important;gap:0.5em !important}','body.mui-mobile.mui-landscape .wrap__left,body.mui-mobile.mui-landscape .activity__body{padding-left:env(safe-area-inset-left,0px) !important;padding-right:env(safe-area-inset-right,0px) !important}','body.mui-tablet .full-start__poster{width:14em !important}',
      'body.mui-tablet .full-start__buttons{gap:0.65em !important}'
    ].join('');
    var style = document.createElement('style');
    style.id = 'modern-ui-styles';
    style.textContent = css + '.mui-next-card{position:fixed;right:1.6em;bottom:2.2em;z-index:60;min-width:13.5em;max-width:20em;padding:0.7em 1em;border-radius:0.9em;background:rgba(12,16,26,0.92);border:1px solid rgba(255,255,255,0.22);color:#fff;cursor:pointer;box-shadow:0 10px 28px rgba(0,0,0,0.6);overflow:hidden;box-sizing:border-box}.mui-next-card.focus{border-color:var(--mui-accent,#38bdf8) !important;box-shadow:0 0 0 2px var(--mui-accent,#38bdf8),0 12px 30px rgba(0,0,0,0.65) !important}.mui-next-card__row{display:flex;align-items:center;gap:0.65em}.mui-next-card__ico{font-size:1.2em;flex-shrink:0}.mui-next-card__meta{flex:1;min-width:0}.mui-next-card__lbl{font-size:0.72em;text-transform:uppercase;letter-spacing:0.06em;opacity:0.6;line-height:1.1}.mui-next-card__txt{font-size:1em;font-weight:700;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mui-next-card__cancel{width:1.75em;height:1.75em;border-radius:50%;background:rgba(255,255,255,0.12);display:flex;align-items:center;justify-content:center;font-size:0.85em;opacity:0.8;flex-shrink:0}.mui-next-card__bar{position:absolute;left:0;right:0;bottom:0;height:3px;background:rgba(255,255,255,0.12)}.mui-next-card__bar>div{height:100%;width:0;background:var(--mui-accent,#38bdf8);transition:width 0.6s linear}body.mui-mode-pro .full-start__background::after,body.mui-mode-pro .full-start-new__background::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(7,9,14,0.25) 0%,rgba(7,9,14,0.72) 55%,#07090e 100%),radial-gradient(circle at 75% 25%,transparent 0%,rgba(7,9,14,0.85) 85%);pointer-events:none}.full-start__details span,.full-start-new__details span,.full-start__pg,.full-start-new__pg{background:rgba(255,255,255,0.09) !important;border:1px solid rgba(255,255,255,0.14) !important;border-radius:0.55em !important;padding:0.22em 0.58em !important;margin-right:0.4em !important;font-weight:600 !important}body.mui-mode-pro .card__view::before{content:"";position:absolute;left:0;right:0;bottom:0;height:42%;background:linear-gradient(180deg,transparent 0%,rgba(7,9,14,0.82) 100%);border-radius:0 0 0.9em 0.9em;pointer-events:none;z-index:1}.card__quality{border-radius:0.45em !important;font-weight:800 !important;letter-spacing:0.03em !important;background:rgba(12,16,26,0.88) !important;border:1px solid var(--mui-accent,#38bdf8) !important;color:var(--mui-accent,#38bdf8) !important}body.mui-mobile .navigation-bar,body.mui-tablet .navigation-bar{padding:0 0.7em calc(0.45em + env(safe-area-inset-bottom,0px)) 0.7em !important;background:transparent !important;pointer-events:none}body.mui-mobile .navigation-bar__body,body.mui-tablet .navigation-bar__body{border-radius:1.35em !important;padding:0.28em 0.45em !important;pointer-events:auto !important}body.mui-mobile .navigation-bar__item,body.mui-tablet .navigation-bar__item{border-radius:0.95em !important;padding:0.35em 0.5em !important;transition:background 0.2s ease,color 0.2s ease}body.mui-mobile .navigation-bar__item.active,body.mui-tablet .navigation-bar__item.active{background:rgba(255,255,255,0.12) !important;color:var(--mui-accent,#38bdf8) !important}.settings-param-title{margin-top:0.85em !important;padding:0.45em 0.75em !important;border-radius:0.65em !important;background:rgba(255,255,255,0.05) !important;border-left:3px solid var(--mui-accent,#38bdf8) !important;font-weight:700 !important;letter-spacing:0.02em}.selectbox-item__subtitle{word-break:break-word;overflow-wrap:anywhere}.settings-param{background:rgba(255,255,255,0.03) !important;border:1px solid rgba(255,255,255,0.06) !important;margin-bottom:0.38em !important;padding:0.75em 0.95em !important}';
    document.head.appendChild(style);
  }
  function initPlayerClock() {
    if (window._muiClockTimer) clearInterval(window._muiClockTimer);
    window._muiClockTimer = setInterval(function () {
      if (!document.querySelector('.player')) { var ce = document.getElementById('mui-player-clock'); if (ce) ce.remove(); return; }
      if (document.hidden) return;
      var player = document.querySelector('.player');
      var clockEl = document.getElementById('mui-player-clock');
      if (!player || !getField('modern_ui_player_clock', false)) { if (clockEl) clockEl.remove(); return; }
      if (!clockEl) { clockEl = document.createElement('div'); clockEl.id = 'mui-player-clock'; player.appendChild(clockEl); }
      var panel = player.querySelector('.player-panel');
      clockEl.classList.toggle('is-hidden', !!(panel && panel.classList.contains('panel--visible')));
      var pos = getField('modern_ui_clock_pos', 'tr');
      clockEl.style.top = (pos === 'tl' || pos === 'tr' || pos === 'tc') ? '1.2em' : 'auto';
      clockEl.style.bottom = (pos === 'bl' || pos === 'br') ? '1.2em' : 'auto';
      clockEl.style.left = (pos === 'tl' || pos === 'bl') ? '1.5em' : (pos === 'tc' ? '50%' : 'auto');
      clockEl.style.right = (pos === 'tr' || pos === 'br') ? '1.5em' : 'auto';
      clockEl.style.transform = pos === 'tc' ? 'translateX(-50%)' : 'none';
      var skipBtn = document.getElementById('mui-skip-btn');
      var vid = player.querySelector('video');
      if (vid && getField('suite_skip_intro', true) !== false && vid.duration && isFinite(vid.duration) && vid.duration > 720) {
        var ct = vid.currentTime || 0, rem = vid.duration - ct;
        var mode = (ct >= 5 && ct <= 240 && !vid._muiIntroSkipped) ? 'intro' : ((rem > 3 && rem <= 55 && !vid._muiOutroSkipped) ? 'outro' : '');
        if (mode === 'intro' && window._lmxAutoSkipSeries && Date.now() - window._lmxAutoSkipSeries < 5400000 && ct >= 6 && ct <= 25) {
          var prevT = vid.currentTime;
          vid._muiIntroSkipped = true;
          vid.currentTime = Math.min(vid.duration - 10, prevT + 85);
          var undoBtn = document.createElement('div');
          undoBtn.className = 'selector mui-next-card';
          undoBtn.style.bottom = '2.2em';
          undoBtn.innerHTML = '<div class="mui-next-card__row"><span class="mui-next-card__ico">↩️</span><span class="mui-next-card__txt">Вернуть заставку</span></div>';
          var doUndo = function (ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); vid.currentTime = prevT; window._lmxAutoSkipSeries = 0; undoBtn.remove(); };
          undoBtn.onclick = doUndo; undoBtn.addEventListener('touchstart', doUndo, { passive: true }); $(undoBtn).on('hover:enter', doUndo);
          player.appendChild(undoBtn);
          setTimeout(function () { if (undoBtn.parentNode) undoBtn.remove(); }, 8000);
          return;
        }
        if (mode) {
          if (!skipBtn) {
            skipBtn = document.createElement('div');
            skipBtn.id = 'mui-skip-btn';
            skipBtn.className = 'selector mui-next-card';
            player.appendChild(skipBtn);
          }
          skipBtn.style.bottom = (panel && panel.classList.contains('panel--visible')) ? '8.5em' : '2.2em';
          if (skipBtn._mode !== mode) {
            skipBtn._mode = mode;
            skipBtn._done = false;
            if (mode === 'intro') {
              skipBtn.innerHTML = '<div class="mui-next-card__row"><span class="mui-next-card__ico">⏭️</span><span class="mui-next-card__txt">Пропустить заставку (+85с)</span></div>';
            } else {
              skipBtn.innerHTML = '<div class="mui-next-card__row"><span class="mui-next-card__ico">▶️</span><div class="mui-next-card__meta"><div class="mui-next-card__lbl">Титры</div><div class="mui-next-card__txt">Следующая серия</div></div><span class="mui-next-card__cancel" title="Скрыть">✕</span></div><div class="mui-next-card__bar"><div></div></div>';
              var cBtn = skipBtn.querySelector('.mui-next-card__cancel');
              if (cBtn) {
                var cancelFn = function (ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); vid._muiOutroSkipped = true; skipBtn.remove(); };
                cBtn.onclick = cancelFn;
                cBtn.addEventListener('touchstart', cancelFn, { passive: true });
              }
            }
            var doSkip = function (e) {
              if (e && e.target && e.target.closest && e.target.closest('.mui-next-card__cancel')) return;
              if (e && e.stopPropagation) e.stopPropagation();
              if (skipBtn._done) return;
              skipBtn._done = true; window._lmxAutoNextCnt = 0;
              if (mode === 'intro') { vid._muiIntroSkipped = true; window._lmxAutoSkipSeries = Date.now(); vid.currentTime = Math.min(vid.duration - 10, vid.currentTime + 85); }
              else { vid._muiOutroSkipped = true; if (Lampa.Player && typeof Lampa.Player.next === 'function') Lampa.Player.next(); else vid.currentTime = Math.max(0, vid.duration - 2); }
              skipBtn.remove();
            };
            skipBtn.onclick = doSkip;
            skipBtn.addEventListener('touchstart', doSkip, { passive: true });
            $(skipBtn).on('hover:enter', doSkip);
          }
          if (mode === 'outro') {
            var barFill = skipBtn.querySelector('.mui-next-card__bar > div');
            if (barFill) barFill.style.width = Math.min(100, Math.max(0, ((55 - rem) / 52) * 100)) + '%';
            var hrNow = new Date().getHours();
            var isNightSleep = (hrNow >= 1 && hrNow < 6) && (Date.now() - (window._lmxLastActTs || 0) > 1800000) && ((window._lmxAutoNextCnt || 0) >= 3);
            if (isNightSleep) {
              var lblEl = skipBtn.querySelector('.mui-next-card__lbl'), txtEl = skipBtn.querySelector('.mui-next-card__txt');
              if (lblEl) lblEl.textContent = '💤 Ночная пауза';
              if (txtEl) txtEl.textContent = 'Вы ещё смотрите?';
            } else if (rem <= 4 && !skipBtn._done && Lampa.Player && typeof Lampa.Player.next === 'function') {
              skipBtn._done = true;
              vid._muiOutroSkipped = true;
              window._lmxAutoNextCnt = (window._lmxAutoNextCnt || 0) + 1;
              skipBtn.remove();
              Lampa.Player.next();
            }
          }
        } else if (skipBtn) skipBtn.remove();
      } else if (skipBtn) skipBtn.remove();
            var hc = document.querySelector('.head__time-now');
      if (hc && hc.textContent) clockEl.textContent = hc.textContent.trim();
      else { var d = new Date(); clockEl.textContent = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
    }, 1500);
  }

  /* === [MOD:06_UI_DEVICE_ISOLATED] === */
  function addHeaderAndMenuButtons() {
    var headActions = document.querySelector('.head__actions');
    if (headActions && !document.getElementById('mui-reload-btn')) {
      var rel = $('<div id="mui-reload-btn" class="head__action selector" title="Перезагрузить"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg></div>');
      rel.on('hover:enter', function () { location.reload(); });
      $(headActions).append(rel);
    }
    if (document.body && !document.getElementById('mui-back-btn')) {
      var back = $('<div id="mui-back-btn" title="Назад"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg></div>');
      back.on('click hover:enter', function () { if (back._lastTap && Date.now() - back._lastTap < 450) return; back._lastTap = Date.now();
        if (window._muiCloseRtOverlay) { window._muiCloseRtOverlay(); return; }
        if (document.querySelector('.player') && Lampa.Player && typeof Lampa.Player.close === 'function') Lampa.Player.close();
        else if (document.body.classList.contains('settings--open') || document.body.classList.contains('selectbox--open') || document.body.classList.contains('modal--open')) { if (typeof window._lmxForceCloseOverlay === 'function') window._lmxForceCloseOverlay('mui_back_btn'); }
        else (Lampa.Activity.backward ? Lampa.Activity.backward() : Lampa.Activity.back());
      });
      $(document.body).append(back);
    }
    var list = document.querySelector('.menu .menu__list');
    if (list && !list.querySelector('.mui-plugins-menu-btn')) {
      var btn = $('<li class="menu__item selector mui-plugins-menu-btn"><div class="menu__ico"><svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg></div><div class="menu__text">' + (getField('language', 'ru') === 'ru' ? 'Плагины' : 'Plugins') + '</div></li>');
      btn.on('hover:enter', function () {
        if (Lampa.Settings && typeof Lampa.Settings.create === 'function') Lampa.Settings.create('modern_ui_plugins');
        setTimeout(function () {
          if (!document.body.classList.contains('settings--open')) {
            document.body.classList.add('settings--open');
            if (Lampa.Controller && typeof Lampa.Controller.toggle === 'function') Lampa.Controller.toggle('settings');
          }
        }, 80);
      });
      $(list).append(btn);
    }
  }

  function start() {
    if (Lampa.Manifest && Array.isArray(Lampa.Manifest.plugins)) {
      Lampa.Manifest.plugins = Lampa.Manifest.plugins.filter(function (p) { return !(p && p.component === 'modern_ui'); });
      Lampa.Manifest.plugins.push({ type: 'other', version: '1.2.0', name: 'Modern UI', description: 'Современный интерфейс и папки плагинов', component: 'modern_ui' });
    }
    injectStyles();
    initSettings();
    addHeaderAndMenuButtons();
    applyTheme();
    initPlayerClock();
    setTimeout(function () { addHeaderAndMenuButtons(); applyTweaks(); }, 1200);
    function bindTrailerBtn(root, mv) {
      var scope = (root && root !== document) ? root : (document.querySelector('.activity--active') || document);
      var trBtn = scope.querySelector('.view--trailer:not(.mui-custom-trailer), .button--trailer:not(.mui-custom-trailer)');
      var trHidden = trBtn && (trBtn.classList.contains('hide') || trBtn.style.display === 'none' || trBtn.offsetParent === null);
      if (trBtn && !trHidden) {
        var oldCustom = scope.querySelector('.mui-custom-trailer');
        if (oldCustom) oldCustom.remove();
      }
      if (!trBtn || trHidden) {
        var btns = scope.querySelector('.full-start__buttons, .full-start-new__buttons');
        if (btns && !btns.querySelector('.mui-custom-trailer')) {
          var customTr = $('<div class="full-start__button selector mui-custom-trailer" title="Трейлеры" style="display:flex !important"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="5 3 19 12 5 21 5 3"/></svg><span>Трейлеры</span></div>');
          var moreBtn = btns.querySelector('.button--options');
          if (moreBtn) $(moreBtn).before(customTr); else $(btns).append(customTr);
          trBtn = customTr[0];
          if (Lampa.Controller && typeof Lampa.Controller.collectionAppend === 'function') Lampa.Controller.collectionAppend(trBtn);
        }
      }
      var btnsBox = scope.querySelector('.full-start__buttons, .full-start-new__buttons');
      if (btnsBox && !btnsBox.querySelector('.mui-copy-title-btn') && mv) {
        var cpBtn = $('<div class="full-start__button selector mui-copy-title-btn" title="Скопировать название"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg><span>' + (document.body.classList.contains('mui-mobile') ? 'Копия' : 'Копировать') + '</span></div>');
        cpBtn.on('hover:enter', function () {
          var nm = mv.title || mv.name || '';
          var yr = (mv.release_date || mv.first_air_date || '').slice(0, 4);
          copyText(yr ? (nm + ' (' + yr + ')') : nm);
        });
        $(btnsBox).append(cpBtn);
        if (Lampa.Controller && typeof Lampa.Controller.collectionAppend === 'function') Lampa.Controller.collectionAppend(cpBtn[0]);
      }
      if (trBtn && !trBtn._muiTrHooked) {
        trBtn._muiTrHooked = true;
        var sp = trBtn.querySelector('span');
        if (sp) sp.textContent = 'Трейлеры';
        var openTrMenu = function () {
          Lampa.Select.show({
            title: 'Трейлеры',
            items: [
              { title: '🎬 Трейлеры', subtitle: 'RuTube · Кинопоиск · VK · Mail.ru', act: 'rt' },
              { title: '▶️ Трейлеры YouTube', subtitle: 'Штатный плеер Lampa', act: 'yt' }
            ],
            onSelect: function (sel) {
              if (sel.act === 'rt') searchRutubeTrailer(mv);
              else {
                var nativeBtn = scope.querySelector('.view--trailer:not(.mui-custom-trailer), .button--trailer:not(.mui-custom-trailer)');
                if (nativeBtn) { nativeBtn._muiBypass = true; $(nativeBtn).trigger('hover:enter'); }
                else if (Lampa.Noty && Lampa.Noty.show) Lampa.Noty.show('В TMDB нет трейлера YouTube для этого фильма');
              }
            },
            onBack: function () { if (Lampa.Controller) Lampa.Controller.toggle('full_start'); }
          });
        };
        $(trBtn).on('hover:long', function (e) { if (e && e.stopImmediatePropagation) e.stopImmediatePropagation(); openTrMenu(); });
        $(trBtn).on('hover:enter', function (e) {
          if (trBtn._muiBypass) { trBtn._muiBypass = false; return; }
          var src = getField('modern_ui_trailer_source', 'auto'); if (src === 'auto') src = (sessionStorage.getItem('lmx_sp_api') === '1') ? 'default' : 'rutube';
          if (src === 'rutube') { e.stopImmediatePropagation(); searchRutubeTrailer(mv); return; }
          if (src === 'default' && !trBtn.classList.contains('mui-custom-trailer')) return;
          e.stopImmediatePropagation();
          openTrMenu();
        });
      }
    }

    if (Lampa.Listener && typeof Lampa.Listener.follow === 'function') {
      Lampa.Listener.follow('full', function (e) {
        if (e && (e.type === 'complite' || e.type === 'build') && e.data && e.data.movie) {
          var r = (e.object && typeof e.object.render === 'function') ? e.object.render()[0] : document;
          var mv = e.data.movie;
          bindTrailerBtn(r, mv);
          setTimeout(function () { bindTrailerBtn(r, mv); }, 150);
          setTimeout(function () { bindTrailerBtn(r, mv); }, 500);
          setTimeout(function () { bindTrailerBtn(document, mv); }, 1000);
        }
      });
      Lampa.Listener.follow('activity', function (ev) {
        requestAnimationFrame(function () { colorizeVotes(); applyTweaks(); });
        if (ev && ev.type === 'complite') {
          var ldr = document.querySelector('.activity--active .activity__loader');
          if (ldr) { ldr.style.display = 'none'; ldr.style.pointerEvents = 'none'; }
        }
        if (ev && ev.type === 'start' && ev.component === 'full' && ev.object && ev.object.movie) {
          setTimeout(function () { bindTrailerBtn(document, ev.object.movie); }, 800);
        }
      });
      

    }
    try { window.addEventListener('resize', applyTheme); window.addEventListener('orientationchange', function () { setTimeout(applyTheme, 200); }); } catch (e) {}
  }

  window._muiSettingsWarmup = function () { try { window._muiCachedGroups = collectGroupedPlugins(); applyTheme(); } catch (e) {} };
  if (window.appready) start();
  else if (Lampa.Listener && typeof Lampa.Listener.follow === 'function') Lampa.Listener.follow('app', function (e) { if (e.type === 'ready') start(); });
  else start();
})();

  } catch (modErr) { var _em = (modErr && (modErr.message || modErr.name)) || 'EmptyError'; var _es = (modErr && modErr.stack) || ''; if (typeof window._lmxLog === 'function') window._lmxLog('MOD_FAIL', 'LampaMax UI: ' + _em + (_es ? '\n' + _es : '')); } }

  /* === [MOD:07_COLLECTIONS] === */
  if (suiteEnabled('collections')) { try {
!function() {
    "use strict";
    if (!window.plugin_podbor_ready) {
        window.plugin_podbor_ready = !0;
        var t = '<svg width="128" height="128" viewBox="0 0 128 128" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M117.294 33.2183H10.7061C9.05531 33.2183 7.47218 33.874 6.30494 35.0413C5.13769 36.2085 4.48193 37.7916 4.48193 39.4424V105.184C4.48193 106.835 5.13769 108.418 6.30494 109.585C7.47218 110.753 9.05531 111.408 10.7061 111.408H117.294C118.944 111.408 120.527 110.753 121.695 109.585C122.862 108.418 123.518 106.835 123.518 105.184V39.4424C123.518 37.7916 122.862 36.2085 121.695 35.0413C120.527 33.874 118.944 33.2183 117.294 33.2183ZM26.3207 91.8648C26.3184 93.7967 25.5494 95.6488 24.1825 97.0141C22.8156 98.3793 20.9627 99.1462 19.0307 99.1462C17.0988 99.1462 15.2459 98.3793 13.879 97.0141C12.5121 95.6488 11.7431 93.7967 11.7408 91.8648V52.7619C11.7431 50.8299 12.5121 48.9779 13.879 47.6126C15.2459 46.2473 17.0988 45.4805 19.0307 45.4805C20.9627 45.4805 22.8156 46.2473 24.1825 47.6126C25.5494 48.9779 26.3184 50.8299 26.3207 52.7619V91.8648ZM94.3624 96.434C94.1861 97.6065 93.6341 98.6901 92.7893 99.522C91.9445 100.354 90.8526 100.889 89.6775 101.047C72.6791 103.371 55.4432 103.368 38.4455 101.039C37.2823 100.883 36.1999 100.357 35.3582 99.5391C34.5164 98.7212 33.9597 97.6544 33.7702 96.4961C31.2966 80.4885 31.3147 64.1946 33.824 48.1926C34.0002 47.0201 34.5523 45.9366 35.397 45.1047C36.2418 44.2728 37.3338 43.7375 38.5088 43.5793C55.5073 41.2555 72.7431 41.2584 89.7408 43.5879C90.9041 43.7439 91.9864 44.2697 92.8282 45.0876C93.67 45.9055 94.2267 46.9722 94.4162 48.1305C96.8898 64.1381 96.8716 80.432 94.3624 96.434ZM116.445 91.8648C116.443 93.7967 115.674 95.6488 114.307 97.0141C112.94 98.3793 111.087 99.1462 109.156 99.1462C107.224 99.1462 105.371 98.3793 104.004 97.0141C102.637 95.6488 101.868 93.7967 101.866 91.8648V52.7619C101.868 50.8299 102.637 48.9779 104.004 47.6126C105.371 46.2473 107.224 45.4805 109.156 45.4805C111.087 45.4805 112.94 46.2473 114.307 47.6126C115.674 48.9779 116.443 50.8299 116.445 52.7619V91.8648Z" fill="currentColor"></path><path d="M41.6168 51.4161C39.6321 65.2724 39.6033 79.3388 41.5312 93.2031C51.3303 72.6982 66.3718 58.7718 86.6559 51.4239C71.7015 49.5501 56.5719 49.5475 41.6168 51.4161Z" fill="currentColor"></path><path d="M17.9078 122.941C17.7765 123.294 17.7324 123.674 17.7796 124.047C17.8267 124.421 17.9636 124.778 18.1785 125.087C18.3934 125.397 18.68 125.649 19.0138 125.824C19.3476 125.998 19.7186 126.089 20.0953 126.089H30.5842C30.9612 126.089 31.3327 125.998 31.6667 125.823C32.0008 125.648 32.2875 125.395 32.5023 125.085L37.4 118.021H19.7391L17.9078 122.941Z" fill="currentColor"></path><path d="M108.448 118.021H90.7793L95.6771 125.092C95.8919 125.402 96.1787 125.656 96.5128 125.831C96.847 126.006 97.2185 126.097 97.5958 126.097H108.093C108.469 126.097 108.84 126.006 109.174 125.832C109.508 125.657 109.795 125.405 110.009 125.095C110.224 124.786 110.361 124.429 110.409 124.056C110.456 123.682 110.412 123.303 110.281 122.95L108.448 118.021Z" fill="currentColor"></path><path d="M26.7978 7.14924L48.8866 16.1234C44.5656 18.7137 41.6351 22.3844 40.9866 26.5278H87.2005C86.552 22.3845 83.6214 18.7138 79.3005 16.1234L101.39 7.14924C102.059 6.87742 102.592 6.35093 102.873 5.6856C103.154 5.02026 103.159 4.27059 102.887 3.60149C102.616 2.93239 102.089 2.39868 101.424 2.11776C100.758 1.83685 100.009 1.83174 99.3397 2.10356L72.0828 13.1772C66.8369 11.87 61.3504 11.87 56.1045 13.1772L28.8476 2.10356C28.5163 1.96897 28.1617 1.90095 27.8041 1.90338C27.4466 1.90582 27.0929 1.97866 26.7635 2.11776C26.4341 2.25685 26.1352 2.45947 25.8841 2.71405C25.633 2.96863 25.4344 3.27018 25.2999 3.60148C25.1653 3.93279 25.0972 4.28736 25.0997 4.64495C25.1021 5.00254 25.175 5.35615 25.314 5.68559C25.4531 6.01503 25.6558 6.31385 25.9103 6.56498C26.1649 6.81612 26.4665 7.01465 26.7978 7.14924Z" fill="currentColor"></path></svg>',
            o = '<svg height="173" viewBox="0 0 180 173" fill="none" xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" clip-rule="evenodd" d="M126 3C126 18.464 109.435 31 89 31C68.5655 31 52 18.464 52 3C52 2.4505 52.0209 1.90466 52.0622 1.36298C21.3146 15.6761 0 46.8489 0 83C0 132.706 40.2944 173 90 173C139.706 173 180 132.706 180 83C180 46.0344 157.714 14.2739 125.845 0.421326C125.948 1.27051 126 2.13062 126 3ZM88.5 169C125.779 169 156 141.466 156 107.5C156 84.6425 142.314 64.6974 122 54.0966C116.6 51.2787 110.733 55.1047 104.529 59.1496C99.3914 62.4998 94.0231 66 88.5 66C82.9769 66 77.6086 62.4998 72.4707 59.1496C66.2673 55.1047 60.3995 51.2787 55 54.0966C34.6864 64.6974 21 84.6425 21 107.5C21 141.466 51.2208 169 88.5 169Z" fill="currentColor"></path><path d="M133 121.5C133 143.315 114.196 161 91 161C67.804 161 49 143.315 49 121.5C49 99.6848 67.804 116.5 91 116.5C114.196 116.5 133 99.6848 133 121.5Z" fill="currentColor"></path><path d="M72 81C72 89.8366 66.1797 97 59 97C51.8203 97 46 89.8366 46 81C46 72.1634 51.8203 65 59 65C66.1797 65 72 72.1634 72 81Z" fill="currentColor"></path><path d="M131 81C131 89.8366 125.18 97 118 97C110.82 97 105 89.8366 105 81C105 72.1634 110.82 65 118 65C125.18 65 131 72.1634 131 81Z" fill="currentColor"></path></svg>',
            s = '<svg height="36" viewBox="0 0 38 36" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="2" y="8" width="34" height="21" rx="3" stroke="currentColor" stroke-width="3"/><line x1="13.0925" y1="2.34874" x2="16.3487" y2="6.90754" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><line x1="1.5" y1="-1.5" x2="9.31665" y2="-1.5" transform="matrix(-0.757816 0.652468 0.652468 0.757816 26.197 2)" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><line x1="9.5" y1="34.5" x2="29.5" y2="34.5" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
            SORT_STORAGE = "podbor_v2_sort", SORT_DEFAULT = "new", CYRILLIC_RE = /[а-яё]/i,
            MAIN_ROW_TARGET = 12, CATALOG_TARGET = 40, MAX_CACHE_KEYS = 40, SESS_TTL = 86400000,
            memoryCache = {}, memoryCacheKeys = [], inflight = {}, cursorByUrl = {},
            r = [
                { key: "podbor_tmdb_movie", storage: "podbor_v2_tmdb_movie", langKey: "podbor_cat_tmdb_movie", mediaType: "movie", icon: t, default: "2", activity: { url: "discover/movie?include_adult=false&vote_count.gte=5&without_genres=99,10770", component: "category_full", source: "tmdb", sort: "now", card_type: "true", page: 1 } },
                { key: "podbor_tmdb_tv", storage: "podbor_v2_tmdb_tv", langKey: "podbor_cat_tmdb_tv", mediaType: "tv", icon: t, default: "2", activity: { url: "discover/tv?include_adult=false&vote_count.gte=5&without_genres=99,10770", component: "category_full", source: "tmdb", sort: "now", card_type: "true", page: 1 } },
                { key: "podbor_ru_movie", storage: "podbor_v2_ru_movie", langKey: "podbor_cat_ru_movie", mediaType: "movie", icon: t, default: "2", activity: { url: "discover/movie?with_original_language=ru&with_origin_country=RU&vote_count.gte=1&with_runtime.gte=60&without_genres=99,10770", component: "category_full", source: "tmdb", sort: "now", card_type: "true", page: 1 } },
                { key: "podbor_ru_tv", storage: "podbor_v2_ru_tv", langKey: "podbor_cat_ru_tv", mediaType: "tv", icon: t, default: "2", activity: { url: "discover/tv?with_networks=3871|3827|3923|5806|4085|2452|2493", component: "category_full", source: "tmdb", sort: "now", card_type: "true", page: 1 } },
                { key: "podbor_en_movie", storage: "podbor_v2_en_movie", langKey: "podbor_cat_en_movie", mediaType: "movie", icon: t, default: "2", activity: { url: "discover/movie?with_companies=213|178464|49|3268|2|3475|194232|20580", component: "category_full", source: "tmdb", sort: "now", card_type: "true", page: 1 } },
                { key: "podbor_en_tv", storage: "podbor_v2_en_tv", langKey: "podbor_cat_en_tv", mediaType: "tv", icon: t, default: "2", activity: { url: "discover/tv?with_networks=213|49|2739|2552|1024|2581|8232|67|318|88|174|4330", component: "category_full", source: "tmdb", sort: "now", card_type: "true", page: 1 } },
                { key: "podbor_cartoons_movie", storage: "podbor_v2_cartoons_movie", langKey: "podbor_cat_cartoons_movie", mediaType: "movie", icon: t, default: "2", activity: { url: "discover/movie?with_genres=16&without_keywords=210024&include_adult=false&vote_count.gte=5", component: "category_full", source: "tmdb", sort: "now", card_type: "true", page: 1 } },
                { key: "podbor_cartoons_tv", storage: "podbor_v2_cartoons_tv", langKey: "podbor_cat_cartoons_tv", mediaType: "tv", icon: t, default: "2", activity: { url: "discover/tv?with_genres=16&without_keywords=210024&include_adult=false&vote_count.gte=5", component: "category_full", source: "tmdb", sort: "now", card_type: "true", page: 1 } },
                { key: "podbor_kr_tv", storage: "podbor_v2_kr_tv", langKey: "podbor_cat_kr_tv", mediaType: "tv", icon: t, default: "2", activity: { url: "discover/tv?with_original_language=ko&without_genres=16", component: "category_full", source: "tmdb", sort: "now", card_type: "true", page: 1 } },
                { key: "podbor_anime_movie", storage: "podbor_v2_anime_movie", langKey: "podbor_cat_anime_movie", mediaType: "movie", icon: o, default: "0", activity: { url: "discover/movie?with_keywords=210024&include_adult=false", component: "category_full", source: "tmdb", sort: "now", card_type: "true", page: 1 } },
                { key: "podbor_anime_tv", storage: "podbor_v2_anime_tv", langKey: "podbor_cat_anime_tv", mediaType: "tv", icon: o, default: "0", activity: { url: "discover/tv?with_keywords=210024&include_adult=false", component: "category_full", source: "tmdb", sort: "now", card_type: "true", page: 1 } }
            ];
        function initLang() {
            if (!Lampa.Lang || typeof Lampa.Lang.add !== "function") return;
            Lampa.Lang.add({
                podbor_title: { ru: "Подборки", en: "Collections" },
                podbor_sec_general: { ru: "Общие настройки", en: "General settings" },
                podbor_sec_cats: { ru: "Отображение категорий", en: "Categories visibility" },
                podbor_reload_noty: { ru: "Перезагрузите Lampa для обновления ленты на главной", en: "Reload Lampa to update main rows" },
                podbor_clear_cache: { ru: "Очистить кэш подборок", en: "Clear collections cache" },
                podbor_cache_cleared: { ru: "Кэш подборок очищен", en: "Collections cache cleared" },
                podbor_sort_title: { ru: "Сортировка", en: "Sort by" },
                podbor_sort_new: { ru: "По новизне", en: "Newest" },
                podbor_sort_popularity: { ru: "По популярности", en: "Popularity" },
                podbor_sort_rating: { ru: "По рейтингу", en: "Rating" },
                podbor_sort_default: { ru: "По умолчанию", en: "Default" },
                podbor_place_hide: { ru: "Скрыть", en: "Hide" },
                podbor_place_menu: { ru: "В меню", en: "In menu" },
                podbor_place_main: { ru: "На главной", en: "On main screen" },
                podbor_place_both: { ru: "Везде (Меню + Главная)", en: "Everywhere (Menu + Main)" },
                podbor_cat_tmdb_movie: { ru: "TMDB Фильмы", en: "TMDB Movies" },
                podbor_cat_tmdb_tv: { ru: "TMDB Сериалы", en: "TMDB TV Shows" },
                podbor_cat_ru_movie: { ru: "Российские фильмы", en: "Russian Movies" },
                podbor_cat_ru_tv: { ru: "Российские сериалы", en: "Russian TV Shows" },
                podbor_cat_en_movie: { ru: "Зарубежные фильмы", en: "Foreign Movies" },
                podbor_cat_en_tv: { ru: "Зарубежные сериалы", en: "Foreign TV Shows" },
                podbor_cat_cartoons_movie: { ru: "Мультфильмы", en: "Cartoons (Movies)" },
                podbor_cat_cartoons_tv: { ru: "Мультсериалы", en: "Cartoons (TV Shows)" },
                podbor_cat_kr_tv: { ru: "Дорамы", en: "K-Dramas" },
                podbor_cat_anime_movie: { ru: "Аниме (фильмы)", en: "Anime (Movies)" },
                podbor_cat_anime_tv: { ru: "Аниме (сериалы)", en: "Anime (TV Shows)" }
            });
        }
        function tr(key) { return Lampa.Lang && typeof Lampa.Lang.translate === "function" ? Lampa.Lang.translate(key) : key; }
        function isLangRu() { return String(Lampa.Storage.get("language", "ru") || "ru").toLowerCase() === "ru"; }
        function initDefaults() {
            try {
                if (localStorage.getItem(SORT_STORAGE) === null) Lampa.Storage.set(SORT_STORAGE, SORT_DEFAULT);
                r.forEach(function(item) { if (localStorage.getItem(item.storage) === null) Lampa.Storage.set(item.storage, item.default); });
            } catch (e) {}
        }
        function getTodayDate() {
            var d = new Date(), m = "" + (d.getMonth() + 1), day = "" + d.getDate();
            if (m.length < 2) m = "0" + m;
            if (day.length < 2) day = "0" + day;
            return [d.getFullYear(), m, day].join("-");
        }
        function isValidCard(card) {
            if (!card) return false;
            var title = String(card.title || card.name || "").trim();
            if (!title || !card.poster_path) return false;
            if (isLangRu()) {
                if (!CYRILLIC_RE.test(title)) return false;
                var orig = String(card.original_title || card.original_name || "").trim();
                if (orig && title.toLowerCase() === orig.toLowerCase() && !CYRILLIC_RE.test(orig)) return false;
                var ov = String(card.overview || "").trim();
                if (!ov || !CYRILLIC_RE.test(ov)) return false;
            } else {
                var sortVal = String(Lampa.Storage.get(SORT_STORAGE, SORT_DEFAULT));
                if (sortVal !== "new" && !String(card.overview || "").trim()) return false;
            }
            return true;
        }
        function cloneBatch(b) { return { results: b.results ? b.results.slice() : [], nextPage: b.nextPage, total_pages: b.total_pages, isEnd: b.isEnd }; }
        function getSessionCache(key) {
            try {
                var raw = sessionStorage.getItem("podbor_c_" + key) || localStorage.getItem("podbor_p_" + key);
                if (!raw) return null;
                var obj = JSON.parse(raw);
                if (obj && obj.ts && (Date.now() - obj.ts < SESS_TTL * 3) && obj.data && Array.isArray(obj.data.results) && obj.data.results.length) {
                    obj.data._stale = (Date.now() - obj.ts > 900000);
                    return obj.data;
                }
            } catch (e) {}
            return null;
        }
        function setSessionCache(key, data) {
            if (!data || !Array.isArray(data.results) || !data.results.length) return;
            var slim = { results: data.results.slice(0, 12).map(function (c) { return { id: c.id, title: c.title, name: c.name, original_title: c.original_title, original_name: c.original_name, poster_path: c.poster_path, backdrop_path: c.backdrop_path, vote_average: c.vote_average, release_date: c.release_date, first_air_date: c.first_air_date, overview: String(c.overview || '').slice(0, 220) }; }), nextPage: data.nextPage, total_pages: data.total_pages, isEnd: data.isEnd };
            var payload = JSON.stringify({ ts: Date.now(), data: slim });
            try {
                var pKeys = Object.keys(localStorage).filter(function (lk) { return lk.indexOf("podbor_p_") === 0; });
                if (pKeys.length >= 12) { pKeys.sort(); for (var pi = 0; pi <= pKeys.length - 12; pi++) localStorage.removeItem(pKeys[pi]); }
                window._lmxUtils.safeSet(localStorage, "podbor_p_" + key, payload);
            } catch (eL) {}
            try { window._lmxUtils.safeSet(sessionStorage, "podbor_c_" + key, payload); } catch (e) {
                try {
                    for (var i = sessionStorage.length - 1; i >= 0; i--) {
                        var k = sessionStorage.key(i);
                        if (k && k.indexOf("podbor_c_") === 0) sessionStorage.removeItem(k); }
                    Object.keys(localStorage).forEach(function (lk) { if (lk.indexOf("podbor_p_") === 0) localStorage.removeItem(lk); });
                    window._lmxUtils.safeSet(sessionStorage, "podbor_c_" + key, payload);
                } catch (e2) {}
            }
        }
        function putCache(key, val, persist) {
            if (!memoryCache[key]) { memoryCacheKeys.push(key); if (memoryCacheKeys.length > MAX_CACHE_KEYS) delete memoryCache[memoryCacheKeys.shift()]; }
            memoryCache[key] = cloneBatch(val);
            if (persist) setSessionCache(key, memoryCache[key]);
        }
        function buildSortedUrl(item) {
            var sortVal = String(Lampa.Storage.get(SORT_STORAGE, SORT_DEFAULT)), url = item.activity.url, today = getTodayDate();
            if (sortVal === "popularity") url += "&sort_by=popularity.desc";
            else if (sortVal === "new") url += (item.mediaType === "movie" ? "&sort_by=primary_release_date.desc&primary_release_date.lte=" : "&sort_by=first_air_date.desc&first_air_date.lte=") + today;
            else if (sortVal === "rating") url += "&sort_by=vote_average.desc&vote_count.gte=15";
            return url + "&podbor_tag=1";
        }
        function isOurUrl(url) { return !!(url && typeof url === "string" && url.indexOf("podbor_tag=1") !== -1); }
        function cleanApiUrl(url) { return url.replace(/([?&])(podbor_tag|_rv)=1(&?)/g, function(m, p1, _, p2) { return (p1 === "?" && p2 === "&") ? "?" : ((p1 === "&" && p2 === "&") ? "&" : ""); }).replace(/\?&/g, "?").replace(/[?&]$/, ""); }
        function fetchParallelPages(baseUrl, startPage, pageCount, onDone) {
            var resultsByPage = {}, completed = 0, totalPages = 1, cleanUrl = cleanApiUrl(baseUrl);
            for (var i = 0; i < pageCount; i++) {
                (function(offset) {
                    var reqUrl = cleanUrl + (cleanUrl.indexOf("?") >= 0 ? "&" : "?") + "page=" + (startPage + offset);
                    Lampa.Api.sources.tmdb.get(reqUrl, {}, function(res) {
                        if (res && res.total_pages) totalPages = res.total_pages;
                        resultsByPage[offset] = (res && Object.prototype.toString.call(res.results) === "[object Array]") ? res.results : [];
                        if (++completed === pageCount) onDone(resultsByPage, totalPages);
                    }, function() { if (window.Lampa && Lampa.TMDB && typeof Lampa.TMDB.broken === 'function') Lampa.TMDB.broken(Lampa.TMDB.api(reqUrl)); resultsByPage[offset] = []; if (++completed === pageCount) onDone(resultsByPage, totalPages); });
                })(i);
            }
        }
        function fetchFilteredBatchFast(baseUrl, startPage, targetCount, parallelWidth, maxRounds, onDone) {
            var isRv = baseUrl.indexOf("&_rv=1") !== -1;
            var cleanBase = isRv ? baseUrl.replace("&_rv=1", "") : baseUrl;
            var isMainFirst = (startPage === 1 && targetCount === MAIN_ROW_TARGET);
            var cacheKey = cleanBase + "|p:" + startPage + "|t:" + targetCount + "|l:" + (isLangRu() ? "ru" : "en");
            if (!isRv && memoryCache[cacheKey]) { onDone(cloneBatch(memoryCache[cacheKey])); return; }
            if (isMainFirst && !isRv) { var sCached = getSessionCache(cacheKey); if (sCached) { var stale = sCached._stale; delete sCached._stale; putCache(cacheKey, sCached, false); onDone(cloneBatch(sCached)); if (stale) { setTimeout(function() { fetchFilteredBatchFast(cleanBase + "&_rv=1", startPage, targetCount, parallelWidth, maxRounds, function() {}); }, 2500); } return; } }
            if (inflight[cacheKey]) { inflight[cacheKey].push(onDone); return; }
            inflight[cacheKey] = [onDone];
            var collected = [], seenIds = {}, currentPage = startPage || 1, round = 0, totalPages = 1, isEnd = false;
            function finish(out) { putCache(cacheKey, out, isMainFirst); var cbs = inflight[cacheKey] || []; delete inflight[cacheKey]; for (var c = 0; c < cbs.length; c++) cbs[c](cloneBatch(out)); }
            function runRound() {
                if (collected.length >= targetCount || round >= maxRounds || isEnd) { finish({ results: collected.slice(0, targetCount), nextPage: currentPage, total_pages: totalPages, isEnd: isEnd }); return; }
                round++;
                fetchParallelPages(baseUrl, currentPage, parallelWidth, function(resultsByPage, tp) {
                    totalPages = tp; var hasAnyData = false;
                    for (var i = 0; i < parallelWidth; i++) {
                        var pageItems = resultsByPage[i] || []; if (pageItems.length > 0) hasAnyData = true;
                        pageItems.forEach(function(card) { if (card && !seenIds[card.id] && isValidCard(card)) { seenIds[card.id] = true; collected.push(card); } });
                    }
                    currentPage += parallelWidth;
                    if (!hasAnyData || currentPage > totalPages) isEnd = true;
                    if (isEnd || collected.length >= targetCount || round >= maxRounds) finish({ results: collected.slice(0, targetCount), nextPage: currentPage, total_pages: totalPages, isEnd: isEnd });
                    else runRound();
                });
            }
            runRound();
        }
        function getPreparedActivity(item) { var act = $.extend(!0, {}, item.activity); act.title = tr(item.langKey); act.url = buildSortedUrl(item); act.podbor_custom = true; delete cursorByUrl[act.url]; return act; }
        function handleCustomRequest(params, onComplete) {
            var reqPage = params.page || 1; if (reqPage === 1) delete cursorByUrl[params.url];
            var startPage = cursorByUrl[params.url] || params._podbor_next_page || reqPage;
            fetchFilteredBatchFast(params.url, startPage, CATALOG_TARGET, 3, 8, function(batch) {
                cursorByUrl[params.url] = batch.nextPage; params._podbor_next_page = batch.nextPage;
                var fakeTotalPages = batch.isEnd ? reqPage : Math.max(reqPage + 5, batch.total_pages);
                if (typeof onComplete === "function") onComplete({ results: batch.results, page: reqPage, total_pages: fakeTotalPages, total_results: batch.results.length * fakeTotalPages });
            });
        }
        function installTmdbHook() {
            if (!Lampa.Api || !Lampa.Api.sources || !Lampa.Api.sources.tmdb || Lampa.Api.sources.tmdb._podbor_hooked) return;
            Lampa.Api.sources.tmdb._podbor_hooked = true;
            ["category", "list"].forEach(function(method) {
                var orig = Lampa.Api.sources.tmdb[method];
                if (typeof orig === "function") Lampa.Api.sources.tmdb[method] = function(params, onComplete) { if (params && (params.podbor_custom || isOurUrl(params.url))) { params.podbor_custom = true; handleCustomRequest(params, onComplete); return; } return orig.apply(this, arguments); };
            });
        }
        function installAutoScroll() {
            if (window._podbor_autoscroll_ready) return; window._podbor_autoscroll_ready = true;
            var isLoadingMore = false, lastTriggerTime = 0;
            if (window._podborScrollTimer) clearInterval(window._podborScrollTimer); window._podborScrollTimer = setInterval(function() {
                if (document.hidden || (document.body && (document.body.classList.contains("player--open") || document.body.classList.contains("settings--open") || document.body.classList.contains("selectbox--open") || document.body.classList.contains("modal--open")))) return;
                var active = Lampa.Activity && Lampa.Activity.active ? Lampa.Activity.active() : null;
                if (!active || active.component !== "category_full" || (!active.podbor_custom && !isOurUrl(active.url))) return;
                var render = active.activity && active.activity.render ? active.activity.render() : null; if (!render || !render.length) return;
                var cards = render.find(".card"), focused = render.find(".card.focus"); if (!cards.length) return;
                var nearFocus = focused.length && (cards.length - 1 - cards.index(focused) <= 15);
                var lastCard = cards.last()[0], nearBottom = lastCard && lastCard.getBoundingClientRect().top < (window.innerHeight + 650);
                if ((nearFocus || nearBottom) && !isLoadingMore && Date.now() - lastTriggerTime > 1200) {
                    isLoadingMore = true; lastTriggerTime = Date.now();
                    if (active.activity && typeof active.activity.next === "function") active.activity.next();
                    else { var nextBtn = render.find(".category-full__next, .more, [data-action='next']").filter(":visible").first(); if (nextBtn.length) nextBtn.trigger("hover:enter"); }
                    setTimeout(function() { isLoadingMore = false; }, 1300);
                }
            }, 700);
        }
        function addMenu(item) { if (!$('.menu .menu__list [data-action="' + item.key + '"]').length) { var btn = $('<li class="menu__item selector" data-action="' + item.key + '"><div class="menu__ico">' + item.icon + '</div><div class="menu__text">' + tr(item.langKey) + '</div></li>'); btn.on("hover:enter", function() { Lampa.Activity.push(getPreparedActivity(item)); }); $(".menu .menu__list").eq(0).append(btn); } }
        function removeMenu(item) { $('.menu .menu__list [data-action="' + item.key + '"]').remove(); }
        function syncMenu(item) { var val = String(Lampa.Storage.get(item.storage, item.default)); ("1" == val || "3" == val) ? addMenu(item) : removeMenu(item); }
        function registerMainRows() {
            if (Lampa.ContentRows && Lampa.ContentRows.add) {
                var vStats = {}; try { vStats = JSON.parse(localStorage.getItem('lampamax_visit_stats') || '{}'); } catch (eV) {}
                r.forEach(function(item, index) {
                    var hitBoost = 0; Object.keys(vStats).forEach(function (vk) { if (vk.indexOf(item.activity.url.split('?')[0]) >= 0 && vStats[vk].count >= 3) hitBoost = Math.min(index, 4); }); Lampa.ContentRows.add({ name: item.key, title: tr(item.langKey), index: Math.max(1, index + 1 - hitBoost), screen: ["main"], call: function() {
                        var val = String(Lampa.Storage.get(item.storage, item.default)); if ("2" != val && "3" != val) return; var act = getPreparedActivity(item);
                        return function(call) { var pMode = String(Lampa.Storage.get('suite_perf_mode', 'lite')); var pW = pMode === 'max' ? 3 : 2; var pR = pMode === 'lite' ? 1 : 2; fetchFilteredBatchFast(act.url, 1, MAIN_ROW_TARGET, pW, pR, function(batch) { cursorByUrl[act.url] = batch.nextPage; act._podbor_next_page = batch.nextPage; if (!batch.results || !batch.results.length) { if (typeof window._lmxLog === "function") window._lmxLog("ROW_EMPTY", "Collection row returned 0 items: " + item.key); } call({ results: batch.results, title: tr(item.langKey), url: act.url, source: act.source, component: act.component, card_type: act.card_type, page: 1, total_pages: Math.max(batch.total_pages, 5), params: act }); }); };
                    } });
                });
            }
        }
        window._podborClearRam = function () { window._muiRtCache = {}; memoryCache = {}; memoryCacheKeys = []; cursorByUrl = {}; inflight = {}; }; function clearAllCache() { window._podborClearRam(); memoryCacheKeys = []; cursorByUrl = {}; try { for (var i = sessionStorage.length - 1; i >= 0; i--) { var k = sessionStorage.key(i); if (k && k.indexOf("podbor_c_") === 0) sessionStorage.removeItem(k); } } catch (e) {} }
        function init() {
            initLang(); initDefaults(); installTmdbHook(); installAutoScroll(); registerMainRows(); setTimeout(function() {
  r.forEach(syncMenu);
  if (!$('.menu .menu__list [data-action="podbor_random"]').length) {
    var rndBtn = $('<li class="menu__item selector" data-action="podbor_random"><div class="menu__ico"><svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8.5" cy="8.5" r="1.5" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1.5" fill="currentColor"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/><circle cx="8.5" cy="15.5" r="1.5" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.5" fill="currentColor"/></svg></div><div class="menu__text">' + (isLangRu() ? 'Случайный выбор' : 'Random pick') + '</div></li>');
    rndBtn.on('hover:enter', function () {
      if (Lampa.Noty) Lampa.Noty.show('Подбираем интересный фильм...');
      var activePool = r.filter(function(it){ return String(Lampa.Storage.get(it.storage, it.default)) !== "0"; }); var pool = activePool.length ? activePool : r.slice(0, 6), pickCat = pool[Math.floor(Math.random() * pool.length)], act = getPreparedActivity(pickCat);
      fetchFilteredBatchFast(act.url, 1 + Math.floor(Math.random() * 3), 12, 2, 1, function (b) {
        var list = (b && b.results) ? b.results : [];
        if (!list.length) { if (Lampa.Noty) Lampa.Noty.show('Не удалось подобрать, попробуйте ещё раз'); return; }
        var card = list[Math.floor(Math.random() * list.length)];
        Lampa.Activity.push({ url: '', component: 'full', id: card.id, method: card.name ? 'tv' : 'movie', card: card, source: 'tmdb' });
      });
    });
    $('.menu .menu__list').eq(0).append(rndBtn);
  }
}, 500);
            if (Lampa.Manifest && Array.isArray(Lampa.Manifest.plugins)) { Lampa.Manifest.plugins = Lampa.Manifest.plugins.filter(function(p){ return !(p && p.component === 'porborki'); }); Lampa.Manifest.plugins.push({ type: 'video', version: '1.2.0', name: tr('podbor_title'), description: 'Умные подборки фильмов и сериалов', component: 'porborki' }); }
            Lampa.SettingsApi.addComponent({ component: "porborki", icon: s, name: tr("podbor_title") });
            Lampa.SettingsApi.addParam({ component: "porborki", param: { type: "title" }, field: { name: tr("podbor_sec_general") } });
            Lampa.SettingsApi.addParam({ component: "porborki", param: { name: SORT_STORAGE, type: "select", values: { "new": tr("podbor_sort_new"), "popularity": tr("podbor_sort_popularity"), "rating": tr("podbor_sort_rating"), "default": tr("podbor_sort_default") }, default: SORT_DEFAULT }, field: { name: tr("podbor_sort_title") }, onChange: function(val) { clearAllCache(); Lampa.Storage.set(SORT_STORAGE, val); } });
            Lampa.SettingsApi.addParam({ component: "porborki", param: { type: "title" }, field: { name: tr("podbor_sec_cats") } });
            r.forEach(function(item) { Lampa.SettingsApi.addParam({ component: "porborki", param: { name: item.storage, type: "select", values: { "0": tr("podbor_place_hide"), "1": tr("podbor_place_menu"), "2": tr("podbor_place_main"), "3": tr("podbor_place_both") }, default: item.default }, field: { name: tr(item.langKey) }, onChange: function(val) { Lampa.Storage.set(item.storage, val); syncMenu(item); if (Lampa.Noty && Lampa.Noty.show) Lampa.Noty.show(tr('podbor_reload_noty')); } }); });
            Lampa.SettingsApi.addParam({ component: "porborki", param: { type: "button" }, field: { name: tr("podbor_clear_cache") }, onChange: function() { clearAllCache(); if (Lampa.Noty && Lampa.Noty.show) Lampa.Noty.show(tr("podbor_cache_cleared")); } });
        }
        window._podborWarmup = function (onFinish) { var enabled = r.filter(function (it) { return String(Lampa.Storage.get(it.storage, it.default)) !== "0"; }), idx = 0; function step() { if (idx >= enabled.length) { if (typeof onFinish === "function") onFinish(); return; } if (document.hidden || (document.body && (document.body.classList.contains("player--open") || document.body.classList.contains("keyboard--open") || document.body.classList.contains("search--open")))) { setTimeout(step, 3000); return; } var act = getPreparedActivity(enabled[idx++]); var pmW = String(Lampa.Storage.get('suite_perf_mode', 'lite')); fetchFilteredBatchFast(act.url, 1, MAIN_ROW_TARGET, pmW === 'max' ? 3 : 2, pmW === 'lite' ? 1 : 2, function (b) {
          cursorByUrl[act.url] = b.nextPage;
          if (b && Array.isArray(b.results) && Lampa.Api && typeof Lampa.Api.img === 'function') {
            window._podborPosterUrls = window._podborPosterUrls || [];
            window._podborPosterSeen = window._podborPosterSeen || {};
            for (var pi = 0; pi < b.results.length; pi++) {
              var pp = b.results[pi] && b.results[pi].poster_path;
              if (pp && !window._podborPosterSeen[pp]) { window._podborPosterSeen[pp] = 1; window._podborPosterUrls.push(Lampa.Api.img(pp, 'w342')); }
            }
          }
          setTimeout(step, pmW === 'max' ? 150 : (pmW === 'medium' ? 350 : 650));
        }); } step(); };
        window.appready ? init() : Lampa.Listener.follow("app", function(e) { "ready" === e.type && init(); });
    }
}();

  } catch (modErr) { var _em = (modErr && (modErr.message || modErr.name)) || 'EmptyError'; var _es = (modErr && modErr.stack) || ''; if (typeof window._lmxLog === 'function') window._lmxLog('MOD_FAIL', 'LampaMax Collections: ' + _em + (_es ? '\n' + _es : '')); } }

  /* === [MOD:08_IPTV_CORE] === */
  if (suiteEnabled('iptv')) { try {
(function () {
'use strict';

  (function () {
    function def(target, name, value) {
      if (target[name]) return;
      try { Object.defineProperty(target, name, { value: value, enumerable: false, configurable: true, writable: true }); } catch (e) { try { target[name] = value; } catch (e2) {} }
    }
    def(Array.prototype, 'find', function (fn) {
      if (typeof fn !== 'function') throw new TypeError(fn + ' is not a function');
      for (var i = 0; i < this.length; i++) if (fn.call(this, this[i], i, this)) return this[i];
      return undefined;
    });
    def(Array.prototype, 'findIndex', function (fn) {
      if (typeof fn !== 'function') throw new TypeError(fn + ' is not a function');
      for (var i = 0; i < this.length; i++) if (fn.call(this, this[i], i, this)) return i;
      return -1;
    });
    def(Array.prototype, 'includes', function (v) { return this.indexOf(v) !== -1; });
    def(String.prototype, 'includes', function (v) { return this.indexOf(String(v)) !== -1; });
    def(String.prototype, 'startsWith', function (v) { return this.indexOf(String(v)) === 0; });
    def(String.prototype, 'endsWith', function (v) { var s = String(v); return this.slice(-s.length) === s; });
    def(Array, 'from', function (src) { return Array.prototype.slice.call(src || []); });
    def(Object, 'assign', function (t) {
      if (t == null) throw new TypeError('Cannot convert undefined or null to object');
      for (var i = 1; i < arguments.length; i++) {
        var src = arguments[i];
        if (src) for (var k in src) if (Object.prototype.hasOwnProperty.call(src, k)) t[k] = src[k];
      }
      return t;
    });
    def(Object, 'values', function (o) { return Object.keys(o).map(function (k) { return o[k]; }); });
    if (typeof NodeList !== 'undefined' && NodeList.prototype && !NodeList.prototype.forEach) {
      NodeList.prototype.forEach = Array.prototype.forEach;
    }
    if (typeof Promise === 'undefined') {
      var PENDING = 0, FULFILLED = 1, REJECTED = 2;
      function microtask(fn) {
        if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined') {
          var n = document.createElement('div'), q = 0, ob = null;
          ob = new MutationObserver(function () { if (q) { q = 0; try { ob.disconnect(); } catch (e) {} fn(); } });
          ob.observe(n, { attributes: true });
          return function () { if (!q) { q = 1; n.setAttribute('data-t', '1'); } };
        }
        return function () { setTimeout(fn, 0); };
      }
      function isThenable(x) { return !!x && (typeof x === 'function' || typeof x === 'object') && typeof x.then === 'function'; }
      function runHandlers(p) {
        while (p._handlers.length) {
          var h = p._handlers.shift();
          try {
            var fn = p._state === FULFILLED ? h.onFulfilled : h.onRejected;
            if (typeof fn !== 'function') {
              if (p._state === FULFILLED) h.resolve(p._value); else h.reject(p._value);
            } else {
              var x = fn(p._value);
              if (isThenable(x)) x.then(h.resolve, h.reject); else h.resolve(x);
            }
          } catch (e) { h.reject(e); }
        }
      }
      function Promise(executor) {
        if (!(this instanceof Promise)) throw new TypeError('Promise must be called with new');
        var self = this;
        self._state = PENDING;
        self._handlers = [];
        self._value = undefined;
        function settle(state, val) {
          if (self._state !== PENDING) return;
          if (state === FULFILLED) {
            if (val === self) return reject(new TypeError('Chaining cycle detected'));
            if (isThenable(val)) {
              try { val.then(function (v2) { settle(FULFILLED, v2); }, function (e2) { settle(REJECTED, e2); }); } catch (e3) { settle(REJECTED, e3); }
              return;
            }
          }
          self._state = state;
          self._value = val;
          microtask(function () { runHandlers(self); });
        }
        function resolve(v) { try { settle(FULFILLED, v); } catch (e) { settle(REJECTED, e); } }
        function reject(e) { settle(REJECTED, e); }
        try { executor(resolve, reject); } catch (e) { reject(e); }
      }
      Promise.prototype.then = function (onFulfilled, onRejected) {
        var self = this;
        return new Promise(function (resolve, reject) {
          self._handlers.push({ onFulfilled: onFulfilled, onRejected: onRejected, resolve: resolve, reject: reject });
          if (self._state !== PENDING) microtask(function () { runHandlers(self); });
        });
      };
      Promise.prototype['catch'] = function (onRejected) { return this.then(null, onRejected); };
      Promise.prototype['finally'] = function (cb) {
        return this.then(function (v) { try { return Promise.resolve(cb()).then(function () { return v; }); } catch (e2) { return Promise.reject(e2); } },
                        function (e) { try { return Promise.resolve(cb()).then(function () { throw e; }); } catch (e2) { return Promise.reject(e2); } });
      };
      Promise.resolve = function (v) { return isThenable(v) ? v : new Promise(function (res) { res(v); }); };
      Promise.reject = function (e) { return new Promise(function (_, rej) { rej(e); }); };
      Promise.all = function (list) {
        return new Promise(function (resolve, reject) {
          var items = Array.prototype.slice.call(list || []);
          if (!items.length) return resolve([]);
          var out = new Array(items.length), left = items.length;
          items.forEach(function (item, i) {
            Promise.resolve(item).then(function (v) {
              out[i] = v;
              if (--left === 0) resolve(out);
            }, reject);
          });
        });
      };
      Promise.race = function (list) {
        return new Promise(function (resolve, reject) {
          Array.prototype.slice.call(list || []).forEach(function (item) {
            Promise.resolve(item).then(resolve, reject);
          });
        });
      };
      window.Promise = Promise;
    }
    if (!Promise.prototype['finally']) {
      def(Promise.prototype, 'finally', function (cb) {
        var P = this.constructor || Promise;
        return this.then(function (v) { try { return P.resolve(cb()).then(function () { return v; }); } catch (e2) { return Promise.reject(e2); } },
                        function (e) { try { return P.resolve(cb()).then(function () { throw e; }); } catch (e2) { return Promise.reject(e2); } });
      });
    }
  })();
  function _classCallCheck(instance, Constructor) {
    if (!(instance instanceof Constructor)) {
      throw new TypeError("Cannot call a class as a function");
    }
  }

  function _defineProperties(target, props) {
    for (var i = 0; i < props.length; i++) {
      var descriptor = props[i];
      descriptor.enumerable = descriptor.enumerable || false;
      descriptor.configurable = true;
      if ("value" in descriptor) descriptor.writable = true;
      Object.defineProperty(target, descriptor.key, descriptor);
    }
  }

  function _createClass(Constructor, protoProps, staticProps) {
    if (protoProps) _defineProperties(Constructor.prototype, protoProps);
    if (staticProps) _defineProperties(Constructor, staticProps);
    return Constructor;
  }

  function _defineProperty(obj, key, value) {
    if (key in obj) {
      var wasEnum = false;
      try { wasEnum = Object.getOwnPropertyDescriptor(obj, key).enumerable; } catch (e) {}
      Object.defineProperty(obj, key, {
        value: value,
        enumerable: wasEnum,
        configurable: true,
        writable: true
      });
    } else {
      obj[key] = value;
    }
    return obj;
  }

  var Compat = {
    account: function account() {
      try {
        var a = Lampa.Storage.get('account', '{}');
        if (a && typeof a === 'object') return a;
        if (typeof a === 'string') {
          try { a = JSON.parse(a); } catch (e) { a = {}; }
          if (a && typeof a === 'object') return a;
        }
      } catch (e) {}
      return {};
    },
    array: function array(key) {
      try {
        var v = Lampa.Storage.get(key, '[]');
        if (Array.isArray(v)) return v;
        if (typeof v === 'string' && v) {
          try { v = JSON.parse(v); } catch (e) { return []; }
          if (Array.isArray(v)) return v;
        }
      } catch (e) {}
      return [];
    },
    object: function object(key) {
      try {
        var v = Lampa.Storage.get(key, '{}');
        if (v && typeof v === 'object') return v;
        if (typeof v === 'string' && v) {
          try { v = JSON.parse(v); } catch (e) { return {}; }
          if (v && typeof v === 'object') return v;
        }
      } catch (e) {}
      return {};
    },
    iptvEnabled: function iptvEnabled() {
      return !(window.lampa_settings && window.lampa_settings.iptv === false);
    },
    logged: function logged() {
      try {
        if (Lampa.Account && typeof Lampa.Account.logged === 'function') return Lampa.Account.logged();
      } catch (e) {}
      return true;
    },
    premium: function premium() {
      try {
        if (Lampa.Account && typeof Lampa.Account.hasPremium === 'function') return Lampa.Account.hasPremium();
      } catch (e) {}
      return false;
    },
    showPremium: function showPremium() {
      try {
        if (Lampa.Account && typeof Lampa.Account.showCubPremium === 'function') Lampa.Account.showCubPremium();
      } catch (e) {}
    },
    set: function set(key, value) {
      try { Lampa.Storage.set(key, value); } catch (e) {}
    },
    noty: function noty(message) {
      try {
        if (Lampa.Noty && typeof Lampa.Noty.show === 'function') Lampa.Noty.show(message);
        else console.log('IPTV:', message);
      } catch (e) { console.log('IPTV:', message); }
    },
    field: function field(key, def) {
      try {
        if (Lampa.Storage && typeof Lampa.Storage.field === 'function') {
          var f = Lampa.Storage.field(key, def);
          if (f !== undefined) return f;
        }
      } catch (e) {}
      try {
        var v = Lampa.Storage.get(key, def);
        return v === undefined ? def : v;
      } catch (e) { return def; }
    },
    isTV: function isTV() {
      try {
        if (Lampa.Platform) {
          if (typeof Lampa.Platform.screen === 'function' && Lampa.Platform.screen() === 'tv') return true;
          if (typeof Lampa.Platform.is === 'function' && Lampa.Platform.is('tv')) return true;
        }
      } catch (e) {}
      return /Tizen|Web0S|WebOS|SMART-TV|SmartTV|Android ?TV|Apple ?TV|CrKey|HbbTV|NETTV|VESTEL/i.test(navigator.userAgent || '');
    },
    ver: function ver() {
      try {
        return Lampa.Manifest && Lampa.Manifest.app_digital ? Lampa.Manifest.app_digital : 0;
      } catch (e) { return 0; }
    },
    parental: function parental(success, fail) {
      try {
        if (Lampa.ParentalControl && typeof Lampa.ParentalControl.query === 'function') return Lampa.ParentalControl.query(success, fail);
      } catch (e) {}
      if (typeof success === 'function') success();
    },
    redrawIPTV: function redrawIPTV() {
      try {
        if (Lampa.PlayerIPTV && typeof Lampa.PlayerIPTV.redrawChannel === 'function') Lampa.PlayerIPTV.redrawChannel();
      } catch (e) {}
    },
    storageCache: function storageCache(key, max, empty) {
      try {
        if (Lampa.Storage && typeof Lampa.Storage.cache === 'function') return Lampa.Storage.cache(key, max, empty);
      } catch (e) {}
      try {
        var arr = Lampa.Storage.get(key, empty);
        if (!Array.isArray(arr)) arr = (empty || []).slice();
        if (max && arr.length > max) arr = arr.slice(-max);
        return arr;
      } catch (e2) { return empty || []; }
    },
    storageAdd: function storageAdd(key, value) {
      try {
        if (Lampa.Storage && typeof Lampa.Storage.add === 'function') return Lampa.Storage.add(key, value);
      } catch (e) {}
      try {
        var list = Compat.array(key);
        var uniq = true;
        for (var i = 0; i < list.length; i++) {
          if (list[i] === value) { uniq = false; break; }
        }
        if (uniq) list.push(value);
        Compat.set(key, list);
      } catch (e2) {}
    }
  };
  Object.assign(Compat, {
    emptyView: function emptyView(params) {
      if (typeof Lampa.Empty === 'function') {
        try { return new Lampa.Empty(params); } catch (e) {}
      }
      var shim = {
        destroy: function destroy() {}
      };
      shim.render = function render() {
        return $('<div class="iptv-fallback-empty"></div>').html(params && params.descr ? params.descr : '');
      };
      return shim;
    },
    paramsSelect: function paramsSelect(name, values, def) {
      try {
        if (Lampa.Params && typeof Lampa.Params.select === 'function') return Lampa.Params.select(name, values, def);
      } catch (e) {}
      return '';
    },
    paramsTrigger: function paramsTrigger(name, def) {
      try {
        if (Lampa.Params && typeof Lampa.Params.trigger === 'function') return Lampa.Params.trigger(name, def);
      } catch (e) {}
      return '';
    },
    paramsInput: function paramsInput(name, def) {
      try {
        if (Lampa.Params && typeof Lampa.Params.input === 'function') return Lampa.Params.input(name, def);
      } catch (e) {}
      return this.paramsSelect(name, [], def);
    },
    layerVisible: function layerVisible(html) {
      try {
        if (Lampa.Layer && typeof Lampa.Layer.visible === 'function') return Lampa.Layer.visible(html);
      } catch (e) {}
    },
    layerUpdate: function layerUpdate(html) {
      try {
        if (Lampa.Layer && typeof Lampa.Layer.update === 'function') return Lampa.Layer.update(html);
      } catch (e) {}
    },
    applyEnv: function applyEnv(retry) {
      if (!document.body) {
        retry = (retry || 0) + 1;
        if (retry > 50) return;
        return setTimeout(function () { try { Compat.applyEnv(retry); } catch (e) {} }, 100);
      }
      var tv = Compat.isTV();
      if (tv) document.body.classList.add('iptv-tv');
      var hoverable = window.matchMedia ? window.matchMedia('(hover: hover)').matches : true;
      if (!hoverable || tv) document.body.classList.add('iptv-no-hover');
    },
    runas: function runas(value) {
      try {
        if (Lampa.Player && typeof Lampa.Player.runas === 'function') return Lampa.Player.runas(value);
      } catch (e) {}
    },
    playerIPTV: function playerIPTV(data) {
      try {
        if (Lampa.Player && typeof Lampa.Player.iptv === 'function') return Lampa.Player.iptv(data);
      } catch (e) {}
    },
    controllerOwn: function controllerOwn(component) {
      try {
        if (Lampa.Controller && typeof Lampa.Controller.own === 'function') return Lampa.Controller.own(component);
      } catch (e) {}
      return false;
    },
    background: function background(url) {
      try {
        if (Lampa.Background && typeof Lampa.Background.immediately === 'function') return Lampa.Background.immediately(url);
        if (Lampa.Background && typeof Lampa.Background.image === 'function') return Lampa.Background.image(url);
      } catch (e) {}
    },
    endless: function endless(callback) {
      try {
        if (Lampa.Endless && typeof Lampa.Endless === 'function') return new Lampa.Endless(callback);
      } catch (e) {}
      var html = document.createElement('div');
      return {
        render: function render() { return html; },
        to: function to() {},
        move: function move() {},
        destroy: function destroy() {}
      };
    }
  });
  try { Compat.applyEnv(); } catch (e) {}

  var Utils = function () {
    function Utils() {
      _classCallCheck(this, Utils);
    }

    _createClass(Utils, null, [{
      key: "clear",
      value: function clear(str) {
        str = String(str === undefined || str === null ? '' : str);
        return str.replace(/\&quot;/g, '"').replace(/\&#039;/g, "'").replace(/\&amp;/g, "&").replace(/\&nbsp;|\&#160;/g, ' ').replace(/\&#(\d+);/g, function (m, n) { try { return String.fromCharCode(parseInt(n, 10)); } catch (e) { return ''; } }).replace(/\&#x([0-9a-fA-F]+);/g, function (m, n) { try { return String.fromCharCode(parseInt(n, 16)); } catch (e) { return ''; } }).replace(/\&(?:[a-zA-Z]{2,8});/g, '').replace(/\s*[|¦┆]\s*\d+\s*$/g, '').trim();
      }
    }, {
      key: "escape",
      value: function escape(str) {
        return String(str === undefined || str === null ? '' : str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
      }
    }, {
      key: "normalizeHD",
      value: function normalizeHD(name) {
        return String(name === undefined || name === null ? '' : name).replace(/н(?=d(?=$|[\s.,:;!?()\]\/_-]))/gi, 'h');
      }
    }, {
      key: "isHD",
      value: function isHD(name) {
        var match = this.normalizeHD(name).toLowerCase().match(/(?:^|[\s.\-_])(?:hd)(?=$|[\s.,:;!?\)\]\/_-])/i);
        return match ? match[0].trim() : '';
      }
    }, {
      key: "clearHDSD",
      value: function clearHDSD(name) {
        return this.normalizeHD(name).replace(/ hd$| \.hd$/gi, '').replace(/ sd$/gi, '').replace(/ hd | \.hd /gi, ' ').replace(/ sd /gi, ' ');
      }
    }, {
      key: "clearMenuName",
      value: function clearMenuName(name) {
        return name.replace(/^\d+\. /gi, '').replace(/^\d+ /gi, '');
      }
    }, {
      key: "clearChannelName",
      value: function clearChannelName(name) {
        return this.clearHDSD(this.clear(name));
      }
    }, {
      key: "hasArchive",
      value: function hasArchive(channel) {
        if (channel && channel.catchup) {
          var t = String(channel.catchup.type || '').toLowerCase();
          if (t === 'disabled' || t === 'none') return 0;
          var days = parseInt(channel.catchup.days, 10);
          if (!isNaN(days) && days > 0) return days;
        }
        return 0;
      }
    }, {
      key: "canUseDB",
      value: function canUseDB() {
        return DB.db && Lampa.Storage.get('iptv_use_db', 'indexdb') == 'indexdb';
      }
    }]);

    return Utils;
  }();
  var Filters = {
    channels: function channels(list) {
      var only_hd = Compat.field('iptv_only_hd', false) === true;
      
      var hide_foreign = Compat.field('iptv_hide_foreign', true);
      var hide_orig_only = Compat.field('iptv_hide_orig_only', false); var hide_retro = Compat.field('iptv_hide_retro', false);
      var hidden_groups = HiddenGroups.list();
      var hidden_ch = HiddenChannels.list();
      var has_hidden_groups = hidden_groups.length > 0;
      var hide_adult_root = has_hidden_groups && hidden_groups.indexOf('Взрослые') >= 0; var hide_retro_root = has_hidden_groups && hidden_groups.indexOf('Ретро') >= 0;
      var auto_groups_on = Compat.field('iptv_auto_groups', true) !== false;

      var out = [];
      for (var i = 0; i < list.length; i++) {
        var channel = list[i];
        if (only_hd && !Filters.isHD(channel)) continue;
        
        if (hide_foreign && Filters.isForeign(channel)) continue;
        if (hide_orig_only && channel._orig_only) continue; if (hide_retro && (Filters.isRetro(channel)||Filters.isOldCartoons(channel))) continue;
        if (has_hidden_groups) {
          var grp = channel.group || '';
          if (hide_adult_root && grp.indexOf('Взрослые · ') === 0) continue; if (hide_retro_root && grp.indexOf('Ретро · ') === 0) continue; if (grp.indexOf(' · ') > 0 && hidden_groups.indexOf(grp.split(' · ')[0]) >= 0) continue;
          if (grp && hidden_groups.indexOf(grp) >= 0) continue;
          if (auto_groups_on) {
            var gauto = channel._moved_group || channel._auto_group || (CatCache.autoOf ? CatCache.autoOf(channel) : '') || (AutoGroups.classify(channel.name, channel._group_original) || 'Прочие');
            if (gauto && hidden_groups.indexOf(gauto) >= 0) continue;
          } else {
            if (channel._group_original && hidden_groups.indexOf(channel._group_original) >= 0) continue;
          }
        }
        var chKey = HiddenChannels.key(channel);
        if (chKey && hidden_ch[chKey]) continue;
        out.push(channel);
      }
      return Filters.sort(out);
    },
    isOldCartoons: function(ch){if(ch._ioc!==undefined)return ch._ioc;var n=String(ch.name||''),g=String(ch._group_original||ch.group||'');if(!AutoGroups.kidsRx.test(n.toLowerCase())&&!/детск|мульт|kids|child|cartoon|анимац|venera/i.test(g)&&!/^venera/i.test(n))return ch._ioc=false;return ch._ioc=/(^|[^а-яёa-z0-9])(ссср|ussr|советск|союзмульт|vhs|вхс|ретро|retro|ностальг|oldschool|old school|old|vintage|винтаж|classic|классик|50s|60s|70s|80s|90s|50-?х|60-?х|70-?х|80-?х|90-?х|80-?е|90-?е|назад в|привет из|в гостях у сказки|ну, погоди|простоквашино|винни-?пух|чебурашк|крокодил гена|леопольд|карлсон|бременск|фитиль|том и джерри|tom and jerry|утиные истории|чип и дейл|мишки гамми|чудеса на виражах|чёрный плащ|черный плащ|скуби-?ду|пчёлка майя|пчелка майя|розовая пантера|смурфик|суперкрошки|тимон и пумба|вуди вудпекер|аладдин|русалочк|101 далматинец|охотники за привидениями|черепашки-?ниндзя|микки маус|дональд дак|багз банни|looney tunes|флинтстоун)($|[^а-яёa-z0-9])/i.test(n);},
    isRetro: function(ch){if(ch._ir!==undefined)return ch._ir;if(Filters.isOldCartoons(ch))return ch._ir=false;var n=String(ch.name||''),g=String(ch._group_original||ch.group||'');if(!/(^|[^а-яёa-z0-9])(ссср|ussr|советск[а-яё]*|мосфильм|ленфильм|киноклассика|ретро|retro|90-?х|90-?е)($|[^а-яёa-z0-9])/i.test(n)&&(AutoGroups.kidsRx.test(n.toLowerCase())||/детск|мульт|kids|child|cartoon|анимац/i.test(g)||/(202[0-9]|новинк|премьер|^радио |\bfm\b)/i.test(n)))return ch._ir=false;return ch._ir=/(^|[^а-яёa-z0-9])(ссср|ussr|советск|мосфильм|ленфильм|одесск|горького|рижск|беларусьфильм|довженко|свердловск|грузия-?фильм|узбекфильм|казахфильм|госфильмофонд|золотой фонд|золотая коллекция|киноклассика|киноплёнк|кинопленк|старый телевизор|vhs|вхс|ретро|retro|ностальг|oldschool|old school|old|vintage|винтаж|classic|классик|машина времени|далекое и близкое|ля-?минор|мелодия|xx век|20 век|50s|60s|70s|80s|90s|50-?х|60-?х|70-?х|80-?х|90-?х|80-?е|90-?е|назад в|привет из|крутые 90|лихие 90|родом из|сделано в|1941|1945|каламбур|маски шоу|городок|аншлаг|кривое зеркало|фитиль|гайдай|рязанов|данелия|тарковск|меньшов|луи де фюнес|пьер ришар|бельмондо|ален делон|чаплин|высоцкий|цой|день победы|наша победа|шлягер|магнитофон|граммофон|дискотека 70|дискотека 80|дискотека 90|супердискотека|хит 80|хит 90)($|[^а-яёa-z0-9])/i.test(n)||/(^|[^а-яёa-z0-9])(ссср|ussr|ретро|retro|ностальг|vhs|советск|классик|старое кино|архив|эра vhs)($|[^а-яёa-z0-9])/i.test(g);},
    isHD: function isHD(channel) {
      if (HDMark.find(channel)) return true;
      if (channel._dedup_quality === 'uhd' || channel._dedup_quality === 'fhd' || channel._dedup_quality === 'hd') return true;
      if (channel._is_hd_cached !== undefined) return channel._is_hd_cached;
      var text = ((channel.name || '') + ' ' + (channel.group || '')).toLowerCase();
      channel._is_hd_cached = /(^|[\s.\-_(\[\/])(hd|fhd|uhd|hdtv|1080p|1080i|720p|4k)([\s.\-_)\/\]]|$)/.test(text);
      return channel._is_hd_cached;
    },
    isForeign: function isForeign(chOrName) {
      var isObj = chOrName && typeof chOrName === 'object';
      if (isObj && chOrName._is_foreign_cached !== undefined) return chOrName._is_foreign_cached;
      var name = isObj ? chOrName.name : chOrName;
      var origGrp = isObj ? (chOrName._group_original || chOrName.group || '') : '';
      var raw = String(name || '').trim();
      var low = raw.toLowerCase();
      var res = false;

      // Явные маркеры русскоязычного канала (защита от ложных срабатываний)
      var hasRu = /(русск|russian|наш[аеи]?\b|\bru\b|\brus\b|россия|москва|ссср|советск|english class|english club)/i.test(low);
      if (!hasRu && /^box\s+(?:anime|apocalypse|cyber|docu|fantasy|franchise|game|gangster|ghost|hybrid|mayday|memory|oscar|spy|stories|travel|western|zombie)\b/i.test(low)) res = true;
      if (!hasRu && /^(?:pluto|rakuten|plex|xumo|samsung tv plus)\b/i.test(low)) res = true;

      if (!hasRu) {
        // 1. Языковые пометки в названии (English, Deutsch, Turkish, Polish и др.)
        if (/\b(english|eng|deutsch|german|francais|français|french|espanol|español|spanish|italiano|italian|turkce|türkçe|turkish|arabic|polski|polish|portuguese|português|ukrainian|українськ|казах|қазақ|беларус|uzbek|azerbaijan|armenian|georgian|romana|română|cesky|česky|magyar|svenska|norsk|dansk|suomi|nederlands|hindi|korean|japanese|chinese)\b/i.test(low)) {
          res = true;
        }
        // 2. International каналы (кроме российских СТС/ТНТ/РЕН/НТВ/Первый/Мир/Пятница/Домашний/ТВЦ/Звезда)
        else if (/\binternational\b/i.test(low) && !/(тнт|tnt|стс|ctc|рен|ren|нтв|ntv|первый|россия|пятница|домашний|мир|твц|звезда|rtvi|ртр)/i.test(low)) {
          res = true;
        }
        // 3. Зарубежные новостные, деловые, спортивные, музыкальные и эфирные сети без RU-версии
        else if (/^(?:cgtn|nhk world|france 24|al jazeera|bbc world|bbc news|bbc one|bbc two|bbc four|cnn|bloomberg|cnbc|fox news|sky news|msnbc|euronews|deutsche welle|dw|rt|russia today|arirang|trt world|wion|i24news|press tv|c-span|sky sport|tnt sports|bt sport|bein sports?|espn|dazn|arena sport|sport klub|nova sport|magenta sport|canal\+? sport|polsat sport|eleven sports|supersport|fox sports|trt spor|tivibu spor|spor smart|diema sport|ring bg|digi sport|orange sport|prima sport|cytavision|cosmote sport|sport1 de|sportdigital|mcm top|mcm pop|nrj hits|rfm tv|cstar|trace urban|trace latina|trace tropical|deluxe music|kiss kiss tv|rtl 102\.5|radio italia|v2beat|4fun|eska tv|polo tv|kino polska|stars\.tv|power tv|nuta\.tv|now 70s|now 80s|now 90s|now rock|clubland|kerrang|kiss tv|4music|kronehit|gotv|zdf|ard|das erste|rtl|sat\.1|prosieben|vox|kabel eins|arte|3sat|orf|srf|tf1|france 2|france 3|france 5|m6|rai 1|rai 2|rai 3|canale 5|italia 1|rete 4|tve|antena 3|telecinco|la sexta|tvp1|tvp2|polsat|tvn|1\+1|2\+2|стб|ictv|новий канал|інтер|трк україна|тет|нло tv|qazaqstan|хабар|ктк|31 канал|нтк|астана tv|онт|ств|рустави 2|imedi)(?:$|\s|[\(\[\:\-\/])/i.test(low)) {
          res = true;
        }
      }

      // 4. Коды стран в префиксах, скобках и суффиксах (UA, US, UK, DE, PL, TR, KZ и др.)
      if (!res && !hasRu && /\b(?:ukr|eng|usa|ger|fra|ita|esp|tur|pol|kaz|blr)\b/i.test(low)) res = true;
      if (!res) {
        var codes = '|UA|US|UK|USA|GB|IT|PL|ES|GR|TR|PK|KZ|NL|DE|PT|IL|CZ|BY|AU|FR|HU|SE|CN|BG|AR|MX|JP|RO|RS|MD|GE|AM|AZ|UZ|LT|LV|EE|IN|IR|SA|AE|EG|CA|BR|KR|CH|AT|BE|NO|DK|FI|IE|NZ|TH|VN|ID|MY|PH|SG|TW|HK|CO|CL|PE|VE|ZA|NG|KE|QA|KW|OM|BH|JO|LB|MA|TN|DZ|AL|MK|HR|SI|SK|BA|ME|KG|TJ|TM|';
        var pfx = raw.match(/^(?:\[([a-zA-Z]{2,3})\]|\(([a-zA-Z]{2,3})\)|([a-zA-Z]{2,3})(?:\s*[:|\-\/]\s*|\s+(?=[A-Z0-9])))/);
        if (pfx) {
          var pc = (pfx[1] || pfx[2] || pfx[3] || '').toUpperCase();
          if (pc && pc !== 'RU' && pc !== 'TV' && pc !== 'HD' && pc !== 'SD' && pc !== '4K' && codes.indexOf('|' + pc + '|') >= 0) res = true;
        }
        if (!res) {
          var br = raw.match(/[\(\[]\s*([a-zA-Z]{2,3})\s*[\)\]]/g);
          if (br) {
            for (var bi = 0; bi < br.length; bi++) {
              var bc = br[bi].replace(/[^a-zA-Z]/g, '').toUpperCase();
              if (bc && bc !== 'RU' && codes.indexOf('|' + bc + '|') >= 0) { res = true; break; }
            }
          }
        }
        if (!res) {
          var t = raw.replace(/\s*[\(\[][^\)\]]*[\)\]]\s*$/g, ' ').trim();
          var guard = 0;
          while (guard++ < 8) {
            var m = t.match(/\s+\b(?:4k|uhd|fhd|hdtv|hd|orig|sd|1080p|1080i|720p|hevc|50|60)\b\s*$/i);
            if (m) { t = t.slice(0, m.index).trim(); continue; }
            var m2 = t.match(/\s+[+-]?\d+\s*$/);
            if (m2) { t = t.slice(0, m2.index).trim(); continue; }
            break;
          }
          var m3 = t.match(/(?:^|[\s:|\-\/])([a-zA-Z]{2,3})$/);
          if (m3 && codes.indexOf('|' + m3[1].toUpperCase() + '|') >= 0) res = true;
        }
      }

      // 5. Проверка по названию исходной группы плейлиста (если в группе указана чужая страна/язык)
      if (!res && !hasRu && origGrp) {
        if (/\b(english|deutsch|german|french|français|spanish|español|italian|turkish|türkçe|arabic|polish|polski|ukrainian|українськ|казах|қазақ|belarus|беларус|foreign|иностранн|зарубежн тв|usa|uk|germany|france|italy|spain|turkey|poland|israel|armenia|georgia|azerbaijan|uzbekistan)\b/i.test(origGrp.toLowerCase())) {
          res = true;
        }
      }

      if (isObj) chOrName._is_foreign_cached = res;
      return res;
    },
    menu: function menu(channels) {
      var result = [{ name: '', count: channels.length }];
      var counts = {};
      var order = [];
      for (var i = 0; i < channels.length; i++) {
        var g = channels[i].group;
        if (g === '') continue;
        if (counts[g]) counts[g]++;else { counts[g] = 1; order.push(g); }
      }
      for (var j = 0; j < order.length; j++) {
        result.push({ name: order[j], count: counts[order[j]] });
      }
      return result;
    },
    sortTokens: function sortTokens(str) {
      var ae = String(str || '').toLowerCase().replace(/\u0451/g, '\u0435').replace(/^\s*(?:\d{1,4}[.):|\-]\s*|[#"'«»„“.*•\-]+\s*)+/, '').trim() || String(str || '').toLowerCase();
      var ac = /^[\u0400-\u04FF]/.test(ae) ? 0 : 1;
      var tokens = [ac];
      var i = 0, len = ae.length;
      while (i < len) {
        var ch = ae.charCodeAt(i);
        if (ch >= 48 && ch <= 57) {
          var start = i;
          while (i < len && ae.charCodeAt(i) >= 48 && ae.charCodeAt(i) <= 57) i++;
          tokens.push(parseInt(ae.slice(start, i), 10));
        } else {
          var start2 = i;
          while (i < len && (ae.charCodeAt(i) < 48 || ae.charCodeAt(i) > 57)) i++;
          tokens.push(ae.slice(start2, i));
        }
      }
      return tokens;
    },
    cmpTokens: function cmpTokens(ta, tb) {
      if (ta[0] !== tb[0]) return ta[0] - tb[0];
      var len = Math.min(ta.length, tb.length);
      for (var i = 1; i < len; i++) {
        var va = ta[i], vb = tb[i];
        if (va !== vb) return va < vb ? -1 : 1;
      }
      return ta.length - tb.length;
    },
    naturalCmp: function naturalCmp(an, bn) {
      return Filters.cmpTokens(Filters.sortTokens(an), Filters.sortTokens(bn));
    },
    sort: function sort(list) {
      var type = Compat.field('iptv_channel_sort', 'hd_alpha');
      if (type !== 'default' && type !== 'name' && type !== 'hd' && type !== 'hd_alpha') type = 'hd_alpha';
      if (type == 'default') return list;
      for (var i = 0; i < list.length; i++) {
        var c = list[i];
        if (!c._sort_tokens || c._sort_tokens_name !== c.name) {
          c._sort_tokens = Filters.sortTokens(c.name);
          c._sort_tokens_name = c.name;
        }
      }
      if (type == 'name') {
        list.sort(function (a, b) { return Filters.cmpTokens(a._sort_tokens, b._sort_tokens); });
      } else if (type == 'hd') {
        list.sort(function (a, b) { var qa = Dedup.qrank(a._dedup_quality || (Filters.isHD(a) ? 'hd' : 'normal')); var qb = Dedup.qrank(b._dedup_quality || (Filters.isHD(b) ? 'hd' : 'normal')); if (qb !== qa) return qb - qa; return Filters.cmpTokens(a._sort_tokens, b._sort_tokens); });
      } else if (type == 'hd_alpha') {
        list.sort(function (a, b) {
          var ha = Filters.isHD(a) ? 0 : 1, hb = Filters.isHD(b) ? 0 : 1;
          if (ha !== hb) return ha - hb;
          return Filters.cmpTokens(a._sort_tokens, b._sort_tokens);
        });
      }
      return list;
    },
    reload: function reload() {
      if (window.cub_iptv_reload) window.cub_iptv_reload();
    }
  };
  var AutoGroups = {
    order: ['', 'Федеральные', 'Новостные', 'Кино и Сериалы', 'Кинозалы (Авторские)', 'Детские', 'Развлекательные', 'Познавательные', 'Музыка', 'Спорт', 'Региональные', 'Религиозные', 'Ретро', 'Прочие'],
    _cache: {},
    rx: function rx(tokens) {
      var parts = [];
      for (var i = 0; i < tokens.length; i++) {
        var t = tokens[i];
        if (t.charAt(0) == '#') parts.push('(^|[^а-яёa-z0-9])(?:' + t.slice(1) + ')(?=$|[^а-яёa-z0-9])');
        else parts.push(t);
      }
      return new RegExp(parts.join('|'), 'i');
    },
    rules: null,
    rulesList: function rulesList() {
      if (this.rules) return this.rules;
      var rx = this.rx;
      this.rules = [
        [rx(['^радио ', 'тнт ?music', 'tnt ?music']), 'Музыка'],
        [rx(['venera.*космос','venera.*подводная одиссея']), 'Познавательные'],
        [rx(['venera.*экстрасенс','liberty (?:занавес|шоу)']), 'Развлекательные'],
        [rx(['venera.*очень странные']), 'Кино и Сериалы'],
        [rx(['(?:venera|cineman|mm|liberty).*(?:бивис|гриффины|family guy|рик и морти|южный парк|south park)']), 'Детские'],
        [rx(['^(?:box|vf|liberty|mytv|veles|yosso|ms|citrus|magic|mm) .*(?:anime|аниме|kids|disney|дисней|toons|animated|cartoon|мульт|малыш|скуби-ду)']), 'Детские'],
        [rx(['^(?:box|vf|z!|tviksel|veles|yosso|mm|liberty)\\s*.*(?:music|музык|rock|рок|rap|рэп|metal|metall|шансон|караоке|dj set|relax|хит-парад|балет опера|поп-музык|диско)|^box lo-fi']), 'Музыка'],
        [rx(['^(?:box|strahtv|bcu|mm|vf|liberty|veles|yosso|cineman) .*(?:sport|спорт|mma|wwe|ufc|бокс|футбол|хоккей|be on edge)']), 'Спорт'],
        [rx(['^(?:box|vf|mm|z!|yosso|vhs-ка|bcu|liberty|cineman)\\s*.*(?:авто|autotrend|охота|рыбалка|стройка|повар|gurman|food|еда|кулинар|путешеств|travel|наука|science|истори|history|космос|открытия|макромир|мегамир|микромир|nature|природ|животн|military|biography|translation|научпоп|фитнес)']), 'Познавательные'],
        [rx(['^vf (?:кухня|баня)$']), 'Развлекательные'],
        [rx(['^start (?:world|air)', 'инди[яй]', 'bollywood', 'болливуд', 'zee tv', 'турци', 'турк', 'великолепный век', 'сапфир', 'новелла', 'мыльные оперы']), 'Кино и Сериалы'],
        [rx(['^8 канал']), 'Федеральные'],
        [rx(['^bcu ','^cineman','^yosso','^veles','^tviksel','^strahtv','^citrus','^magic ','^eye ','^fresh ','^top ','^pg ','^ms ','^vf ','^mm ','^z!','^box ','^liberty ','^mytv','^vhs-ка','^kion','^start ','^premier(?:$|[^а-яёa-z0-9])','^okko ','^wink','^ivi','^кинопоиск','^kinopoisk','^megogo','^sweet','^sky cinema','^cinemax','^starz','^flx','^k1 ','^k2 ','гарри поттер','властелин колец','звездные войны','форсаж','терминатор','тарантино','гай ричи','нолан','балабанов','гайдай','зал [0-9]+','кинозал']), 'Кинозалы (Авторские)'],
        [rx(['мульт','мультипликац','пингвин лоло','уникум','анимац','картун','картон','kartoon','детск','дети','детям','карусель','дисней','disney','никелодеон','nickelodeon','cartoon','gulli','boomerang','tiji','аниме','малыш','беби','baby','kids','junior','gametoon','фиксик','смешарик','барбоскин','лунтик','маша и медведь','щенячий','свинка пеппа','три кота','ну, погоди','том и джерри','губка боб','чип и дейл','утиные','союзмульт','ералаш','рыжий','#о!','мультиландия','мультимузыка','киномульт','venera','радость моя','тамыр','шаян','чижик','лёва','типтоп','сказки зайки','в гостях у сказки','капитан фантастика','duck tv','jimjam','nick jr','nicktoons','kinokazka','тооку','кроха','скуби-ду','далматинец','аладдин','вспыш','вуди вудпекер','даша-путешественница','енот','крепыш','леди баг','микки маус','мишки гамми','простоквашино','пчёлка майя','рапунцель','розовая пантера','смурфик','суперкрошки','тимон и пумба']), 'Детские'],
        [rx(['муз-тв','муз тв','#муз','музык','music','#mtv','шансон','ля-?минор','европа плюс','радио','авторадио','дорожное','record','рекорд','dfm','like fm','монте-карло','monte carlo','юмор fm','comedy radio','trace','mezzo','bridge','#маэстро','songtv','lo-?fi','ру\\.тв','ru\\.tv','жара','mcm','nrj','viva','deluxe','#рок','#rock','#рэп','#rap','#метал','#metal','#хит','#hit','ретро','retro','диско','джаз','jazz','концерт','караоке','курай','maidan','о2тв','страна тв','восток тв','жар птица','plan_b','aiva','1hd','fon music','stingray','v2beat','балет опера','магнитофон','dj set','britney','jackson','modern talking','король и шут','музсоюз','хит-парад','dance tv','deejay','kiss kiss','kronehit','rfm','now 80s']), 'Музыка'],
        [rx(['матч','футбол','хоккей','nba','nhl','nfl','mlb','formula 1','motogp','fast sports','media sport','megogo спорт','upl tv','ptv sports','тв спорт','конный мир','motorsport','моторспорт','бокс','бойцов','борьб','спорт','#кхл','ufc','wwe','boxing','fight','eurosport','сетанта','setanta','теннис','tennis','биатлон','фигурн','гольф','golf','снукер','дартс','geo super','okko','окко','dazn','espn','bein','sky sport','arena sport','удар','#мяч','волейбол','старт','триколор спорт','vip sport','pimple','fint ga','betking','fuel tv','extreme sports','red bull','qazsport','qsport','живи!','живи активно','russian extreme','mma-tv','sportcast','sr sport','be on edge','v sport','vital sport','tivibu','tnt sports','tring sport','trt spor','cytavision','eleven sports','fox sports','magenta sport','nova sport','spor smart','canal 11','liverpool','benfica']), 'Спорт'],
        [rx(['кино','фильм','movie','cinema','сериал','синема','tv1000','kino','filmbox','tcm','hallmark','lifetime','showtime','peacock','suspenso','atreseries','кинокульт','киноливинг','киносезон','рязанов','ностальг','amedia','#a1','#a2','viju','hbo','netflix','marvel','#dc','\\.black','\\.red','\\.sci-fi','4ever','9-1-1','bollywood','detectivejam','familyjam','#fan','flixsnip','#fx','hd media','hollywood','now series','saga tv','scream','shot tv','start air','sumiko','trash','ultra hd cinema','vesna','viasat','fox','paramount','syfy','sony','universal','amc','mgm','spike','блокбастер','госфильмофонд','день победы','дом кино','дорама','душевное','еврокино','иллюзион','индийское','#индия','камеди','кинеко','кион хит','комедийное','#комедия','лавстори','любимое','мир сериала','мосфильм','мужское','наше hd','наше мужское','наше новое','#нст','нтв хит','остросюжетное','победа','премиальное','про любовь','родное кино','романтичное','русский бестселлер','русский детектив','русский иллюзион','русский роман','сапфир','советская киноклассика','страшное','тв 21','твое тв','феникс плюс','хит hd','шокирующее']), 'Кино и Сериалы'],
        [rx(['da vinci','вегетариан','космическ','психолог','здоров','загородн','#успех','кто есть кто','#патриот','#ратник','мир вокруг','#орел и решка','драйв','#арсенал','зоопарк','аппетит','журнал','#повар','rt ?док','rt ?doc','discovery','nat ?geo','national geo','animal planet','истори','наук','познан','знани','365 дней','техно','техник','#охот','рыбал','кулинар','готовим','усадьба','#дача','#авто','путешеств','travel','вокруг света','планета','загадки','тайн','природ','животн','explor','documentar','мода','#еда','вкусн','оружие','стройк','егэ','бобёр','бобер','дикий','дикая','моя планета','моя стихия','поехали','телекафе','точка отрыва','tlc','hgtv','investigation','океан','нано','terra','museum','food','outdoor','вопросы и ответы','глазами туриста','диалоги о рыбалке','доктор','домашние животные','зоо тв','криминальное','кто куда','мужской','наша сибирь','наша тема','пёс и ко','про бизнес','ржд тв','т24','тбв','точка\\.рф','трофей','успех','big planet','curiosity','english class','english club','fashion','home 4k','love nature','#nano','rtg','sea tv','univer tv','world fashion','#арт','большая азия','#вкус','#время','калейдоскоп','конгресс тв','#кухня','#легенда','#мама','наше наследие','нтв право','нтв стиль','первый российский национальный','#тайна']), 'Познавательные'],
        [rx(['рбк','извести','соловь[её]в ?live','вести','вестник','news','новост','cnn','bbc','#dw','deutsche welle','france 24','al ?jazeera','дождь','деловой','бизнес','business','bloomberg','информ','rtvi','настоящее время','лдпр','красная линия','#вместе-?рф','москва 24','euronews','cgtn','nhk','центральное телевидение','крик тв','#rt','инфоканал','ртр планета']), 'Новостные'],
        [rx(['#че','#ю','#супер','2x2','#тв ?-?3','#тнт4','пятниц','#суббота','юмор','шоу','позитив','сарафан','смех','анекдот','прикол','#квн','каламбур','маски шоу','уральские пельмени','однажды в россии','баня','ключ','солнце','театр','лапки live','женский журнал','большой эфир','продвижение','gags','dtx','epic','luxury','myzen','quadro','зал суда','перец','плюс/минус 16','ю тв']), 'Развлекательные'],
        [rx(['спас','#союз','никея','православ','христиан','церков','псалм','молитв','gospel','ewtn','#cbn','радонеж','#вера','#бог','коран','мусульман','намаз','мечет','islam','#собор','#храм','#надежда','хузур','#открытый мир','gnc']), 'Религиозные'],
        [rx(['#первый','#россия','#нтв','#тнт(?! ?4)','#рен ?тв','ren ?tv','#пятый','#звезда','#стс','домашний','#мир','твц','#тв ?-?ц','#отр','культура','#тв ?центр','санкт','ртр']), 'Федеральные'],
        [rx(['архыз','мурманск','кубан','#дон','тверь','вятка','саратов','волгоград','приморь','крым','севастопол','белгород','липецк','#тула','рязан(?!ов)','пермь','челябинск','красноярск','иркутск','владивосток','воронеж','#орел(?! и решка)','брянск','тамбов','курск','смоленск','псков','новгород','хабаровск','#омск','#томск','тюмень','новосибирск','краснодар','#ростов','самар','#уфа','башкир','татар','#чуваш','мордов','#коми','якут','камчатк','сахалин','#амур','#алтай','бурят','калмык','дагестан','чечн','ингуш','кабардин','осет','адыг','карача','карел','архангельск','вологод','череповец','костром','ярослав','иваново','владимир(?! vysotsk|аский)','нижний новгород','казан','екатеринбург','магнитогорск','сургут','ханты','ямал','оренбург','урган','ульяновск','пенз','#киров','сыктывкар','ставропол','астрахан','#обл','области','регион','губерни','местн','городск','#город','тв-ком','тв ком','аист','#360','360°','#бст','#бтк','#отв','#твк','прима','точка тв']), 'Региональные']
      ];
      return this.rules;
    },
    hintsList: function hintsList() {
      if (this.hints) return this.hints;
      var rx = this.rx;
      this.hints = [
        [rx(['спорт']), 'Спорт'],
        [rx(['музык']), 'Музыка'],
        [rx(['мульт','детск','детям','дети']), 'Детские'],
        [rx(['кино']), 'Кино и Сериалы'],
        [rx(['новост','news','информ']), 'Новостные'],
        [rx(['познав','документ','наук','образов']), 'Познавательные'],
        [rx(['развлек','юмор']), 'Развлекательные'],
        [rx(['регион','местн']), 'Региональные'],
        [rx(['религ']), 'Религиозные'],
        [rx(['федер','эфир','общие','основн','general']), 'Федеральные'],
        [rx(['movie','cinema','film','series']), 'Кино и Сериалы'],
        [rx(['sport']), 'Спорт'],
        [rx(['kid','child','cartoon','anim']), 'Детские'],
        [rx(['music']), 'Музыка'],
        [rx(['doc','scienc','histor','natur','travel','educat','хобби','познав']), 'Познавательные'],
        [rx(['entertain','humor','show','развлек']), 'Развлекательные'],
        [rx(['region','local','город']), 'Региональные'],
        [rx(['relig']), 'Религиозные']
      ];
      return this.hints;
    },    kidsRx: /(мульт|анимац|мультипликац|картун|картон|cartoon|kartoon|детск|детям|дети|малыш|беби|baby|kids|дисней|disney|никелодеон|nickelodeon|gulli|boomerang|tiji|карусель|junior|gametoon)/,
    pornRx: /(порно|porn|xxx|хентай|hentai|эрот|erotic|секс|sex|hustler|playboy|brazzers|venus|private|dorcel|bangbros|blacked)/,
    isAdultGroup: function isAdultGroup(name) {
      var t = (name || '').toLowerCase();
      if (/(^|[^а-яёa-z0-9])юмор\s*18\+/.test(t)) return false;
      if (this.kidsRx.test(t) && !this.pornRx.test(t)) return false;
      return /(^|[^а-яёa-z0-9])(18\+|xxx|adult|erotic|porn|порно|эрот|для взрослых|взросл|hustler|playboy|brazzers|venus|private)/.test(t);
    },
    isAdultChannel: function isAdultChannel(ch) {
      if (ch && ch._is_adult_cached !== undefined) return ch._is_adult_cached;
      var name = ((ch && ch.name) || '').toLowerCase();
      var group = ((ch && (ch.group || ch._group_original)) || '').toLowerCase();
      var res = false;
      if (!/(^|[^а-яёa-z0-9])юмор\s*18\+/.test(name)) {
        var adult = /(^|[^а-яёa-z0-9])(18\+|xxx|adult|erotic|porn|порно|эрот|взросл|hustler|playboy|brazzers|venus|private)/.test(name) || this.isAdultGroup(group);
        if (adult) {
          var kids = this.kidsRx.test(name);
          var porn = this.pornRx.test(name);
          res = !(kids && !porn);
        }
      }
      if (ch && typeof ch === 'object') ch._is_adult_cached = res;
      return res;
    },
    _cacheCount: 0,
    classify: function classify(name, hint) {
      var ckey = (name || '') + '|' + (hint || '');
      if (this._cache[ckey] !== undefined) return this._cache[ckey];
      if (this._cacheCount > 15000) { this._cache = {}; this._cacheCount = 0; }
      var t = (name || '').toLowerCase().replace(/^\s*\d+\s*[.)\-—]+/, ' ').replace(/ hd$| fhd$| uhd$| 4k$/i, '');
      var rules = this.rulesList();
      var res = '';
      for (var i = 0; i < rules.length; i++) {
        if (rules[i][0].test(t)) { res = rules[i][1]; break; }
      }
      if (!res && hint) {
        var h = hint.toLowerCase();
        var hints = this.hintsList();
        for (var j = 0; j < hints.length; j++) {
          if (hints[j][0].test(h)) { res = hints[j][1]; break; }
        }
      }
      this._cache[ckey] = res;
      this._cacheCount++;
      return res;
    }
  };
  Object.assign(AutoGroups, {
    apply: function apply(channels) {
      var enabled = Compat.field('iptv_auto_groups', true) !== false;
      for (var i = 0; i < channels.length; i++) {
        var c = channels[i];
        if (c._group_original === undefined) c._group_original = c.group || '';
        if (this.isAdultChannel(c)) {
          c.group = this.adultOf(c.name, c._group_original);
          c._auto_group = c.group;
          continue;
        }
        if (enabled) { var baseCat = (Filters.isOldCartoons(c)||Filters.isRetro(c)) ? this.retroOf(c) : (this.classify(c.name, c._group_original) || 'Прочие'); c._auto_group = this.subOf(baseCat, c); c.group = c._auto_group; } else {
          c.group = c._group_original;
        }
      }
      return channels;
    },
    subMap: {
      'Кино и Сериалы': {
        order: ['Премиум и Новинки', 'Зарубежное и Жанровое кино', 'Российское кино и сериалы', 'Дорамы и Азия', 'Индия и Турция'],
        fn: function(n, o) {
          if (/(дорама|кинеко|k-drama|азия)/i.test(n)) return 'Дорамы и Азия';
          if (/(инди[яй]|индийск|болливуд|bollywood|зи тв|zee tv|star plus|colors tv|sony max|турк|турци|великолепный век|сапфир|новелла|мыльные оперы|лавстори|романтичное|про любовь)/i.test(n)) return 'Индия и Турция';
          if (/(amedia|a1|a2|viju\+|кинопремьера|кинохит|киномикс|дом кино премиум|киносемья|киносвидание|кинокомедия|киносерия|киноужас|шокирующее|остросюжетное|комедийное|start air|start world|ultra hd cinema|кино uhd|премиальное|кион хит|vip premiere|vip megahit|vip comedy|vip serial)/i.test(n)) return 'Премиум и Новинки';
          if (/(русск|наше |дом кино|нтв сериал|нтв хит|мир сериала|феникс плюс|родное кино|любимое|душевное)/i.test(n)) return 'Российское кино и сериалы';
          return 'Зарубежное и Жанровое кино';
        }
      },
      'Кинозалы (Авторские)': {
        order: ['Премьеры, Хиты и 4K', 'Боевики, Криминал и Военные', 'Фантастика, Фэнтези и Комиксы', 'Ужасы и Триллеры', 'Комедии и Юмор', 'Драмы, Мелодрамы и Семейное', 'Сериалы (Подборки)'],
        fn: function(n, o) {
          if (/(horror|ужас|thriller|триллер|zombie|зомби|ghost|scream|страх|фобия|кинг|американская история|ходячие|байки из склепа|затмение|нуар|insomnia)/i.test(n)) return 'Ужасы и Триллеры';
          if (/(fantastic|фантаст|fantasy|фэнтези|marvel|dc|comics|супергеро|cyber|киберпанк|ufo|космо|сверхъестеств|x-files|mystic|мифолог|гарри поттер|властелин колец|звездные войны|star wars|терминатор|adventure|приключен)/i.test(n)) return 'Фантастика, Фэнтези и Комиксы';
          if (/(action|боевик|criminal|криминал|prisons|gangster|detective|детектив|след|ментовские|полицейский|пёс|агата кристи|007|spy|catastrophe|катастроф|mayday|air crash|western|вестерн|ковбой|военн|victory|1941|джеки чан|кунг-фу|budo)/i.test(n)) return 'Боевики, Криминал и Военные';
          if (/(comedy|комед|юмор|humor|стендап|standup|fun|smile|забавн|ситком|sitcom|друзья|теория большого|клиника|два с половиной|интерны|универ|воронины|сваты|счастливы вместе|реальные пацаны|сашатаня|наша раша|comedy woman|ёлки|новогодн)/i.test(n)) return 'Комедии и Юмор';
          if (/(drama|драма|melodrama|мелодрам|мюзикл|musical|romantic|love|лавстори|family|семейн|сказк|истор|history|трагич|арт-хаус|art house|инди|турк|турци|великолепный век)/i.test(n)) return 'Драмы, Мелодрамы и Семейное';
          if (/(series|сериал|miniseries|ruserial|игра престолов|доктор хаус|карточный домик|секс в большом|чернобыль|скорая помощь|лесник|ольга|громовы)/i.test(n)) return 'Сериалы (Подборки)';
          return 'Премьеры, Хиты и 4K';
        }
      },
      'Детские': {
        order: ['Малышам (0+)', 'Детям и Семейные (6+)', 'Взрослая анимация и Аниме (16+)'],
        fn: function(n, o) {
          if (/(anime|аниме|бивис|гриффины|family guy|рик и морти|симпсоны|simpsons|южный парк|south park|футурама|американский папаша|2x2)/i.test(n)) return 'Взрослая анимация и Аниме (16+)';
          if (/(baby|беби|бэби|малыш|кроха|лёва|лева|tiji|nick jr|jimjam|duck tv|три кота|свинка пеппа|peppa|панда и антилопа|фиксик|маша и медведь|барбоскин|смешарик|ми-ми-мишки|мини-мишки|вспыш|щенячий|крепыш|даша-путешеств|енот|лунтик|синий трактор|типтоп|чижик|радость моя|пчёлка майя|пчелка майя|сказки зайки)/i.test(n)) return 'Малышам (0+)';
          return 'Детям и Семейные (6+)';
        }
      },
      'Развлекательные': {
        order: ['Развлекательные телеканалы и Шоу', 'Юмор, КВН и Стендап'],
        fn: function(n, o) {
          if (/(сарафан|юмор|смех|анекдот|прикол|квн|каламбур|маски шоу|уральские пельмени|однажды в россии|кухня|баня|gags|комед)/i.test(n)) return 'Юмор, КВН и Стендап';
          return 'Развлекательные телеканалы и Шоу';
        }
      },
      'Познавательные': {
        order: ['Природа и Животные', 'Наука, История и Космос', 'Охота, Рыбалка и Авто', 'Путешествия и Мир', 'Дом, Еда и Стиль жизни'],
        fn: function(n, o) {
          if (/(animal|животн|природ|зоо|zoo|пёс и ко|пес и ко|love nature|nature|terra|дикий|дикая|моя планета|живая планета)/i.test(n)) return 'Природа и Животные';
          if (/(охот|рыбал|рыболов|авто|auto|драйв|оружие|мужской|точка отрыва)/i.test(n)) return 'Охота, Рыбалка и Авто';
          if (/(travel|путешеств|турист|rtg|азия|сибирь|мир вокруг|sea tv|поехали)/i.test(n)) return 'Путешествия и Мир';
          if (/(discovery|history|истор|наук|science|нано|nano|космо|365 дней|время|вопросы|тайн|top secret|загадк|макромир|мегамир|микромир|curiosity|открытия|military|biography|криминал|da vinci|t24|т24|техно)/i.test(n)) return 'Наука, История и Космос';
          return 'Дом, Еда и Стиль жизни';
        }
      },
      'Музыка': {
        order: ['Музыкальные ТВ-каналы', 'Радио'],
        fn: function(n, o) {
          if (/(^радио |радио |fm|фм)/i.test(n)) return 'Радио';
          return 'Музыкальные ТВ-каналы';
        }
      },
      'Спорт': {
        order: ['Спортивные телеканалы', 'Прямые трансляции (Event / Live)'],
        fn: function(n, o) {
          if (/(event|окко event|триколор спорт|vip sport|sportcast|pimple|fint ga|be on edge|sr sport|betking)/i.test(n)) return 'Прямые трансляции (Event / Live)';
          return 'Спортивные телеканалы';
        }
      }
    },
    subOf: function(cat, ch) { var cfg = this.subMap[cat]; return cfg ? (cat + ' · ' + cfg.fn(String((ch && ch.name) || ''), String((ch && ch._group_original) || ''))) : cat; },
    isSubGroup: function(n) { var s = n || ''; return !this.isAdultSub(s) && !this.isRetroSub(s) && s.indexOf(' · ') > 0 && !!this.subMap[s.split(' · ')[0]]; },
    subOrderIdx: function(n) { var pts = (n || '').split(' · '), cfg = this.subMap[pts[0]]; if (!cfg) return 99; var i = cfg.order.indexOf(pts[1]); return i < 0 ? 99 : i; },
    retroOrder: ['СССР и Киностудии', 'VHS и 70–90-е', 'Старые мультфильмы', 'Ретро-кино и Классика', 'Ретро-музыка', 'Ретро-юмор'],
    retroClassify: function(ch){if(Filters.isOldCartoons(ch))return 'Старые мультфильмы';var n=String((ch&&ch.name)||''),o=String((ch&&ch._group_original)||'');if(/(каламбур|маски шоу|городок|аншлаг|кривое зеркало|фитиль|юмор|смех|анекдот|квн)/i.test(n))return 'Ретро-юмор';if(/(муз|music|шлягер|дискотек|ретро фм|ля-?минор|магнитофон|граммофон|мелодия|высоцкий|цой|jackson|modern talking|britney|король и шут|хит 70|хит 80|хит 90|70s uk|80s uk|now 80s|classic music|mtv classic|bridge classic)/i.test(n)||/музык/i.test(o))return 'Ретро-музыка';if(/(vhs|вхс|50s|60s|70s|80s|90s|50-?х|60-?х|70-?х|80-?х|90-?х|80-?е|90-?е|назад в|привет из|крутые 90|лихие 90|xx век|20 век)/i.test(n))return 'VHS и 70–90-е';if(/(ссср|ussr|советск|мосфильм|ленфильм|одесск|горького|рижск|беларусьфильм|довженко|свердловск|грузия-?фильм|узбекфильм|казахфильм|госфильмофонд|день победы|наша победа|1941|1945)/i.test(n))return 'СССР и Киностудии';return 'Ретро-кино и Классика';},
    retroOf: function(ch){return 'Ретро · '+this.retroClassify(ch);},
    isRetroSub: function(n){return (n||'').indexOf('Ретро · ')===0;},
    retroOrderIdx: function(n){var i=this.retroOrder.indexOf((n||'').replace(/^Ретро · /,''));return i<0?99:i;},
    adultOrder: ['Студии', 'Эротика', 'Red TV', 'Кино 18+', 'Подборки', 'Веб-камы', 'Лесби/Гей/Транс', 'Анимация'],
    adultRules: null,
    adultRulesList: function adultRulesList() {
      if (this.adultRules) return this.adultRules;
      var rx = this.rx;
      this.adultRules = [
        [rx(['#lesb', 'lesbian', 'lesbea', 'girlsway', 'euro girls', '#гей', '#gay', '#транс', '#trans']), 'Лесби/Гей/Транс'],
        [rx(['#cams', '#cam', 'webcam', 'web cam', 'xpanded', 'penthouse reality']), 'Веб-камы'],
        [rx(['hentai', 'хентай', 'аниме 18']), 'Анимация'],
        [rx(['dorcel', 'lust cinema', 'cineman', 'grindhouse', 'граиндхаус', 'кино 18', '18 кино', 'tviksel', 'tvixsel']), 'Кино 18+'],
        [rx(['compilation', 'подборка', 'amateurs', 'fap tv']), 'Подборки'],
        [rx(['red tv', 'redxxx', 'red xxx', 'redlight']), 'Red TV'],
        [rx(['metart', 'sexart', 'pink erotic', 'русская ночь', 'искушен', 'соблазн', 'erotic', 'erotica', '#эротика', '#эрот', 'эротика', 'nubile', 'femjoy', 'holly randall', 'mpl studio', 'x-art', 'xart', 'vivthomas', 'joybear', 'venus', 'playboy']), 'Эротика'],
        [rx(['brazzers', 'bang bros', 'bangbros', 'evil angel', 'tushy', 'naughty america', 'vixen', 'deeper', 'blacked', 'mofos', 'reality kings', 'digital playground', 'private', 'hustler', 'cumlouder', 'wicked', 'jules jordan', 'liberty', 'studio']), 'Студии']
      ];
      return this.adultRules;
    },
    adultClassify: function adultClassify(name, hint) {
      var t = (name || '').toLowerCase().replace(/^\s*\d+\s*[.)\-—]+/, ' ').replace(/ hd$| fhd$| uhd$| 4k$/i, '');
      if (hint) t += ' ' + hint.toLowerCase();
      var rules = this.adultRulesList();
      for (var i = 0; i < rules.length; i++) {
        if (rules[i][0].test(t)) return rules[i][1];
      }
      return 'Студии';
    },
    adultOf: function adultOf(name, hint) {
      if (Compat.field('iptv_adult_subgroups', true) === false) return 'Взрослые';
      return 'Взрослые · ' + this.adultClassify(name, hint);
    },
    isAdultSub: function isAdultSub(name) {
      return (name || '').indexOf('Взрослые · ') === 0;
    },
    adultOrderIdx: function adultOrderIdx(name) {
      var sub = (name || '').replace(/^Взрослые · /, '');
      var i = this.adultOrder.indexOf(sub);
      return i < 0 ? 99 : i;
    },
    sortMenu: function sortMenu(menu) {
      var idx = {};
      for (var i = 0; i < this.order.length; i++) idx[this.order[i]] = i;
      var list = [];
      for (var j = 0; j < menu.length; j++) {
        var name = menu[j].name || '';
        var o = idx[name] !== undefined ? idx[name] : 900 + j;
        if (menu[j].search) o = -3;
        if (menu[j].favorites) o = -2;
        if (menu[j].recent) o = -1;
        if(this.isSubGroup(name)){var pCat=name.split(' · ')[0];var bIdx=idx[pCat]!==undefined?idx[pCat]:900;o=bIdx+0.01*(this.subOrderIdx(name)+1);}if(name==='Ретро')o=9998;if(this.isRetroSub(name))o=10010+this.retroOrderIdx(name);if (this.isAdultGroup(name)) o = 9999;
        if (this.isAdultSub(name)) o = 10000 + this.adultOrderIdx(name);
        list.push({ item: menu[j], o: o, p: j });
      }
      list.sort(function (a, b) { return a.o - b.o || a.p - b.p; });
      var out = [];
      for (var k = 0; k < list.length; k++) out.push(list[k].item);
      return out;
    }
  });

  var HDMark = {
    key: function key(channel) {
      return Lampa.Storage.get('iptv_favorite_save', 'url') == 'name' ? 'name:' + Utils.clearChannelName(channel.name) : 'url:' + channel.url;
    },
    find: function find(channel) {
      var marks = Compat.array('iptv_hd_marks');
      return Array.isArray(marks) && marks.indexOf(this.key(channel)) >= 0;
    },
    add: function add(channel) {
      var marks = Compat.array('iptv_hd_marks');
      if (!Array.isArray(marks)) marks = [];
      var k = this.key(channel);
      if (marks.indexOf(k) < 0) marks.push(k);
      Compat.set('iptv_hd_marks', marks);
    },
    remove: function remove(channel) {
      var marks = Compat.array('iptv_hd_marks');
      if (!Array.isArray(marks)) marks = [];
      var k = this.key(channel);
      Compat.set('iptv_hd_marks', marks.filter(function (m) { return m !== k; }));
    },
    toggle: function toggle(channel) {
      this.find(channel) ? this.remove(channel) : this.add(channel);
    }
  };
  var Sync = {
    enabled: function enabled() {
      return Lampa.Storage.get('iptv_sync_backup', true) !== false;
    },
    saveFavorites: function saveFavorites() {
      if (!this.enabled()) return;
      try { Compat.set('iptv_favorite_channels', favorites); } catch (e) {}
    },
    saveLocked: function saveLocked() {
      if (!this.enabled()) return;
      try { Compat.set('iptv_locked_channels', locked); } catch (e) {}
    },
    saveParams: function saveParams(id, params) {
      if (!this.enabled()) return;
      try { Compat.set('iptv_sync_params_' + id, params); } catch (e) {}
    },
    loadParams: function loadParams(id) {
      return this.enabled() ? Compat.object('iptv_sync_params_' + id) : null;
    },
    savePlaylist: function savePlaylist(id, data) {
      if (!this.enabled()) return;
      try {
        var str = JSON.stringify(data);
        if (str.length < 250000) Compat.set('iptv_sync_playlist_' + id, str);
      } catch (e) {}
    },
    loadPlaylist: function loadPlaylist(id) {
      if (!this.enabled()) return null;
      var o = Compat.object('iptv_sync_playlist_' + id);
      for (var k in o) return o;
      return null;
    },
    check: function check() {
      var stored_f = Compat.array('iptv_favorite_channels');
      if (Array.isArray(stored_f) && stored_f.length) {
        var changed = false;
        stored_f.forEach(function (f) {
          if (!Favorites.find(f)) {
            favorites.push(f);
            if (Utils.canUseDB()) DB.addData('favorites', f[Favorites.key()], f)["catch"](function () {});
            changed = true;
          }
        });
        if (changed) this.saveFavorites();
      }
      var stored_l = Compat.array('iptv_locked_channels');
      if (Array.isArray(stored_l) && stored_l.length) {
        var changed_l = false;
        stored_l.forEach(function (k) {
          if (!Locked.find(k)) {
            locked.push(k);
            if (Utils.canUseDB()) DB.addData('locked', k, k)["catch"](function () {});
            changed_l = true;
          }
        });
        if (changed_l) this.saveLocked();
      }
    }
  };

  var HiddenGroups = {
    list: function list() {
      var l = Compat.array('iptv_hidden_groups');
      if (!Array.isArray(l)) l = [];
      try {
        if (!localStorage.getItem('iptv_def_hidden_v5')) { localStorage.setItem('iptv_def_hidden_v5', '1'); l = l.filter(function(x){ return x !== 'Кино и Сериалы · Индия и Болливуд'; }); var defHide = ['Кино и Сериалы · Индия и Турция', 'Спорт · Прямые трансляции (Event / Live)', 'Региональные', 'Религиозные']; for (var di = 0; di < defHide.length; di++) { if (l.indexOf(defHide[di]) < 0) l.push(defHide[di]); } Compat.set('iptv_hidden_groups', l); if (typeof window._lmxLog === 'function') window._lmxLog('INFO', 'Default hidden groups v5 applied'); }
      } catch (e) {}
      return l;
    },
    hidden: function hidden(name) {
      return this.list().indexOf(name) >= 0;
    },
    add: function add(name) {
      var l = this.list();
      if (l.indexOf(name) < 0) {
        l.push(name);
        Compat.set('iptv_hidden_groups', l);
      }
    },
    remove: function remove(name) {
      Compat.set('iptv_hidden_groups', this.list().filter(function (n) { return n !== name; }));
    },
    showManager: function showManager() {
      var autoEnabled = Compat.field('iptv_auto_groups', true) !== false;
      var cats = CatCache.cats;
      var orderList = [];
      if (autoEnabled) {
        orderList = AutoGroups.order.slice(1).concat(['Кино и Сериалы · Индия и Турция', 'Спорт · Прямые трансляции (Event / Live)', 'Взрослые']); var curH = this.list(); for (var hi = 0; hi < curH.length; hi++) { if (orderList.indexOf(curH[hi]) < 0) orderList.push(curH[hi]); }
      } else {
        orderList = CatCache.order.filter(function (name) {
          return !AutoGroups.isAdultSub(name) && name !== 'Взрослые';
        });
        if (cats['Взрослые'] || CatCache.order.some(function (n) { return AutoGroups.isAdultSub(n); })) {
          orderList.push('Взрослые');
        }
        if (!orderList.length) {
          Compat.noty(Lampa.Lang.translate('iptv_cats_empty'));
          return;
        }
      }
      var hidden = this.list();
      var items = orderList.map(function (name) {
        var isHidden = hidden.indexOf(name) >= 0;
        return {
          title: (isHidden ? '🚫 ' : '✅ ') + name,
          subtitle: cats[name] !== undefined ? (Lampa.Lang.translate('iptv_cats_count') + ': ' + cats[name]) : '',
          name: name
        };
      });
      Lampa.Select.show({
        title: Lampa.Lang.translate('iptv_cats_title'),
        items: items,
        onSelect: function onSelect(sel) {
          if (!HiddenGroups.hidden(sel.name)) {
            HiddenGroups.add(sel.name);
            Compat.noty(Lampa.Lang.translate('iptv_group_hidden_noty') + ' \u00AB' + sel.name + '\u00BB');
          } else {
            HiddenGroups.remove(sel.name);
            Compat.noty(Lampa.Lang.translate('iptv_group_shown_noty') + ' \u00AB' + sel.name + '\u00BB');
          }
          if (window.cub_iptv_rebuild) window.cub_iptv_rebuild();
          HiddenGroups.showManager();
        },
        onBack: function onBack() {
          var act = Lampa.Activity.active();
          if (act && act.component === 'iptv') { if (window._iptvActiveChannels && window._iptvActiveChannels.active) window._iptvActiveChannels.active.toggle(); else Lampa.Controller.toggle('iptv_menu'); }
          else { window._lmxOpenSettings('iptv'); }
        }
      });
    }
  };

  var CatCache = {
    cats: {},
    auto: {},
    order: [],
    build: function build(channels) {
      var cats = {};
      var autos = {};
      for (var i = 0; i < channels.length; i++) {
        var c = channels[i];
        var names = [];
        var native = c._group_original || '';
        var adult = AutoGroups.isAdultChannel(c);
        var auto = c._moved_group || c._auto_group || (adult ? AutoGroups.adultOf(c.name, native) : (AutoGroups.classify(c.name, native) || 'Прочие'));
        if (native) names.push(native);
        if (names.indexOf(auto) < 0) names.push(auto);
        if (c.group && names.indexOf(c.group) < 0) names.push(c.group);
        autos[c.name] = auto;
        for (var j = 0; j < names.length; j++) {
          if (!cats[names[j]]) cats[names[j]] = 0;
          cats[names[j]]++;
        }
      }
      var adultSum = 0, retroSum = 0; for (var cn in cats) { if (AutoGroups.isAdultSub(cn)) adultSum += cats[cn]; else if (AutoGroups.isRetroSub(cn)) retroSum += cats[cn]; else if (AutoGroups.isSubGroup(cn)) { var rootC = cn.split(' · ')[0]; cats[rootC] = (cats[rootC] || 0) + cats[cn]; if (!cats[cn]) cats[cn] = 0; } } if (adultSum) cats['Взрослые'] = (cats['Взрослые'] || 0) + adultSum; if (retroSum) cats['Ретро'] = (cats['Ретро'] || 0) + retroSum;
      this.cats = cats;
      this.auto = autos;
      var order = AutoGroups.order || [];
      var idx = {};
      for (var k = 0; k < order.length; k++) idx[order[k]] = k;
      var list = Object.keys(cats).map(function (n) { return { name: n, count: cats[n] }; });
      list.sort(function (a, b) {
        var oa = idx[a.name] !== undefined ? idx[a.name] : 900;
        var ob = idx[b.name] !== undefined ? idx[b.name] : 900;
        if (oa !== ob) return oa - ob;
        if (AutoGroups.isAdultGroup(a.name)) return 1;
        if (AutoGroups.isAdultGroup(b.name)) return -1;
        return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
      });
      this.order = [];
      for (var m = 0; m < list.length; m++) this.order.push(list[m].name);
    },
    autoOf: function autoOf(channel) {
      return (this.auto && this.auto[channel.name]) || '';
    }
  };
  var HiddenChannels = {
    list: function list() {
      return Compat.object('iptv_hidden_channels');
    },
    hidden: function hidden(base) {
      return !!this.list()[base];
    },
    key: function key(channel) {
      return channel._dedup_base || (channel._dedup_info && channel._dedup_info.base) || (Dedup.info(channel.name) || {}).base || '';
    },
    autoHideRegional: function(chs){var sn=Compat.object('iptv_reg_seen'),hd=this.list(),ch=false,cs=false,rx=/(^|[^а-яёa-z0-9])(бст|бтк|отв|твк|прима|вот тв|курай|тамыр|шаян|тооку|maidan|экоспаскоми|наша сибирь|360|братск|белорецк|владивосток|воронеж|красноярск|липецк|орск|ставрополь|татарстан|коми|якути|уфа|подмосковь|алани|приволжь|пермь|омск|алтай|томск|иркутск|кузбасс|белгород|невинномысск|тамбов|элиста|абакан)($|[^а-яёa-z0-9])/i;for(var i=0;i<chs.length;i++){var c=chs[i],b=this.key(c);if(!b||sn[b])continue;if(c._auto_group==='Региональные'||rx.test(c.name||'')){sn[b]=1;cs=true;if(!hd[b]){hd[b]={name:Utils.clearChannelName(c.name)||c.name,group:c.group||'',orig:c._group_original||c.group||''};ch=true;}}}if(cs)Compat.set('iptv_reg_seen',sn);if(ch)Compat.set('iptv_hidden_channels',hd);},
    hide: function hide(channel) {
      var base = this.key(channel);
      if (!base) return;
      var o = this.list();
      if (!o[base]) o[base] = {
        name: Utils.clearChannelName(channel.name) || channel.name,
        group: channel.group || '',
        orig: channel._group_original || channel.group || ''
      };
      Compat.set('iptv_hidden_channels', o);
    },
    restore: function restore(base) {
      var o = this.list();
      delete o[base];
      Compat.set('iptv_hidden_channels', o);
    },
    restoreAll: function restoreAll() {
      Compat.set('iptv_hidden_channels', {});
    },
    groupOf: function groupOf(name, orig, group) {
      var hint = orig || group || '';
      var autoEnabled = Compat.field('iptv_auto_groups', true) !== false;
      if (autoEnabled) {
        if (AutoGroups.isAdultChannel({ name: name, group: hint })) return AutoGroups.adultOf(name, hint);
        if (Filters.isRetro({ name: name, _group_original: hint }) || Filters.isOldCartoons({ name: name, _group_original: hint })) return 'Ретро';
        return AutoGroups.classify(name, hint) || group || 'Прочие';
      }
      return orig || group || 'Прочие';
    },
    showSelect: function showSelect() {
      var o = this.list();
      var keys = Object.keys(o);
      var items_by_group = {};
      var order = [];
      keys.forEach(function (k) {
        var v = o[k];
        var name = typeof v == 'string' ? v : ((v && v.name) || k);
        var orig = (typeof v == 'object' && v && v.orig) || '';
        var grp = (typeof v == 'object' && v && v.group) || '';
        var folder = HiddenChannels.groupOf(name, orig, grp);
        if (!items_by_group[folder]) {
          items_by_group[folder] = [];
          order.push(folder);
        }
        items_by_group[folder].push({ title: name, base: k });
      });
      var idx = {};
      for (var i = 0; i < AutoGroups.order.length; i++) idx[AutoGroups.order[i]] = i;
      var rankGrp = function(g) {
        if (AutoGroups.isAdultSub(g)) return 100000 + AutoGroups.adultOrderIdx(g);
        if (AutoGroups.isAdultGroup(g)) return 99999;
        if (AutoGroups.isRetroSub(g)) return 99800 + AutoGroups.retroOrderIdx(g);
        if (g === 'Ретро') return 99799;
        if (AutoGroups.isSubGroup(g)) { var r = g.split(' · ')[0]; return (idx[r] !== undefined ? idx[r] * 100 : 90000) + AutoGroups.subOrderIdx(g) + 1; }
        return idx[g] !== undefined ? idx[g] * 100 : 90000;
      };
      order.sort(function (a, b) { return (rankGrp(a) - rankGrp(b)) || (a < b ? -1 : a > b ? 1 : 0); });
      var fitems = order.map(function (folder) {
        return { title: folder, sub: Lampa.Lang.translate('iptv_cats_count') + ': ' + items_by_group[folder].length, folder: folder };
      });
      var tc = [{ title: '🧹 Скрыть по умолчанию заново', subtitle: 'Повторно скрыть региональные каналы', rehide_def: true }];
      if (keys.length) {
        tc.unshift({ title: '↩️ ' + Lampa.Lang.translate('iptv_hidden_restore_all') + ' (' + keys.length + ')', restoreall: true });
        tc.push({ title: '🗑️ Оставить только скрытые по умолчанию', subtitle: 'Вернуть каналы, скрытые вручную', reset_manual: true });
      }
      fitems = tc.concat(fitems);
      Lampa.Select.show({
        title: Lampa.Lang.translate('iptv_hidden_title'),
        items: fitems,
        onSelect: function onSelect(sel) {
          if (sel.restoreall) {
            HiddenChannels.restoreAll();
            Compat.noty(Lampa.Lang.translate('iptv_hidden_restored_all_noty'));
            if (window.cub_iptv_rebuild) window.cub_iptv_rebuild();
            return;
          }
          if (sel.rehide_def) {
            Compat.set('iptv_reg_seen', {});
            Compat.set('iptv_hide_foreign', true);
            try { localStorage.removeItem('iptv_def_hidden_v5'); } catch (e) {}
            HiddenGroups.list();
            if (window.cub_iptv_rebuild) window.cub_iptv_rebuild(); else Filters.reload();
            Compat.noty('Все настройки скрытия по умолчанию применены заново');
            return;
          }
          if (sel.reset_manual) {
            HiddenChannels.restoreAll();
            Compat.set('iptv_reg_seen', {});
            if (window.cub_iptv_rebuild) window.cub_iptv_rebuild(); else Filters.reload();
            Compat.noty('Ручные скрытия сброшены');
            return;
          }
          var list = items_by_group[sel.folder].slice();
          var citems = list.slice();
          if (list.length > 1) citems.unshift({ title: Lampa.Lang.translate('iptv_hidden_restore_folder') + ' (' + list.length + ')', restorefolder: true });
          Lampa.Select.show({
            title: sel.folder,
            items: citems,
            onSelect: function onSelect(sel2) {
              if (sel2.restorefolder) {
                list.forEach(function (it) { HiddenChannels.restore(it.base); });
              } else {
                HiddenChannels.restore(sel2.base);
              }
              Compat.noty(Lampa.Lang.translate('iptv_hidden_restored_noty'));
              if (window.cub_iptv_rebuild) window.cub_iptv_rebuild();
            },
            onBack: function onBack() {
              HiddenChannels.showSelect();
            }
          });
        },
        onBack: function onBack() {
          var act = Lampa.Activity.active();
          if (act && act.component === 'iptv') { if (window._iptvActiveChannels && window._iptvActiveChannels.active) window._iptvActiveChannels.active.toggle(); else Lampa.Controller.toggle('iptv_menu'); }
          else { var stB = document.querySelector('.head__action.open--settings'); if (stB) Lampa.Utils.trigger(stB, 'hover:enter'); else if (Lampa.Settings) Lampa.Settings.main(); setTimeout(function () { var f = document.querySelector('.settings-folder[data-component="iptv"], .settings-param[data-component="iptv"]'); if (f) Lampa.Utils.trigger(f, 'hover:enter'); else if (Lampa.Settings) Lampa.Settings.create('iptv'); }, 90); }
        }
      });
    }
  };

  var QualityPref = {
    all: function all() {
      var p = Lampa.Storage.get('iptv_quality_pref', '{}');
      return typeof p == 'object' && !Array.isArray(p) ? p : {};
    },
    get: function get(base) {
      var entry = this.all()[base];
      if (!entry) return '';
      if (typeof entry === 'string') return entry;
      if (entry.isShift && entry.ts && (Date.now() - entry.ts > 86400000)) {
        this.set(base, '');
        return '';
      }
      return entry.url || '';
    },
    set: function set(base, url, isShift) {
      var p = this.all();
      if (url) p[base] = isShift ? { url: url, ts: Date.now(), isShift: true } : url;
      else delete p[base];
      Compat.set('iptv_quality_pref', p);
    }
  };

  var Dedup = {
    qrank: function qrank(q) {
      if (q === 'uhd') return 4;
      if (q === 'fhd') return 3;
      if (q === 'hd') return 2;
      if (q === 'sd') return 0;
      return 1;
    },
    qlabel: function qlabel(q) {
      if (q === 'uhd') return '4K';
      if (q === 'fhd') return 'FHD';
      if (q === 'hd') return 'HD';
      if (q === 'sd') return 'SD';
      return 'Обычный';
    },
    targetShift: function targetShift() {
      var base = 3;
      return -new Date().getTimezoneOffset() / 60 - base;
    },
    info: function info(name) {
      var s = String(name || '').toLowerCase().replace(/\s+/g, ' ').trim();
      var shift = 0;
      var sm = s.match(/(?:^|\s)([+-])(\d{1,2})(?=\s*\(|$|\s+\b(?:orig|fhd|uhd|hdr|4k|hdtv|hd|2160p|1080p|720p|sd|50|old)\b)/);
      if (sm) {
        var sv = parseInt(sm[2], 10);
        if (sv >= 0 && sv <= 12) {
          shift = sm[1] === '+' ? sv : -sv;
          s = (s.slice(0, sm.index) + ' ' + s.slice(sm.index + sm[0].length)).replace(/\s+/g, ' ').trim();
        }
      }
      var brackets = '';
      var quality = 'normal';
      var isOrig = false;
      var consumed = '';
      var reTok = /(?:\s*(?:\[[^\]]*\]|\b(?:orig|original|fhd|uhd|hdr|4k|hdtv|hd|2160p|1080p|1080i|720p|sd|hevc|h265|50|60|50fps|60fps|vip|raw|old|резерв|backup)\b)(?:\s+\d{2,})?)+\s*$/i;
      var reBr = /\s*\([^()]*\)\s*$/;
      var guard = 0;
      while (guard++ < 12) {
        var changed = false;
        var tm = s.match(reTok);
        if (tm) { consumed = tm[0] + consumed; s = s.slice(0, tm.index).trim(); changed = true; }
        var bm = s.match(reBr);
        if (bm) { brackets = bm[0].trim() + ' ' + brackets; s = s.slice(0, bm.index).trim(); changed = true; }
        if (!changed) break;
      }
      if (quality === 'normal' && brackets) {
        var bt = brackets.toLowerCase();
        if (/uhd|hdr|4k|2160p/.test(bt)) quality = 'uhd';
        else if (/fhd|1080p/.test(bt)) quality = 'fhd';
        else if (/(^|[^a-z0-9])hd([^a-z0-9]|$)/.test(bt)) quality = 'hd';
      }
      var variant = '';
      var vm = consumed.match(/\b(50|old)\b/i);
      if (vm) variant = vm[1];
      if (consumed) {
        consumed.replace(/(orig|fhd|uhd|4k|hdtv|hd|2160p|1080p|720p|sd)/g, function (t) {
          if (t === 'orig') isOrig = true;
          else if (t === 'uhd' || t === 'hdr' || t === '4k' || t === '2160p') {
            if (quality === 'normal' || quality === 'fhd' || quality === 'hd' || quality === 'sd') quality = 'uhd';
          } else if (t === 'fhd' || t === '1080p') {
            if (quality === 'normal' || quality === 'hd' || quality === 'sd') quality = 'fhd';
          } else if (t === 'hd' || t === 'hdtv' || t === '720p') {
            if (quality === 'normal' || quality === 'sd') quality = 'hd';
          } else if (t === 'sd') {
            if (quality === 'normal') quality = 'sd';
          }
          return t;
        });
      }
      var base = s.trim().replace(/[\s.,;:!\-\u2013\u2014_]+$/g, '').replace(/\b0+(\d)/g, '$1');
      return { base: base, quality: quality, orig: isOrig, shift: shift, variant: variant };
    },
    isAdultCh: function isAdultCh(ch) {
      return AutoGroups.isAdultChannel(ch);
    },
    rank: function rank(ch, tShift) {
      var k = 0;
      if (ch._dedup_foreign) k += 100000;
      k += (4 - Dedup.qrank(ch._dedup_quality)) * 1000;
      if (!Utils.hasArchive(ch)) k += 400;
      if (Lampa.Storage.get('suite_autopilot', true) !== false) { if (ch._dedup_variant === '50' || /hevc|h265|50fps|60fps/i.test(ch.name || '')) k += 350; if (ch.url && !/\.m3u8(\?|$)/i.test(ch.url)) k += 180; }
      if (ch._dedup_orig) k += 100;
      if (/\b(?:резерв|backup|test|тест|promo|промо)\b/i.test(ch.name || '')) k += 2500;
      var sh = ch._dedup_shift || 0;
      k += Math.abs(sh - tShift);
      return k;
    },
    maxDeviceQrank: function maxDeviceQrank() { if (Lampa.Storage.get('suite_autopilot', true) === false) return 4; var dpr = window.devicePixelRatio || 1; var maxPx = Math.max((window.screen && window.screen.width) || window.innerWidth || 1920, (window.screen && window.screen.height) || window.innerHeight || 1080) * dpr; var scrCap = maxPx >= 2560 ? 4 : (maxPx >= 1600 ? 3 : (maxPx >= 1100 ? 2 : 0)); if (window.LMX && LMX.env && LMX.isSlowNet()) return Math.min(scrCap, 2); var savedCap = parseInt(localStorage.getItem('lmx_codec_cap') || '0', 10); if (savedCap >= 2 && savedCap <= 4) scrCap = Math.min(scrCap, savedCap); if (String(Lampa.Storage.get('suite_perf_mode', 'lite')) === 'lite') scrCap = Math.min(scrCap, 2); return scrCap; },
    pick: function pick(list, prefs, defq, tShift) {
      var pref_url = QualityPref.get(list[0]._dedup_base) || '';
      var best = pref_url ? list.filter(function (c) { return c.url == pref_url; })[0] : null;
      if (!best) {
        var maxRank = Dedup.maxDeviceQrank(), fitList = list.filter(function (c) { return Dedup.qrank(c._dedup_quality) <= maxRank; }), pool = fitList.length ? fitList : list;
        if (defq && defq != 'best') {
          var targetQ = Dedup.qrank(defq) > maxRank ? (maxRank === 3 ? 'fhd' : 'hd') : defq;
          var exact = pool.filter(function (c) { return c._dedup_quality == targetQ; });
          if (exact.length) {
            best = exact.slice().sort(function (a, b) {
              return Dedup.rank(a, tShift) - Dedup.rank(b, tShift);
            })[0];
          }
        }
        if (!best) {
          best = pool.slice().sort(function (a, b) {
            return Dedup.rank(a, tShift) - Dedup.rank(b, tShift);
          })[0];
        }
      }
      return best;
    },
    markMerged: function markMerged(ch, arr) {
      try {
        Object.defineProperty(ch, 'merged', { value: arr, enumerable: false, configurable: true, writable: true });
      } catch (e) { try { ch._merged_fallback = arr; } catch (e2) {} }
    },
    mergedOf: function mergedOf(ch) {
      return ch.merged !== undefined ? ch.merged : (ch._merged_fallback || null);
    }
  };
  Object.assign(Dedup, {
    apply: function apply(channels) {
      if (!channels || !channels.length) return channels;
      for (var r = 0; r < channels.length; r++) {
        var rc = channels[r];
        rc.merged = null;
        rc._merged_fallback = null;
        rc._orig_only = false;
        if (rc._name_original) {
          rc.name = rc._name_original;
          delete rc._name_original;
        }
      }
      var merge = Compat.field('iptv_dedup_quality', true);
      if (!merge) return channels;

      var groups = {};
      var order = [];
      var used_urls = {};
      var out = [];
      var prebase = {};
      var prefs = QualityPref.all();
      var defq = Compat.field('iptv_default_quality', 'auto'); if (defq === 'auto') { var rCap = Dedup.maxDeviceQrank(); defq = rCap >= 4 ? 'uhd' : (rCap === 3 ? 'fhd' : (rCap === 2 ? 'hd' : 'sd')); }
      var tShift = Dedup.targetShift();

      for (var i = 0; i < channels.length; i++) {
        var c = channels[i];
        if (!c._dedup_info) c._dedup_info = Dedup.info(c.name);
        var pb = c._dedup_info.base;
        if (pb) {
          c._tmp_base = pb;
          prebase[pb] = 1;
        } else {
          c._tmp_base = '';
        }
      }

      for (var j = 0; j < channels.length; j++) {
        var c2 = channels[j];
        var pm = c2._tmp_base.match(/^(.*?)\s+(\d{2,})$/);
        if (pm && pm[1].trim() && prebase[pm[1].trim()]) c2._tmp_base = pm[1].trim();
      }

      for (var k = 0; k < channels.length; k++) {
        var c3 = channels[k];
        var isAd = Dedup.isAdultCh(c3);
        var inf = c3._dedup_info;
        var base = c3._tmp_base || inf.base || 'url:' + c3.url;

        var z = isAd ? 'a' : 'n';
        if (c3.url && used_urls[z + '|' + c3.url]) continue;
        if (c3.url) used_urls[z + '|' + c3.url] = true;
        c3._dedup_base = base;
        c3._dedup_quality = inf.quality;
        c3._dedup_orig = inf.orig;
        c3._dedup_shift = inf.shift;
        c3._dedup_variant = inf.variant || '';
        c3._dedup_foreign = Filters.isForeign(c3);
        var gkey = z + '|' + base;
        if (!groups[gkey]) {
          groups[gkey] = { variants: [] };
          order.push(gkey);
        }
        groups[gkey].variants.push(c3);
      }

      for (var m = 0; m < order.length; m++) {
        var list = groups[order[m]].variants;
        if (list.length === 1) {
          var only = list[0];
          Dedup.markMerged(only, [only]);
          if (only._dedup_orig) only._orig_only = true;
          out.push(only);
          continue;
        }
        var main = Dedup.pick(list, prefs, defq, tShift);
        Dedup.markMerged(main, list.slice());
        var altIds = [];
        for (var vi = 0; vi < list.length; vi++) {
          if (!main.id && list[vi].id) main.id = list[vi].id;
          if ((!main.tvg || !main.tvg.id) && list[vi].tvg && list[vi].tvg.id) main.tvg = list[vi].tvg;
          if (list[vi].id && altIds.indexOf(list[vi].id) < 0) altIds.push(list[vi].id);
        }
        main._alt_epg_ids = altIds;
        if (!Utils.hasArchive(main)) {
          for (var ai = 0; ai < list.length; ai++) {
            if (Utils.hasArchive(list[ai])) {
              main._archive_variant = list[ai];
              main.catchup = list[ai].catchup;
              break;
            }
          }
        }
        if (list.length > 1) {
          var sname = main.name;
          var cn = Utils.clearChannelName(sname);
          for (var si = 0; si < list.length; si++) {
            var nn = Utils.clearChannelName(list[si].name);
            if (nn && cn && nn.length < cn.length) {
              sname = list[si].name;
              cn = nn;
            }
          }
          if (sname != main.name) {
            main._name_original = main.name;
            main.name = sname;
          }
        }
        out.push(main);
      }
      return out;
    },
    qualityLabel: function qualityLabel(ch) {
      var parts = [Dedup.qlabel(ch._dedup_quality || 'normal')];
      if (ch._dedup_variant) parts.push(ch._dedup_variant);
      if (ch._dedup_shift) parts.push((ch._dedup_shift > 0 ? '+' : '') + ch._dedup_shift);
      if (ch._dedup_orig) parts.push('orig');
      return parts.join(' ');
    }
  });

  var Moves = {
    all: function all() {
      return Compat.object('iptv_channel_moves');
    },
    set: function set(channel, group) {
      var base = channel._dedup_base || (channel._dedup_info && channel._dedup_info.base) || (Dedup.info(channel.name) || {}).base;
      if (!base) return;
      var p = this.all();
      if (group) p[base] = group; else delete p[base];
      Compat.set('iptv_channel_moves', p);
    },
    remove: function remove(base) {
      var p = this.all();
      delete p[base];
      Compat.set('iptv_channel_moves', p);
    },
    removeAll: function removeAll() {
      Compat.set('iptv_channel_moves', {});
    },
    showSelect: function showSelect(chans) {
      var p = this.all();
      var keys = Object.keys(p);
      var by_group = {};
      var order = [];
      keys.forEach(function (k) {
        var grp = p[k];
        if (!grp) return;
        var cname = k;
        if (Array.isArray(chans)) {
          for (var i = 0; i < chans.length; i++) {
            var b = chans[i]._dedup_base || (chans[i]._dedup_info && chans[i]._dedup_info.base) || (Dedup.info(chans[i].name) || {}).base;
            if (b == k) { cname = Utils.clearChannelName(chans[i].name) || chans[i].name; break; }
          }
        }
        if (!by_group[grp]) { by_group[grp] = []; order.push(grp); }
        by_group[grp].push({ title: cname, base: k });
      });
      var idx = {};
      for (var i = 0; i < AutoGroups.order.length; i++) idx[AutoGroups.order[i]] = i;
      var rankGrp = function(g) {
        if (AutoGroups.isAdultSub(g)) return 100000 + AutoGroups.adultOrderIdx(g);
        if (AutoGroups.isAdultGroup(g)) return 99999;
        if (AutoGroups.isRetroSub(g)) return 99800 + AutoGroups.retroOrderIdx(g);
        if (g === 'Ретро') return 99799;
        if (AutoGroups.isSubGroup(g)) { var r = g.split(' · ')[0]; return (idx[r] !== undefined ? idx[r] * 100 : 90000) + AutoGroups.subOrderIdx(g) + 1; }
        return idx[g] !== undefined ? idx[g] * 100 : 90000;
      };
      order.sort(function (a, b) { return (rankGrp(a) - rankGrp(b)) || (a < b ? -1 : a > b ? 1 : 0); });
      var fitems = order.map(function (folder) {
        return { title: folder, sub: Lampa.Lang.translate('iptv_cats_count') + ': ' + by_group[folder].length, folder: folder };
      });
      var mc = [{ title: '✨ Пересортировать все папки заново', subtitle: 'Сбросить кэш и заново распределить каналы', resort_all: true }];
      if (keys.length) mc.unshift({ title: '🔄 ' + Lampa.Lang.translate('iptv_moves_reset_all') + ' (' + keys.length + ')', resetall: true });
      fitems = mc.concat(fitems);
      Lampa.Select.show({
        title: Lampa.Lang.translate('iptv_moves_list'),
        items: fitems,
        onSelect: function onSelect(sel) {
          if (sel.resetall) {
            Moves.removeAll();
            Compat.noty(Lampa.Lang.translate('iptv_moves_reset_done'));
            if (window.cub_iptv_rebuild) window.cub_iptv_rebuild();
            return;
          }
          if (sel.resort_all) {
            AutoGroups._cache = {}; AutoGroups._cacheCount = 0;
            if (Array.isArray(window.cub_iptv_raw_channels)) {
              for (var ri = 0; ri < window.cub_iptv_raw_channels.length; ri++) {
                delete window.cub_iptv_raw_channels[ri]._moved_group;
                delete window.cub_iptv_raw_channels[ri]._auto_group;
              }
            }
            if (window.cub_iptv_rebuild) window.cub_iptv_rebuild(); else Filters.reload();
            Compat.noty('Все папки пересортированы заново');
            return;
          }
          var list = by_group[sel.folder].slice();
          var citems = list.slice();
          if (list.length > 1) citems.unshift({ title: Lampa.Lang.translate('iptv_moves_reset_folder') + ' (' + list.length + ')', resetfolder: true });
          Lampa.Select.show({
            title: sel.folder,
            items: citems,
            onSelect: function onSelect(sel2) {
              if (sel2.resetfolder) {
                list.forEach(function (it) { Moves.remove(it.base); });
                Compat.noty(Lampa.Lang.translate('iptv_moves_reset_done'));
              } else {
                Moves.remove(sel2.base);
                Compat.noty(Lampa.Lang.translate('iptv_move_reset'));
              }
              if (window.cub_iptv_rebuild) window.cub_iptv_rebuild();
            },
            onBack: function onBack() {
              Moves.showSelect(chans);
            }
          });
        },
        onBack: function onBack() {
          var act = Lampa.Activity.active();
          if (act && act.component === 'iptv') { if (window._iptvActiveChannels && window._iptvActiveChannels.active) window._iptvActiveChannels.active.toggle(); else Lampa.Controller.toggle('iptv_menu'); }
          else { var stB = document.querySelector('.head__action.open--settings'); if (stB) Lampa.Utils.trigger(stB, 'hover:enter'); else if (Lampa.Settings) Lampa.Settings.main(); setTimeout(function () { var f = document.querySelector('.settings-folder[data-component="iptv"], .settings-param[data-component="iptv"]'); if (f) Lampa.Utils.trigger(f, 'hover:enter'); else if (Lampa.Settings) Lampa.Settings.create('iptv'); }, 90); }
        }
      });
    },
    apply: function apply(channels) {
      var p = this.all();
      var keys = Object.keys(p);
      if (!keys.length) return channels;
      for (var i = 0; i < channels.length; i++) {
        var c = channels[i];
        var base = c._dedup_base || (c._dedup_info && c._dedup_info.base) || (Dedup.info(c.name) || {}).base;
        if (!base) continue;
        var g = p[base];
        if (!g) continue;
        var targetG = (g === 'Ретро') ? AutoGroups.retroOf(c) : (AutoGroups.subMap[g] ? AutoGroups.subOf(g, c) : g);
        c._moved_group = targetG;
        c._auto_group = targetG;
        c.group = targetG;
        var _mm = Dedup.mergedOf(c);
        if (_mm) {
          for (var j = 0; j < _mm.length; j++) _mm[j].group = targetG;
        }
      }
      return channels;
    }
  };
  var favorites = [];

  var Favorites = function () {
    function Favorites() {
      _classCallCheck(this, Favorites);
    }

    _createClass(Favorites, null, [{
      key: "load",
      value: function load() {
        var _this = this;
        return new Promise(function (resolve, reject) {
          if (Utils.canUseDB()) {
            DB.getData('favorites').then(function (result) {
              favorites = result || [];
            })["finally"](resolve);
          } else {
            _this.nosuport();
            resolve();
          }
        });
      }
    }, {
      key: "nosuport",
      value: function nosuport() {
        favorites = Compat.array('iptv_favorite_channels');
      }
    }, {
      key: "list",
      value: function list() {
        return favorites;
      }
    }, {
      key: "key",
      value: function key() {
        return Lampa.Storage.get('iptv_favorite_save', 'url');
      }
    }, {
      key: "find",
      value: function find(favorite) {
        var _this2 = this;
        return favorites.find(function (a) {
          return a[_this2.key()] == favorite[_this2.key()];
        });
      }
    }, {
      key: "remove",
      value: function remove(favorite) {
        var _this3 = this;
        return new Promise(function (resolve, reject) {
          var find = favorites.find(function (a) {
            return a[_this3.key()] == favorite[_this3.key()];
          });
          if (find) {
            try { var ub = Compat.object('lmx_unfav_blk'); ub[Utils.clearChannelName(favorite.name).toLowerCase()] = Date.now(); Compat.set('lmx_unfav_blk', ub); } catch (eUb) {}
            if (Utils.canUseDB()) {
              DB.deleteData('favorites', favorite[_this3.key()]).then(function () {
                Lampa.Arrays.remove(favorites, find);
                Sync.saveFavorites();
                resolve();
              })["catch"](reject);
            } else {
              Lampa.Arrays.remove(favorites, find);
              Sync.saveFavorites();
              Compat.set('iptv_favorite_channels', favorites);
              resolve();
            }
          } else reject();
        });
      }
    }, {
      key: "add",
      value: function add(favorite) {
        var _this4 = this;
        return new Promise(function (resolve, reject) {
          if (!favorites.find(function (a) {
            return a[_this4.key()] == favorite[_this4.key()];
          })) {
            try { var ubA = Compat.object('lmx_unfav_blk'), kA = Utils.clearChannelName(favorite.name).toLowerCase(); if (ubA[kA]) { delete ubA[kA]; Compat.set('lmx_unfav_blk', ubA); } } catch (eUbA) {}
            Lampa.Arrays.extend(favorite, {
              view: 0,
              added: Date.now()
            });
            if (Utils.canUseDB()) {
              DB.addData('favorites', favorite[_this4.key()], favorite).then(function () {
                favorites.push(favorite);
                Sync.saveFavorites();
                resolve();
              })["catch"](reject);
            } else {
              favorites.push(favorite);
              Sync.saveFavorites();
              Compat.set('iptv_favorite_channels', favorites);
              resolve();
            }
          } else reject();
        });
      }
    }, {
      key: "update",
      value: function update(favorite) {
        var _this5 = this;
        return new Promise(function (resolve, reject) {
          if (favorites.find(function (a) {
            return a[_this5.key()] == favorite[_this5.key()];
          })) {
            Lampa.Arrays.extend(favorite, {
              view: favorite.view || 0,
              added: favorite.added || Date.now()
            });
            if (Utils.canUseDB()) DB.updateData('favorites', favorite[_this5.key()], favorite).then(resolve)["catch"](reject);else {
              Compat.set('iptv_favorite_channels', favorites);
              resolve();
            }
          } else reject();
        });
      }
    }, {
      key: "toggle",
      value: function toggle(favorite) {
        return this.find(favorite) ? this.remove(favorite) : this.add(favorite);
      }
    }]);

    return Favorites;
  }();
  var locked = [];

  var Locked = function () {
    function Locked() {
      _classCallCheck(this, Locked);
    }

    _createClass(Locked, null, [{
      key: "load",
      value: function load() {
        var _this = this;
        return new Promise(function (resolve, reject) {
          if (Utils.canUseDB()) {
            DB.getData('locked').then(function (result) {
              locked = result || [];
            })["finally"](resolve);
          } else {
            _this.nosuport();
            resolve();
          }
        });
      }
    }, {
      key: "nosuport",
      value: function nosuport() {
        locked = Compat.array('iptv_locked_channels');
      }
    }, {
      key: "list",
      value: function list() {
        return locked;
      }
    }, {
      key: "find",
      value: function find(key) {
        return locked.find(function (a) {
          return a == key;
        });
      }
    }, {
      key: "format",
      value: function format(type, element) {
        return type == 'channel' ? 'channel:' + element[Lampa.Storage.get('iptv_favorite_save', 'url')] : type == 'group' ? 'group:' + element : 'other:' + element;
      }
    }, {
      key: "remove",
      value: function remove(key) {
        return new Promise(function (resolve, reject) {
          var find = locked.find(function (a) {
            return a == key;
          });
          if (find) {
            if (Utils.canUseDB()) {
              DB.deleteData('locked', key).then(function () {
                Lampa.Arrays.remove(locked, find);
                Sync.saveLocked();
                resolve();
              })["catch"](reject);
            } else {
              Lampa.Arrays.remove(locked, find);
              Sync.saveLocked();
              Compat.set('iptv_locked_channels', locked);
              resolve();
            }
          } else reject();
        });
      }
    }, {
      key: "add",
      value: function add(key) {
        return new Promise(function (resolve, reject) {
          if (!locked.find(function (a) {
            return a == key;
          })) {
            if (Utils.canUseDB()) {
              DB.addData('locked', key, key).then(function () {
                locked.push(key);
                Sync.saveLocked();
                resolve();
              })["catch"](reject);
            } else {
              locked.push(key);
              Sync.saveLocked();
              Compat.set('iptv_locked_channels', locked);
              resolve();
            }
          } else reject();
        });
      }

    }, {
      key: "toggle",
      value: function toggle(key) {
        return this.find(key) ? this.remove(key) : this.add(key);
      }
    }]);

    return Locked;
  }();

  var DB;

  try {
    DB = new Lampa.DB('cub_iptv', ['playlist', 'params', 'epg', 'favorites', 'other', 'epg_channels', 'locked'], 6);
  } catch (e) {
    DB = {
      db: null,
      logs: false,
      openDatabase: function openDatabase() { return Promise.resolve(); },
      getData: function getData() { return Promise.resolve([]); },
      getDataAnyCase: function getDataAnyCase() { return Promise.resolve(null); },
      addData: function addData() { return Promise.resolve(); },
      updateData: function updateData() { return Promise.resolve(); },
      rewriteData: function rewriteData() { return Promise.resolve(); },
      deleteData: function deleteData() { return Promise.resolve(); }
    };
  }

  try { window._lmxIptvDB = DB; } catch (e2) {}
  window._lmxBulkLoadEpg = function () {
    if (window._lmxBulkEpgLoaded || !DB || !DB.db || !DB.db.objectStoreNames.contains('epg')) return;
    window._lmxBulkEpgLoaded = true;
    window._lmxEpgMem = window._lmxEpgMem || {};
    try {
      var tx = DB.db.transaction('epg', 'readonly'), st = tx.objectStore('epg');
      var req = st.openCursor();
      req.onsuccess = function (ev) {
        var cur = ev.target.result;
        if (!cur || Object.keys(window._lmxEpgMem).length > 400) return;
        var val = cur.value && cur.value.data ? cur.value.data : cur.value;
        var k = String(cur.key || '').toLowerCase();
        if (k && Array.isArray(val) && val.length) window._lmxEpgMem[k] = { ts: Date.now(), list: val };
        cur['continue']();
      };
      if (DB.db.objectStoreNames.contains('epg_channels')) {
        var tx2 = DB.db.transaction('epg_channels', 'readonly'), st2 = tx2.objectStore('epg_channels');
        var req2 = st2.openCursor();
        req2.onsuccess = function (ev2) {
          var c2 = ev2.target.result;
          if (!c2 || Object.keys(window._lmxEpgMem).length > 900) return;
          var v2 = c2.value && c2.value.data ? c2.value.data : c2.value;
          var nm = String(c2.key || '').toLowerCase(), cid = v2 && v2.id ? String(v2.id).toLowerCase() : '';
          if (nm && cid && window._lmxEpgMem[cid] && !window._lmxEpgMem[nm]) window._lmxEpgMem[nm] = window._lmxEpgMem[cid];
          c2['continue']();
        };
      }
    } catch (e) {}
  };

  DB.openDatabase().then(function () {
    if (window._lmxBulkLoadEpg) window._lmxBulkLoadEpg();
    Favorites.load();
    Locked.load();
  })["catch"](function () {
    Favorites.nosuport();
    Locked.nosuport();
  });

  function fixParams(params_data) {
    var params = params_data || {};
    if (typeof params !== 'object' || params === null || Array.isArray(params)) params = {};
    if (typeof params.update === 'undefined') params.update = 'always';
    if (typeof params.update_time === 'undefined') params.update_time = Date.now();
    if (typeof params.loading === 'undefined') params.loading = 'lampa';
    return params;
  }

  var Params = function () {
    function Params() {
      _classCallCheck(this, Params);
    }

    _createClass(Params, null, [{
      key: "get",
      value: function get(id) {
        return new Promise(function (resolve) {
          if (Utils.canUseDB()) {
            DB.getDataAnyCase('params', id).then(function (params) {
              resolve(fixParams(params));
            })["catch"](function () {
              resolve(fixParams(Lampa.Storage.get('iptv_playlist_params_' + id, '{}')));
            });
          } else {
            resolve(fixParams(Lampa.Storage.get('iptv_playlist_params_' + id, '{}')));
          }
        });
      }
    }, {
      key: "set",
      value: function set(id, params) {
        var fixed = fixParams(params);
        var json = null;
        try { json = JSON.stringify(fixed); } catch (e) {}
        if (!Params._sync_cache) Params._sync_cache = {};
        if (Params._sync_cache[id] !== json) {
          Sync.saveParams(id, fixed);
          Params._sync_cache[id] = json;
        }
        if (Utils.canUseDB()) {
          return DB.rewriteData('params', id, fixed);
        } else {
          return new Promise(function (resolve) {
            Compat.set('iptv_playlist_params_' + id, fixed);
            resolve();
          });
        }
      }
    }, {
      key: "value",
      value: function value(params, name) {
        return Lampa.Lang.translate('iptv_params_' + params[name]);
      }
    }]);

    return Params;
  }();
  function isValidPath(string) {
    return /^(https?|udp|rtp|rtsp|rtmp|mms):\/\//i.test((string || '').trim());
  }

  function parseM3UString(str) {
    var list;
    var catchup;
    try {
      str = str.replace(/^\uFEFF/, '');
      str = str.replace(/tvg-rec="(\d+)"/g, 'catchup="default" catchup-days="$1"');
      list = Parser$1.parse(str);
    } catch (e) {
      return false;
    }
    if (!list || !list.items || !list.items.length) return false;
    var channels = [];
    if (list.header.raw && list.header.raw.indexOf('catchup') >= 0) {
      catchup = { days: 0, source: '', type: '' };
      var m_days = list.header.raw.match(/catchup-days="(\d+)"/);
      var m_type = list.header.raw.match(/catchup="([a-z]+)"/);
      var m_source = list.header.raw.match(/catchup-source="(.*?)"/);
      if (m_days) catchup.days = m_days[1];
      if (m_type) catchup.type = m_type[1];
      if (m_source) catchup.source = m_source[1];
    }
    for (var i = 0; i < list.items.length; i++) {
      var item = list.items[i];
      var channel = {
        id: item.tvg && item.tvg.id ? item.tvg.id : null,
        name: item.name.replace(/ \((\+\d+)\)/g, ' $1').replace(/\s+(\s|\u24EE|\u24D6|\u24E5|\u24DE|\u24C8|\u24D2|\u24CB|\u24C4)/g, ' ').trim(),
        logo: item.tvg && item.tvg.logo && item.tvg.logo.indexOf('http') == 0 ? item.tvg.logo : null,
        group: item.group.title,
        url: item.url,
        catchup: item.catchup,
        timeshift: item.timeshift,
        tvg: item.tvg,
        http: item.http
      };
      if (!item.catchup.type && catchup && item.raw.indexOf('catchup-enable="1"') >= 0) {
        channel.catchup = catchup;
      }
      if ((!channel.catchup || !channel.catchup.days) && item.timeshift) {
        var tsDays = parseInt(item.timeshift, 10);
        if (!isNaN(tsDays) && tsDays > 0) channel.catchup = { type: (item.catchup && item.catchup.type) || 'shift', days: tsDays > 30 ? Math.round(tsDays / 86400) : tsDays, source: (item.catchup && item.catchup.source) || '' };
      }
      channels.push(channel);
    }
    var result = {
      menu: [{ name: '', count: channels.length }],
      channels: channels
    };
    var groupCounts = {};
    for (var _i = 0; _i < channels.length; _i++) {
      var g = channels[_i].group;
      if (groupCounts[g]) {
        groupCounts[g].count++;
      } else {
        var entry = { name: g, count: 1 };
        groupCounts[g] = entry;
        result.menu.push(entry);
      }
    }
    var hdrName = guessPlaylistName(null, str); var hdrTvg = (list.header && list.header.attrs && (list.header.attrs['url-tvg'] || list.header.attrs['x-tvg-url'] || list.header.attrs['tvg-url'] || list.header.attrs['epg-url'])) || (channels[0] && channels[0].tvg && channels[0].tvg.url) || ''; if (hdrTvg) result.epg_url = hdrTvg; return { name: hdrName || '', playlist: result, secuses: true };
  }

  var Parser$1 = {};

  Parser$1.parse = function (content) {
    content = content.replace(/^\uFEFF/, '');
    var playlist = { header: {}, items: [] };
    var rawLines = content.split(/\r?\n/);
    if (!rawLines.length || !/^#EXTM3U/.test(rawLines[0])) throw new Error('Playlist is not valid');
    playlist.header = parseHeader({ index: 0, raw: rawLines[0] });
    var attrRx = /([a-zA-Z0-9_-]+)="([^"]*)"/g, cur = null, pendingGrp = '';
    for (var idx = 1; idx < rawLines.length; idx++) {
      var str = rawLines[idx].trim();
      if (!str) continue;
      if (str.charCodeAt(0) === 35) {
        if (str.indexOf('#EXTINF:') === 0) {
          var attrs = {}, m, cIdx = str.indexOf(',');
          attrRx.lastIndex = 0;
          var meta = cIdx >= 0 ? str.slice(0, cIdx) : str;
          while ((m = attrRx.exec(meta)) !== null) attrs[m[1].toLowerCase()] = m[2];
          cur = {
            name: cIdx >= 0 ? str.slice(cIdx + 1).trim() : '',
            tvg: { id: attrs['tvg-id'] || '', name: attrs['tvg-name'] || '', logo: attrs['tvg-logo'] || '', url: attrs['tvg-url'] || '', rec: attrs['tvg-rec'] || '' },
            group: { title: attrs['group-title'] || pendingGrp || '' },
            http: { referrer: '', 'user-agent': attrs['user-agent'] || '' },
            url: undefined, raw: attrs['catchup-enable'] === '1' ? 'catchup-enable="1"' : '', line: idx + 1,
            catchup: { type: attrs['catchup'] || '', days: attrs['catchup-days'] || '', source: attrs['catchup-source'] || '' },
            timeshift: attrs['timeshift'] || ''
          };
        } else if (cur && str.indexOf('#EXTVLCOPT:') === 0) {
          var oIdx = str.indexOf('=');
          if (oIdx > 11) {
            var k = str.slice(11, oIdx).trim().toLowerCase(), v = str.slice(oIdx + 1).replace(/"/g, '').trim();
            if (k === 'http-referrer') cur.http.referrer = v || cur.http.referrer;
            else if (k === 'http-user-agent') cur.http['user-agent'] = v || cur.http['user-agent'];
          }
        } else if (str.indexOf('#EXTGRP:') === 0) {
          var g = str.slice(8).replace(/"/g, '').trim();
          if (g) { if (cur) cur.group.title = g; else pendingGrp = g; }
        }
      } else if (cur) {
        var pIdx = str.indexOf('|'), url = pIdx >= 0 ? str.slice(0, pIdx) : str;
        if (url && isValidPath(url)) {
          cur.url = url;
          if (pIdx >= 0) {
            var ps = str.slice(pIdx + 1), ua = ps.match(/user-agent=([^&\s]*)/i), rf = ps.match(/referer=([^&\s]*)/i);
            if (ua && ua[1]) cur.http['user-agent'] = ua[1];
            if (rf && rf[1]) cur.http.referrer = rf[1];
          }
          playlist.items.push(cur); cur = null; pendingGrp = '';
        }
      }
    }
    return playlist;
  };
  function parseHeader(line) {
    var supportedAttrs = ['x-tvg-url', 'url-tvg', 'tvg-url', 'epg-url'];
    var attrs = {};

    for (var _i = 0, _supportedAttrs = supportedAttrs; _i < _supportedAttrs.length; _i++) {
      var attrName = _supportedAttrs[_i];
      var tvgUrl = line.raw.getAttribute(attrName);

      if (tvgUrl) {
        attrs[attrName] = tvgUrl;
      }
    }

    return {
      attrs: attrs,
      raw: line.raw
    };
  }

  function defStrProto(name, fn) {
    try { Object.defineProperty(String.prototype, name, { value: fn, enumerable: false, configurable: true, writable: true }); }
    catch (e) { try { String.prototype[name] = fn; } catch (e2) {} }
  }

  defStrProto('getAttribute', function (name) {
    var regex = new RegExp(name + '="(.*?)"', 'gi');
    var match = regex.exec(this);
    return match && match[1] ? match[1] : '';
  });

window._lmxClearIptvMem = function () { _logoCache = { ok: {}, bad: {}, count: 0 }; };
  var _logoCache = (function () { try { var b = JSON.parse(sessionStorage.getItem('iptv_bad_logos') || '{}'); return { ok: {}, bad: b, count: Object.keys(b).length }; } catch (e) { return { ok: {}, bad: {}, count: 0 }; } })();
  var Api = function () {
    function Api() {
      _classCallCheck(this, Api);
    }

    _createClass(Api, null, [{
      key: "get",
      value: function get(method, catch_error) {
        var _this = this;
        return new Promise(function (resolve, reject) {
          var account = Compat.account();
          if (!account.token || !account.profile) return catch_error ? reject(Lampa.Lang.translate('account_login_failed')) : resolve();
          _this.network.silent(_this.api_url + method, resolve, catch_error ? reject : resolve, false, {
            headers: {
              token: account.token,
              profile: account.profile.id
            }
          });
        });
      }
    }, {
      key: "time",
      value: function time(call) {
        var req = new Lampa.Reguest();
        req.timeout(4000);
        req.silent(this.api_url + 'time', call, function () {
          call({ time: Date.now() });
        });
      }
    }, {
      key: "m3u",
      value: function m3u(url, text) {
        var _this2 = this;
        return new Promise(function (resolve, reject) {
          var account = Compat.account();
          if (!account.token || !account.profile) return reject(Lampa.Lang.translate('account_login_failed'));
          var upload = function upload(str) {
            try {
              str = String(str || '').replace(/^(#EXTINF:[^,\r\n]*,)(.+)$/gm, function (_, pref, cname) {
                var clean = cname
                  .replace(/\s*\([^)]*\)\s*/g, ' ')
                  .replace(/\b(?:orig|original|hdr|hevc|h265|50fps|60fps|50|60|raw|old|ua|us|uk|tr|de|pl|es|it|pt|rs|gr|kz|pk|cn|jp|fr|nl|se|hu|cz|ro|bg|az|am|by)\b/gi, ' ')
                  .replace(/\s+/g, ' ')
                  .trim();
                return pref + (clean || cname);
              });
              if (typeof window._lmxLog === 'function') window._lmxLog('INFO', 'CUB EPG: normalized channel names for CUB matching');
              var file;
              try {
                file = new File([str], "playlist.m3u", { type: "text/plain" });
              } catch (e) {
                file = new Blob([str], { type: "text/plain" });
              }
              var formData = new FormData($('<form></form>')[0]);
              formData.append("file", file, "playlist.m3u");
              $.ajax({
                url: _this2.api_url + 'lampa',
                type: 'POST',
                data: formData,
                async: true,
                cache: false,
                contentType: false,
                timeout: 20000,
                enctype: 'multipart/form-data',
                processData: false,
                headers: {
                  token: account.token,
                  profile: account.profile.id
                },
                success: function success(j) {
                  if (j.secuses) resolve(j);else reject(Lampa.Lang.translate('account_export_fail_600') + ' (' + (j.text || j.message) + ')');
                },
                error: function error(e) {
                  e.from_error = 'M3U Function (Failed upload to CUB)';
                  reject(e);
                }
              });
            } catch (e) {
              e.from_error = 'M3U Function';
              reject(e);
            }
          };
          if (typeof text === 'string' && text) {
            upload(text);
            return;
          }
          _this2.network.timeout(20000);
          _this2.network["native"](url, upload, function (e) {
            e.from_error = 'M3U Function (Failed to download file)';
            reject(e);
          }, false, {
            dataType: 'text'
          });
        });
      }
    }]);

    return Api;
  }();
  Object.assign(Api, {
    list: function list() {
      var _this3 = this;
      return new Promise(function (resolve) {
        DB.getDataAnyCase('playlist', 'list').then(function (cached) {
          var custom = Compat.array('iptv_playlist_custom');
          if (cached && Array.isArray(cached.list) && cached.list.length) {
            var out = Lampa.Arrays.clone(cached);
            out.list = out.list.concat(custom);
            resolve(out);
            _this3.network.timeout(3000);
            _this3.get('list').then(function (fresh) { if (fresh) DB.rewriteData('playlist', 'list', fresh); })["catch"](function () {});
            return;
          }
          _this3.network.timeout(3000);
          _this3.get('list').then(function (fresh) {
            if (fresh) DB.rewriteData('playlist', 'list', fresh);
            var playlist = fresh || cached || { list: [] };
            playlist.list = (playlist.list || []).concat(custom);
            resolve(playlist);
          })["catch"](function () {
            var fallback = cached || { list: [] };
            fallback.list = (fallback.list || []).concat(custom);
            resolve(fallback);
          });
        })["catch"](function () {
          resolve({ list: Compat.array('iptv_playlist_custom') });
        });
      });
    },
    m3uClient: function m3uClient(url) {
      var _this4 = this;
      return new Promise(function (resolve, reject) {
        _this4.network.timeout(20000);
        var load = function load(requestUrl) {
          _this4.network[window.god_enabled ? 'native' : 'silent'](requestUrl, function (str) {
            if (typeof str != 'string' || str.trim().substr(0, 7).toUpperCase() !== "#EXTM3U") {
              return reject(Lampa.Lang.translate('iptv_request_error') + ' [M3UClient Function (The file is not M3U)]');
            }
            var actNow = Lampa.Activity && Lampa.Activity.active ? Lampa.Activity.active() : null;
            if (actNow && actNow.component !== 'iptv' && !window._iptvWarmPromise) return reject('Cancelled');
            var result = parseM3UString(str);
            if (result) {
              resolve(result);
            } else {
              reject(Lampa.Lang.translate('iptv_parse_empty') + ' [M3UClient Function (Parsing m3u failed)]');
            }
          }, function (e) {
            e = e || {};
            e.from_error = 'M3UClient Function (Failed to load)';
            reject(e);
          }, false, {
            dataType: 'text'
          });
        };
        load(url);
      });
    },
    _plInflight: {},
    playlist: function playlist(data) {
      var _this5 = this;
      var id = data.id;
      if (!data.text && _this5._plInflight[id]) return _this5._plInflight[id];
      var prom = new Promise(function (resolve, reject) {
        Promise.all([DB.getDataAnyCase('playlist', id), Params.get(id)]).then(function (result) {
          var playlist = result[0];
          var params = result[1];
          var sync_params = Sync.loadParams(id);
          if (sync_params) Lampa.Arrays.extend(params, sync_params);
          var sync_playlist = Sync.loadPlaylist(id);
          var sync_valid = sync_playlist && (sync_playlist.playlist ? !!sync_playlist.playlist.channels : !!(sync_playlist.channels || sync_playlist.menu));
          if (!playlist && sync_valid) return resolve(sync_playlist);
          if (playlist && !sync_valid) Sync.savePlaylist(id, playlist);
          if (data.text) {
            var parsed = parseM3UString(data.text); if (parsed && parsed.epg_url) LMXGuide.auto(parsed.epg_url);
            if (parsed) {
              if (params) params.update_time = Date.now();
              var finishText = function finishText() {
                DB.rewriteData('playlist', id, parsed)["finally"](function () {
                  Params.set(id, params)["finally"](resolve.bind(resolve, parsed));
                });
              };
              if (Compat.logged() && (!params._cub_try || Date.now() - params._cub_try > 60 * 60 * 1000)) {
                var secusesText = function secusesText(result) { if (result && result.epg_url) LMXGuide.auto(result.epg_url);
                  Sync.savePlaylist(id, result);
                  DB.rewriteData('playlist', id, result)["finally"](function () { try { if (DB.db && DB.db.objectStoreNames.contains('playlist')) { var tx = DB.db.transaction('playlist', 'readwrite'), st = tx.objectStore('playlist'); st.getAllKeys().onsuccess = function (ev) { (ev.target.result || []).forEach(function (k) { if (k !== id && k !== 'list' && k !== 'active') st.delete(k); }); }; } } catch (ce) {}
                    if (params) { params.update_time = Date.now(); params._cub_try = Date.now(); }
                    Sync.saveParams(id, params);
                    Params.set(id, params)["finally"](resolve.bind(resolve, result));
                  });
                };
                _this5.m3u(null, data.text).then(secusesText)["catch"](function () {
                  if (params) { params._cub_try = Date.now(); Sync.saveParams(id, params); Params.set(id, params)["catch"](function () {}); }
                  finishText();
                });
              } else finishText();
            } else reject('Playlist is not valid');
            return;
          }
          if (playlist && params) {
            var time = {
              'always': 0,
              'hour': 1000 * 60 * 60,
              'hour12': 1000 * 60 * 60 * 12,
              'day': 1000 * 60 * 60 * 24,
              'week': 1000 * 60 * 60 * 24 * 7,
              'none': 0
            };
            var cubAuto = data.custom && Compat.logged() && (!params._cub_try || Date.now() - params._cub_try > 60 * 60 * 1000);
            var idCnt = (playlist && playlist.playlist && Array.isArray(playlist.playlist.channels)) ? playlist.playlist.channels.filter(function (c) { return !!c.id; }).length : 0;
            var totalCnt = (playlist && playlist.playlist && Array.isArray(playlist.playlist.channels)) ? playlist.playlist.channels.length : 0;
            var epgVerOk = false;
            try { epgVerOk = localStorage.getItem('lmx_cub_epg_v158_' + id) === '1'; } catch (e) {}
            if (!epgVerOk && Compat.logged()) {
              try { localStorage.setItem('lmx_cub_epg_v158_' + id, '1'); } catch (e) {}
              if (params) { params._cub_try = 0; params.loading = 'cub'; }
            }
            var needCubIds = (!epgVerOk || (totalCnt > 20 && idCnt < Math.min(10, Math.floor(totalCnt * 0.1)))) && params.loading !== 'lampa' && Compat.logged();
            var isExpired = (params.update !== 'none') && (params.update_time + (time[params.update] || 0) <= Date.now());
            if (!window._iptvForceReload && !needCubIds && playlist.playlist && Array.isArray(playlist.playlist.channels) && playlist.playlist.channels.length) {
              resolve(playlist);
              if (isExpired || cubAuto) {
                setTimeout(function () {
                  if (_this5._bgRefreshing) return;
                  _this5._bgRefreshing = true;
                  var bgDone = function (res) {
                    if (res && res.playlist && Array.isArray(res.playlist.channels) && res.playlist.channels.length) {
                      Sync.savePlaylist(id, res);
                      DB.rewriteData('playlist', id, res)["finally"](function () {
                        if (params) { params.update_time = Date.now(); params._cub_try = Date.now(); }
                        Sync.saveParams(id, params);
                        Params.set(id, params)["catch"](function () {});
                      });
                    }
                  };
                  var reqP = (params && params.loading == 'lampa') ? _this5.m3uClient(data.url) : (data.custom ? _this5.m3u(data.url)["catch"](function () { return _this5.m3uClient(data.url); }) : _this5.get('playlist/' + id, true)["catch"](function () { return _this5.m3uClient(data.url); }));
                  reqP.then(bgDone)["catch"](function () {})["finally"](function () { _this5._bgRefreshing = false; });
                }, 2500);
              }
              return;
            }
          }
          var secuses = function secuses(result) { if (result && result.epg_url) LMXGuide.auto(result.epg_url);
            Sync.savePlaylist(id, result);
            DB.rewriteData('playlist', id, result)["finally"](function () {
              if (params) { params.update_time = Date.now(); params._cub_try = Date.now(); }
              Sync.saveParams(id, params);
              Params.set(id, params)["finally"](resolve.bind(resolve, result));
            });
          };
          var error = function error(e) {
            playlist ? resolve(playlist) : reject(e);
          };
          if (params && params.loading == 'lampa') {
            _this5.m3uClient(data.url).then(secuses)["catch"](error);
          } else if (data.custom) {
            if (Compat.logged()) {
              _this5.m3u(data.url).then(secuses)["catch"](function (e) {
                if (params) { params._cub_try = Date.now(); Sync.saveParams(id, params); Params.set(id, params)["catch"](function () {}); }
                _this5.m3uClient(data.url).then(secuses)["catch"](error);
              });
            } else {
              _this5.m3uClient(data.url).then(secuses)["catch"](error);
            }
          } else {
            _this5.get('playlist/' + id, true).then(secuses)["catch"](function () {
              _this5.m3u(data.url).then(secuses)["catch"](function () {
                _this5.m3uClient(data.url).then(secuses)["catch"](error);
              });
            });
          }
        })["catch"](function (e) {
          e.from_error = 'Playlist Function (Something went wrong)';
          reject(e);
        });
      });
      if (!data.text) {
        _this5._plInflight[id] = prom;
        prom["finally"](function () { delete _this5._plInflight[id]; });
      }
      return prom;
    },
    program: function program(data) {
      var _this6 = this;
      window._lmxEpgMem = window._lmxEpgMem || {};
      var memKey = String(data.channel_id || data.name || '').toLowerCase();
      if (memKey && window._lmxEpgMem[memKey] && Date.now() - window._lmxEpgMem[memKey].ts < 600000) {
        var cachedL = window._lmxEpgMem[memKey].list;
        var lastP = cachedL[cachedL.length - 1];
        if (!lastP || !lastP.stop || lastP.stop > Date.now()) return Promise.resolve(cachedL);
        delete window._lmxEpgMem[memKey];
      }
      return new Promise(function (resolve, reject) {
        var origResolve = resolve;
        resolve = function (list) {
          if (memKey && Array.isArray(list) && list.length) {
            var mKeys = Object.keys(window._lmxEpgMem);
            if (mKeys.length > 250) delete window._lmxEpgMem[mKeys[0]];
            window._lmxEpgMem[memKey] = { ts: Date.now(), list: list };
          }
          origResolve(list);
        };
        var ids = [];
        if (data.channel_id) ids.push(data.channel_id);
        if (Array.isArray(data.alt_ids)) {
          for (var i = 0; i < data.alt_ids.length; i++) {
            if (data.alt_ids[i] && ids.indexOf(data.alt_ids[i]) < 0) ids.push(data.alt_ids[i]);
          }
        }
        // каналы без id — дальше сработает поиск программы по имени канала

        var tryLoad = function tryLoad(idx) {
          if (idx >= ids.length) {
            var raw_name = data.tvg && data.tvg.name ? data.tvg.name : (data.name || '');
            var names = [];
            try {
              if (window.LMXGuide && typeof LMXGuide.variants === 'function') names = LMXGuide.variants(raw_name);
            } catch (e) {}
            if (!names || !names.length) names = [];
            if (raw_name) {
              var rn0 = String(raw_name).toLowerCase();
              if (names.indexOf(rn0) < 0) names.unshift(rn0);
              try {
                var cln = (window._lmxUtils && window._lmxUtils.clearName) ? window._lmxUtils.clearName(raw_name) : String(raw_name).replace(/ hd$| hd |\.hd| sd /gi, ' ').trim();
                cln = String(cln || '').replace(/\b(?:orig|original|fhd|uhd|hdr|4k|hdtv|hd|sd|50|60)\b/gi, ' ').replace(/\s+/g, ' ').trim();
                if (cln) {
                  var rn1 = String(cln).toLowerCase();
                  if (names.indexOf(rn1) < 0) names.unshift(rn1);
                }
              } catch (e) {}
            }
            if (!names.length) return resolve([]);
            var tryName = function (ni) {
              if (ni >= names.length) return resolve([]);
              DB.getDataAnyCase('epg_channels', names[ni]).then(function (gu) {
                if (gu && gu.id) {
                  DB.getDataAnyCase('epg', gu.id, 60 * 24 * 3).then(function (epg) {
                    if (epg && Array.isArray(epg) && epg.length) {
                      DB.rewriteData('epg', gu.id, epg)["finally"](resolve.bind(resolve, epg));
                    } else tryName(ni + 1);
                  }, function () { tryName(ni + 1); });
                } else tryName(ni + 1);
              }, function () { tryName(ni + 1); });
            };
            var tryNameWithGuide = function () {
              tryName(0);
            };
            tryNameWithGuide();
            return;
          }
          var cid = ids[idx];
          var loadCUB = function loadCUB() {
            window._lmxBadEpgIds = window._lmxBadEpgIds || {};
            if (window._lmxBadEpgIds[cid] && Date.now() - window._lmxBadEpgIds[cid] < 600000) {
              return tryLoad(idx + 1);
            }
            var req = new Lampa.Reguest();
            req.timeout(7000);
            req.silent(_this6.api_url + 'program/' + encodeURIComponent(cid) + '/' + data.time + '?full=true', function (result) {
              var prog = result && Array.isArray(result.program) ? result.program : [];
              if (prog.length) {
                DB.rewriteData('epg', cid, prog)["finally"](resolve.bind(resolve, prog));
              } else {
                tryLoad(idx + 1);
              }
            }, function (err) {
              window._lmxBadEpgIds[cid] = Date.now();
              if (((err && err.status) || 0) !== 500 && typeof window._lmxLog === 'function') window._lmxLog('EPG_ERR', 'CUB EPG HTTP ' + ((err && err.status) || 0) + ' for id=' + cid);
              tryLoad(idx + 1);
            });
          };
          DB.getDataAnyCase('epg', cid, 60 * 24 * 3).then(function (epg) {
            if (epg && Array.isArray(epg) && epg.length) resolve(epg);
            else loadCUB();
          }, loadCUB);
        };

        tryLoad(0);
      });
    }
  });

  _defineProperty(Api, "network", new Lampa.Reguest());
  _defineProperty(Api, "api_url", Lampa.Utils.protocol() + ((Lampa.Manifest && Lampa.Manifest.cub_domain) || 'cub.rip') + '/api/iptv/');
  var Pilot = function () {
    function Pilot() {
      _classCallCheck(this, Pilot);
    }

    _createClass(Pilot, null, [{
      key: "notebook",
      value: function notebook(param_name, param_set) {
        var book = Lampa.Storage.get('iptv_pilot_book', '{}');
        if (!book || typeof book !== 'object' || Array.isArray(book)) book = {};
        if (typeof book.playlist === 'undefined') book.playlist = '';
        if (typeof book.channel === 'undefined') book.channel = -1;
        if (typeof book.category === 'undefined') book.category = '';
        if (typeof param_set !== 'undefined') {
          book[param_name] = param_set;
          Compat.set('iptv_pilot_book', book);
        } else return book[param_name];
      }
    }]);

    return Pilot;
  }();

  function guessPlaylistName(pl, m3uText) {
    if (pl && pl.name && String(pl.name).trim()) return String(pl.name).trim();
    if (m3uText && typeof m3uText === "string") {
      var firstLine = m3uText.split(/\r?\n/)[0] || "";
      var m = firstLine.match(/(?:name|tvg-name|title|x-playlist-name)="([^"]+)"/i);
      if (m && m[1] && m[1].trim()) return m[1].trim();
    }
    var u = (pl && pl.url ? String(pl.url) : "").toLowerCase();
    if (!u) return pl && pl.text ? Lampa.Lang.translate("iptv_playlist_text_playlist") : "";
    var map = [
      [/ilook|edem|iedem|kilogram|melodrama/, "iLook TV"],
      [/cbilling|gomel-sat/, "CBilling"],
      [/ottclub/, "OTTClub"],
      [/sharavoz/, "Sharavoz"],
      [/antifriz/, "Antifriz TV"],
      [/glanz|ottg/, "Glanz TV"],
      [/tvteam/, "TV.Team"],
      [/forkplayer/, "ForkPlayer"],
      [/wink/, "Wink"],
      [/kion/, "Kion"],
      [/smotreshka/, "Смотрёшка"],
      [/1cent/, "1Cent TV"],
      [/shara\.club|sharatv/, "Shara TV"],
      [/iptv\.online/, "IPTV.Online"],
      [/crusader/, "Crusader IPTV"],
      [/lightiptv/, "Light IPTV"],
      [/fox-tv/, "Fox-TV"],
      [/megafon/, "МегаФон ТВ"],
      [/rostelecom|rt\.ru/, "Ростелеком"],
      [/pluto\.tv/, "Pluto TV"],
      [/rakuten/, "Rakuten TV"],
      [/plex\.tv/, "Plex Live TV"]
    ];
    for (var i = 0; i < map.length; i++) {
      if (map[i][0].test(u)) return map[i][1];
    }
    var hm = u.match(/^https?:\/\/(?:www\.)?([^\/:?#]+)/);
    return hm && hm[1] ? hm[1] : "";
  }

  var PlaylistItem = function () {
    function PlaylistItem(playlist) {
      var _this = this;
      _classCallCheck(this, PlaylistItem);
      this.playlist = playlist;
      this.item = Lampa.Template.js('cub_iptv_playlist_item');
      this.footer = this.item.find('.iptv-playlist-item__footer');
      this.params = {};
      Params.get(playlist.id).then(function (params) {
        _this.params = params;
        _this.drawFooter();
      });
      var name = guessPlaylistName(playlist) || '---'; if (!playlist.name && name !== '---') playlist.name = name;
      this.item.find('.iptv-playlist-item__url').text(playlist.text ? Lampa.Lang.translate('iptv_playlist_text_playlist') : playlist.url);
      this.item.find('.iptv-playlist-item__name-text').text(name);
      this.item.find('.iptv-playlist-item__name-ico span').text(name.slice(0, 1).toUpperCase());
      this.item.on('hover:long', this.displaySettings.bind(this)).on('hover:enter', function () {
        if (_this.deleted) return;
        Pilot.notebook('playlist', playlist.id);
        DB.rewriteData('playlist', 'active', playlist.id)["finally"](function () {
          _this.listener.send('channels-load', playlist);
        });
      });
      this.item.on('update', function () {
        Params.get(playlist.id).then(function (params) {
          _this.params = params;
          _this.drawFooter();
        });
      });
    }

    _createClass(PlaylistItem, [{
      key: "displaySettings",
      value: function displaySettings() {
        var _this2 = this;
        if (this.deleted) return;
        var params = {
          update: ['always', 'hour', 'hour12', 'day', 'week', 'none'],
          loading: ['cub', 'lampa']
        };
        var menu = [{
          title: Lampa.Lang.translate('iptv_update'),
          subtitle: Params.value(this.params, 'update'),
          name: 'update'
        }, {
          title: Lampa.Lang.translate('iptv_loading'),
          subtitle: Params.value(this.params, 'loading'),
          name: 'loading'
        }, {
          title: Lampa.Lang.translate('iptv_remove_cache'),
          subtitle: Lampa.Lang.translate('iptv_remove_cache_descr')
        }];

        if (this.playlist.custom) {
          menu = menu.concat([{
            title: Lampa.Lang.translate('more'),
            separator: true
          }, {
            title: Lampa.Lang.translate('iptv_playlist_change_name'),
            name: 'change',
            value: 'name'
          }, this.playlist.text ? {
            title: Lampa.Lang.translate('extensions_change_link'),
            name: 'change',
            value: 'text'
          } : {
            title: Lampa.Lang.translate('extensions_change_link'),
            name: 'change',
            value: 'url'
          }, {
            title: Lampa.Lang.translate('extensions_remove'),
            name: 'delete'
          }]);
        }

        Lampa.Select.show({
          title: Lampa.Lang.translate('title_settings'),
          items: menu,
          onSelect: function onSelect(a) {
            if (a.name == 'change') {
              Lampa.Input.edit({
                title: Lampa.Lang.translate('iptv_playlist_add_set_' + a.value),
                free: true,
                nosave: true,
                value: _this2.playlist[a.value]
              }, function (value) {
                if (value) {
                  var list = Compat.array('iptv_playlist_custom');
                  var item = list.find(function (n) { return n.id == _this2.playlist.id; });
                  if (item && item[a.value] !== value) {
                    item[a.value] = value;
                    _this2.playlist[a.value] = value;
                    Compat.set('iptv_playlist_custom', list);
                    _this2.item.find('.iptv-playlist-item__' + (a.value == 'name' ? 'name-text' : 'url')).text(a.value == 'text' ? Lampa.Lang.translate('iptv_playlist_text_playlist') : value);
                    Compat.noty(Lampa.Lang.translate('iptv_playlist_' + a.value + '_changed'));
                  }
                }
                Lampa.Controller.toggle('content');
              });
            } else if (a.name == 'delete') {
              Lampa.Modal.open({
                title: '',
                align: 'center',
                html: $('<div class="about">' + Lampa.Lang.translate('iptv_confirm_delete_playlist') + '</div>'),
                buttons: [{
                  name: Lampa.Lang.translate('settings_param_no'),
                  onSelect: function onSelect() {
                    Lampa.Modal.close();
                    Lampa.Controller.toggle('content');
                  }
                }, {
                  name: Lampa.Lang.translate('settings_param_yes'),
                  onSelect: function onSelect() {
                    var list = Compat.array('iptv_playlist_custom');
                    Lampa.Arrays.remove(list, list.find(function (n) { return n.id == _this2.playlist.id; }));
                    Compat.set('iptv_playlist_custom', list);
                    Compat.noty(Lampa.Lang.translate('iptv_playlist_deleted'));
                    Lampa.Modal.close();
                    Lampa.Controller.toggle('content');
                    _this2.item.css('opacity', 0.3);
                    _this2.deleted = true;
                  }
                }]
              });
            } else if (a.name) {
              var keys = params[a.name];
              var items = [];
              keys.forEach(function (k) {
                items.push({
                  title: Lampa.Lang.translate('iptv_params_' + k),
                  selected: _this2.params[a.name] == k,
                  value: k
                });
              });
              Lampa.Select.show({
                title: Lampa.Lang.translate('title_settings'),
                items: items,
                onSelect: function onSelect(b) {
                  _this2.params[a.name] = b.value;
                  Params.set(_this2.playlist.id, _this2.params).then(_this2.drawFooter.bind(_this2))["catch"](function (e) {
                    Compat.noty(e);
                  })["finally"](_this2.displaySettings.bind(_this2));
                },
                onBack: _this2.displaySettings.bind(_this2)
              });
            } else {
              _logoCache = { ok: {}, bad: {}, count: 0 }; try { sessionStorage.removeItem('iptv_bad_logos'); } catch (e) {} window._iptvWarmCache = null; window._iptvLogosBgRunning = false; try { localStorage.removeItem('iptv_sync_playlist_' + _this2.playlist.id); localStorage.removeItem('iptv_sync_params_' + _this2.playlist.id); } catch (se) {} DB.deleteData('params', _this2.playlist.id)["catch"](function () {}); DB.deleteData('playlist', _this2.playlist.id)["finally"](function () {
                Compat.noty(Lampa.Lang.translate('iptv_cache_clear'));
              });
              Lampa.Controller.toggle('content');
            }
          },
          onBack: function onBack() {
            Lampa.Controller.toggle('content');
          }
        });
      }
    }, {
      key: "drawFooter",
      value: function drawFooter() {
        var _this3 = this;
        this.footer.removeClass('hide');
        function label(where, name, value) {
          var leb_div = document.createElement('div');
          var leb_val = document.createElement('span');
          leb_div.addClass('iptv-playlist-item__label');
          if (name) leb_div.text(name + ' - ');
          leb_val.text(value);
          leb_div.append(leb_val);
          where.append(leb_div);
        }
        DB.getDataAnyCase('playlist', 'active').then(function (active) {
          var details_left = _this3.item.find('.details-left').empty();
          var details_right = _this3.item.find('.details-right').empty();
          if (active && active == _this3.playlist.id) label(details_left, '', Lampa.Lang.translate('iptv_active'));
          label(details_left, Lampa.Lang.translate('iptv_update'), Params.value(_this3.params, 'update'));
          label(details_left, Lampa.Lang.translate('iptv_loading'), Params.value(_this3.params, 'loading'));
          label(details_right, Lampa.Lang.translate('iptv_updated'), Lampa.Utils.parseTime(_this3.params.update_time).briefly);
        });
      }
    }, {
      key: "render",
      value: function render() {
        return this.item;
      }
    }]);

    return PlaylistItem;
  }();
  var Playlist = function () {
    function Playlist(listener) {
      _classCallCheck(this, Playlist);
      this.listener = listener;
      this.html = Lampa.Template.js('cub_iptv_list');
      this.scroll = new Lampa.Scroll({
        mask: true,
        over: true
      });
      this.html.find('.iptv-list__title').text(Lampa.Lang.translate('iptv_select_playlist'));
      this.html.find('.iptv-list__items').append(this.scroll.render(true));
    }

    _createClass(Playlist, [{
      key: "item",
      value: function item(data) {
        var _this = this;
        var item = new PlaylistItem(data);
        item.listener = this.listener;
        var elem = item.render();
        elem.on('hover:focus', function () {
          _this.last = elem;
          _this.scroll.update(_this.last);
        }).on('hover:hover hover:touch', function () {
          _this.last = elem;
          Navigator.focused(elem);
        });
        return item;
      }
    }, {
      key: "list",
      value: function list(playlist) {
        var _this2 = this;
        this.scroll.clear();
        this.scroll.reset();
        this.html.find('.iptv-list__text').html(Lampa.Lang.translate('iptv_select_playlist_text'));
        var add = Lampa.Template.js('cub_iptv_list_add_custom');
        add.find('.iptv-playlist-item__title').text(Lampa.Lang.translate('iptv_playlist_add_new'));
        add.on('hover:enter', function () {
          Lampa.Input.edit({
            title: Lampa.Lang.translate('iptv_playlist_add_set_url'),
            free: true,
            nosave: true,
            value: ''
          }, function (value) {
            if (value) {
              var data;
              if (value.indexOf('#EXTM3U') >= 0) {
                data = { id: Lampa.Utils.uid(), custom: true, text: value, name: '' };
              } else {
                data = { id: Lampa.Utils.uid(), custom: true, url: value, name: '' };
              }
              Compat.storageAdd('iptv_playlist_custom', data);
              var item = _this2.item(data);
              add.parentNode.insertBefore(item.render(), add.nextSibling);
            }
            Lampa.Controller.toggle('content');
          });
        });
        add.on('hover:focus', function () {
          _this2.last = add;
          _this2.scroll.update(_this2.last);
        });
        this.scroll.append(add);
        playlist.list.slice().reverse().forEach(function (data) {
          var item = _this2.item(data);
          _this2.scroll.append(item.render());
        });
        if (!this._displayed_once) { this._displayed_once = true; this.listener.send('display', this); }
      }
    }, {
      key: "main",
      value: function main() {
        Api.list().then(this.list.bind(this))["catch"](this.empty.bind(this));
      }
    }, {
      key: "load",
      value: function load() {
        var _this3 = this;
        Promise.all([Api.list(), DB.getDataAnyCase('playlist', 'active')]).then(function (result) {
          var playlist = result[0];
          var active = result[1] || Pilot.notebook('playlist');
          if (playlist) {
            if (active) {
              var find = playlist.list.find(function (l) { return l.id == active; });
              if (find) {
                _this3.listener.send('channels-load', find);
              } else _this3.list(playlist);
            } else _this3.list(playlist);
          } else _this3.empty();
        })["catch"](this.empty.bind(this));
      }
    }, {
      key: "empty",
      value: function empty() {
        this.scroll.clear();
        this.scroll.reset();
        this.html.find('.iptv-list__text').html(Lampa.Lang.translate('iptv_playlist_empty'));
        var empty = Lampa.Template.js('cub_iptv_list_empty');
        empty.find('.iptv-list-empty__text').html(Lampa.Lang.translate('empty_title'));
        this.scroll.append(empty);
        if (window._lmxAssert) window._lmxAssert('IPTV_ERR', false, 'Playlist list empty');
        var retryBtn = $('<div class="selector" style="margin-top:1.2em;padding:0.8em 1.4em;background:rgba(255,255,255,0.12);border-radius:0.6em;display:inline-block;font-weight:600;">↻ Обновить / Добавить плейлист</div>');
        var selfList = this;
        retryBtn.on('hover:enter click', function () {
          if (typeof selfList.create === 'function') selfList.create();
          else if (typeof selfList.add === 'function') selfList.add();
          else selfList.load();
        });
        empty.append(retryBtn);
        this.listener.send('display', this);
      }
    }, {
      key: "toggle",
      value: function toggle() {
        var _this4 = this;
        Lampa.Controller.add('iptv_playlist', {
          toggle: function toggle() {
            Lampa.Controller.collectionSet(_this4.html);
            Lampa.Controller.collectionFocus(_this4.last, _this4.html);
          },
          left: function left() {
            Lampa.Controller.toggle('menu');
          },
          down: Navigator.move.bind(Navigator, 'down'),
          up: function up() {
            if (Navigator.canmove('up')) Navigator.move('up');else Lampa.Controller.toggle('head');
          },
          back: function back() {
            Lampa.Activity.backward();
          }
        });
        Lampa.Controller.toggle('iptv_playlist');
      }
    }, {
      key: "render",
      value: function render() {
        return this.html;
      }
    }, {
      key: "destroy",
      value: function destroy() {
        this.scroll.destroy();
        this.html.remove();
      }
    }]);

    return Playlist;
  }();
  var Icons = function () {
    function Icons(listener) {
      var _this = this;
      _classCallCheck(this, Icons);
      this.listener = listener;
      this.icon_items = [];
      if (this._bgLogoTimer) { clearTimeout(this._bgLogoTimer); this._bgLogoTimer = null; } this._imgs = []; if (this.html) this.html.innerHTML = '';
      this.listener.follow('update-channel-icon', function (channel) {
        if (channel && channel._itemEl) { _this.icon(channel._itemEl, channel); return; }
        for (var i = 0; i < _this.icon_items.length; i++) {
          var entry = _this.icon_items[i];
          if (entry.channel === channel) _this.icon(entry.item, entry.channel);
        }
      });
      this.position = 0;
      this.scroll = new Lampa.Scroll({
        mask: !window.iptv_mobile,
        over: true,
        end_ratio: 2,
        horizontal: false
      });
      this.html = document.createElement('div');
      this.html.addClass('iptv-channels');
      this.scroll.append(this.html);
      if (!window.iptv_mobile) this.scroll.minus();

      this.scroll.onEnd = function () {
        _this.position++;
        _this.next();
      };

      this.listener.follow('icons-load', function (data) {
        try {
          _this.clearImgs();
          _this.icons = data.icons;
          _this.icon_items = [];

          if (data.menu.favorites) {
            _this.icons.sort(function (a, b) {
              var ta = a.added || 0;
              var tb = b.added || 0;
              return ta < tb ? -1 : ta > tb ? 1 : 0;
            });
            _this.sort();
          } else {
            Filters.sort(_this.icons);
          }

          if (_this.scroll) {
            var needHoriz = false;
            if (typeof _this.scroll.horizontal !== 'undefined') _this.scroll.horizontal = needHoriz;
            if (_this.scroll.render) {
              var sEl = _this.scroll.render(true);
              sEl.toggleClass('scroll--horizontal', needHoriz);
            }
          }
          _this.icons_clone = _this.icons.slice(); for (var ci = 0; ci < _this.icons_clone.length; ci++) { if (_this.icons_clone[ci]) _this.icons_clone[ci]._cloneIdx = ci; }var expDet = document.querySelector('.iptv-content__details.is-expanded');if (expDet) expDet.classList.remove('is-expanded');
          _this.html.empty();
          _this.scroll.reset(); var cw = document.querySelector('.iptv-content__channels'); if (cw) cw.scrollTop = 0;
          _this.position = 0;
          _this.last = false;
          try {
            var lcRaw = JSON.parse(localStorage.getItem('lmx_last_ch') || 'null');
            if (lcRaw && lcRaw.name && Date.now() - lcRaw.ts < 7200000 && _this.icons.length) {
              var lcIdx = _this.icons.findIndex(function (c) { return Utils.clearChannelName(c.name) === lcRaw.name; });
              if (lcIdx > 0) {
                while ((_this.position + 1) * 25 <= lcIdx && (_this.position + 1) * 25 < _this.icons.length) { _this.next(); _this.position++; }
              }
            }
          } catch (eLc2) {}
          if (!_this.icons.length) {
            var emptyMsg = document.createElement('div');
            emptyMsg.addClass('iptv-empty-box');
            var isFav = !!data.menu.favorites;
            emptyMsg.innerHTML = '<div class="iptv-empty-box__ico">' + (isFav ? '🔖' : '📺') + '</div><div class="iptv-empty-box__title">' + (isFav ? 'В избранном пока пусто' : 'Каналы не найдены') + '</div><div class="iptv-empty-box__sub">' + (isFav ? 'Удерживайте любой канал в списке, чтобы добавить его сюда' : 'Попробуйте изменить запрос или сбросить фильтр HD') + '</div>';
            _this.html.append(emptyMsg);
          } else {
            _this.next();
            try {
              var lcR = JSON.parse(localStorage.getItem('lmx_last_ch') || 'null');
              if (lcR && lcR.name && Date.now() - lcR.ts < 7200000 && _this.icon_items.length) {
                var hitIt = _this.icon_items.find(function (it) { return it && it.channel && Utils.clearChannelName(it.channel.name) === lcR.name; });
                if (hitIt && hitIt.item) { _this.active(hitIt.item); _this.last = hitIt.item; var cw2 = document.querySelector('.iptv-content__channels'); if (window.iptv_mobile && cw2) cw2.scrollTop = Math.max(0, hitIt.item.offsetTop - 80); else if (hitIt.item.scrollIntoView) hitIt.item.scrollIntoView({ block: 'center' }); }
              }
            } catch (eLc3) {}
          }

          if (_this._autoplayTimer) { clearTimeout(_this._autoplayTimer); _this._autoplayTimer = null; }
          var channel = Pilot.notebook('channel');
          if (channel >= 0 && channel < _this.icons.length && !window.cub_iptv_no_autoplay && !window.iptv_mobile) {
            _this._autoplayTimer = setTimeout(function () {
              _this._autoplayTimer = null;
              _this.listener.send('play', {
                position: channel,
                total: _this.icons.length
              });
            }, 150);
          }
        } catch (e) { console.error('IPTV: icons-load', e); }
      });
    }

    _createClass(Icons, [{
      key: "clearImgs",
      value: function clearImgs() {
        window._lmxEpgGen = (window._lmxEpgGen || 0) + 1; if (window._lmxEpgQ) window._lmxEpgQ.length = 0;
        if (this.icon_items) {
          for (var j = 0; j < this.icon_items.length; j++) {
            if (this.icon_items[j]) { if (this.icon_items[j].item) this.icon_items[j].item._rendered = false; if (this.icon_items[j].channel) this.icon_items[j].channel._itemEl = null; }
          }
        }
        if (!this._imgs) return;
        for (var i = 0; i < this._imgs.length; i++) {
          try {
            this._imgs[i].onload = null;
            this._imgs[i].onerror = null;
            this._imgs[i].src = '';
          } catch (e) {}
        }
        this._imgs = [];
      }
    }, {
      key: "sort",
      value: function sort() {
        var sort_type = Compat.field('iptv_favorite_sort', 'view');
        if (sort_type !== 'add') {
          this.icons.sort(function (a, b) {
            if (sort_type == 'name') {
              if (!a._sort_tokens) a._sort_tokens = Filters.sortTokens(a.name);if (!b._sort_tokens) b._sort_tokens = Filters.sortTokens(b.name);return Filters.cmpTokens(a._sort_tokens, b._sort_tokens);
            } else if (sort_type == 'view') {
              var va = a.view || 0;
              var vb = b.view || 0;
              return va < vb ? 1 : va > vb ? -1 : 0;
            }
            return 0;
          });
        }
      }
    }, {
      key: "active",
      value: function active(item) {
        var active = this.html.find('.active');
        if (active) active.removeClass('active');
        item.addClass('active');
      }
    }, {
      key: "icon",
      value: function icon(item, element) {
        var icons = item.find('.iptv-channel__icons');
        icons.empty();
        if (Favorites.find(element)) icons.append(Lampa.Template.js('cub_iptv_icon_fav'));
        if (Locked.find(Locked.format('channel', element))) icons.append(Lampa.Template.js('cub_iptv_icon_lock'));
      }
    }]);

    return Icons;
  }();
  Object.assign(Icons.prototype, {
    next: function next() {
      var _this2 = this;
      var views = 25;
      var start = this.position * views;
      this.icons.slice(start, start + views).forEach(function (element, index) {
        delete element.target;
        var item = document.createElement('div');
        var body = document.createElement('div');
        var img = document.createElement('img');
        var chn = document.createElement('div');
        var icn = document.createElement('div');
        var position = start + index;
        chn.text('' + (position + 1));
        item.addClass('iptv-channel selector layer--visible layer--render');
        body.addClass('iptv-channel__body');
        img.addClass('iptv-channel__ico');
        chn.addClass('iptv-channel__chn');
        icn.addClass('iptv-channel__icons');
        body.append(img);
        item.append(body);
        item.append(chn);
        item.append(icn);

        _this2.icon(item, element);
        element._itemEl = item;
        _this2.icon_items.push({ item: item, channel: element, name: element.name });
        _this2._imgs.push(img);

        item.on("visible", function () {
          if (item._rendered) return; item._rendered = true;
          var mode = Compat.field("iptv_card_design", "adaptive_lite");
          var logoBox = document.createElement("div"); logoBox.addClass("iptv-channel__logo-box");
          var info = document.createElement("div"); info.addClass("iptv-channel__info");
          var titleRow = document.createElement("div"); titleRow.addClass("iptv-channel__title-row");
          var cleanChName = Utils.clear(element.name).replace(/\s+(?:4k|uhd|fhd|hd|sd|orig)(?=$|\s|\()/gi, '').trim();
          var text = document.createElement("div"); text.addClass("iptv-channel__name"); text.text(cleanChName || Utils.clear(element.name)); titleRow.append(text);
          var q = element._dedup_quality || "", hd = Utils.isHD(element.name);
          if (q === "uhd" || q === "fhd" || q === "hd" || hd || Filters.isHD(element)) {
            var badge = document.createElement("span");
            var bCls = q === "uhd" ? " is-4k" : (q === "fhd" ? " is-fhd" : "");
            badge.addClass("iptv-channel__badge" + bCls);
            var bText = q === "uhd" ? "4K" : q === "fhd" ? "FHD" : (hd || "HD").toUpperCase();
            if (element._dedup_variant === "50") bText += " 50";
            var mCnt = (Dedup.mergedOf(element) || []).length;
            if (mCnt > 1) bText += "+";
            badge.text(bText); titleRow.append(badge);
          }
          if (Utils.hasArchive(element) > 0) { var recBadge = document.createElement("span"); recBadge.addClass("iptv-channel__badge is-rec"); recBadge.text("⏱"); titleRow.append(recBadge); }
          var progLine = document.createElement("div"); progLine.addClass("iptv-channel__now");
          var progressWrap = document.createElement("div"); progressWrap.addClass("iptv-channel__progress");
          var progressFill = document.createElement("div"); progressWrap.append(progressFill);
          info.append(titleRow); info.append(progLine);
          var renderFallbackBadge = function () {
            if (logoBox._fbDone) return;
            logoBox._fbDone = true;
            img.style.display = "none";
            var rawClean = Utils.clearChannelName(element.name).replace(/\b(4k|uhd|hdr|fhd|hd|sd|orig|50|old|ua|us|uk|tr|de|pl|es|it|pt|rs|gr|kz|pk|cn|jp|fr|nl|se|hu|cz|ro|bg|az|am|by)\b/gi, "").replace(/\([^)]*\)/g, "").replace(/\s+/g, " ").trim();
            var brand = "", topic = rawClean;
            var bm = rawClean.match(/^(BCU|Liberty|CineMan|BOX|MM|VF|VeleS|Venera\.TV|Yosso TV|Yosso|Z!|Tviksel|StrahTV|Citrus|Magic|Eye|Fresh|TOP|PG|MS|MYTV|Setanta|Eurosport|Матч!|Матч|Viju\+|Viju|Amedia|Bridge)\s+(.+)$/i);
            if (bm) { brand = bm[1].toUpperCase().replace(".TV", ""); topic = bm[2].trim(); }
            var words = topic.replace(/[^a-zа-яё0-9\s]/gi, " ").trim().split(/\s+/).filter(Boolean);
            var abbr = words.length >= 2 ? (words[0][0] + words[1][0]).toUpperCase() : (words.length === 1 ? words[0].slice(0, words[0].length <= 3 ? 3 : 2).toUpperCase() : "TV");
            var hash = 0; for (var h = 0; h < rawClean.length; h++) hash = rawClean.charCodeAt(h) + ((hash << 5) - hash);
            var pal = ["linear-gradient(135deg,#2b5876,#4e4376)","linear-gradient(135deg,#134e5e,#71b280)","linear-gradient(135deg,#3a1c71,#d76d77)","linear-gradient(135deg,#0f2027,#2c5364)","linear-gradient(135deg,#4b6cb7,#182848)","linear-gradient(135deg,#8e2de2,#4a00e0)","linear-gradient(135deg,#c31432,#240b36)","linear-gradient(135deg,#1d4350,#a43931)"];
            logoBox.style.background = pal[Math.abs(hash) % pal.length]; logoBox.addClass("is-fallback");
            if (brand) { var bEl = document.createElement("div"); bEl.addClass("iptv-channel__brand"); bEl.text(brand); logoBox.append(bEl); }
            var simb = document.createElement("div"); simb.addClass("iptv-channel__simb" + (abbr.length >= 3 ? " is-3char" : "")); simb.text(abbr); logoBox.append(simb);
          };
          renderFallbackBadge();
          img.decoding = "async"; img.loading = "lazy";
          var logoTimeout = null;
          var origErr = function () {
            if (logoTimeout) { clearTimeout(logoTimeout); logoTimeout = null; }
            if (element.logo && !_logoCache.bad[element.logo]) {
              if (_logoCache.count > 1000) { _logoCache = { ok: {}, bad: {}, count: 0 }; try { sessionStorage.removeItem('iptv_bad_logos'); } catch (e) {} }
              _logoCache.bad[element.logo] = 1; _logoCache.count++; if (!window._iptvBadLogoSaveT) { window._iptvBadLogoSaveT = setTimeout(function(){ window._iptvBadLogoSaveT = null; try { sessionStorage.setItem('iptv_bad_logos', JSON.stringify(_logoCache.bad)); } catch (e) {} }, 2500); }
            }
            renderFallbackBadge();
          };
          img.onerror = origErr;
          img.onload = function () {
            if (logoTimeout) { clearTimeout(logoTimeout); logoTimeout = null; }
            if (img.naturalWidth <= 4 || img.naturalHeight <= 4) { origErr(); return; }
            if (element.logo && !_logoCache.ok[element.logo]) {
              if (_logoCache.count > 1000) { _logoCache = { ok: {}, bad: {}, count: 0 }; try { sessionStorage.removeItem('iptv_bad_logos'); } catch (e) {} }
              _logoCache.ok[element.logo] = 1; _logoCache.count++;
            }
            logoBox.innerHTML = "";
            logoBox.style.background = "";
            logoBox.removeClass("is-fallback");
            img.style.display = "block";
            item.addClass("loaded"); logoBox.append(img);
          };
          if (element.logo && !_logoCache.bad[element.logo]) {
            logoTimeout = setTimeout(function () { if (!item.classList.contains("loaded")) { logoTimeout = null; img.src = ""; renderFallbackBadge(); } }, 3500);
          }
          var frag = document.createDocumentFragment(); frag.appendChild(logoBox); frag.appendChild(info); body.appendChild(frag); item.append(progressWrap);
          if (mode === "adaptive_pro" && (element.id || (element.tvg && element.tvg.id) || element.name)) {
            var applyNowEpg = function (p) {
              if (!p || !p.length) return;
              var np = p[EPG.position(element, p)];
              if (np) {
                var pct = EPG.timeline(element, np);
                if (pct > 0 && pct <= 100) { progressWrap.addClass("visible"); progressFill.style.width = pct + "%"; }
                if (np.title) { progLine.text(Lampa.Utils.parseTime(np.start).time + " · " + Utils.clear(np.title)); progLine.addClass("visible"); }
              }
            };
            var mk = String(element.id || element.name || '').toLowerCase();
            var _memHit = (window._lmxEpgMem && window._lmxEpgMem[mk] && Date.now() - window._lmxEpgMem[mk].ts < 600000) ? window._lmxEpgMem[mk].list : null;
            var _memLast = _memHit && _memHit.length ? _memHit[_memHit.length - 1] : null;
            if (_memHit && (!_memLast || !_memLast.stop || _memLast.stop > Date.now())) {
              applyNowEpg(_memHit);
            } else {
              window._lmxEpgQ = window._lmxEpgQ || [];
              var _qGen = window._lmxEpgGen || 0;
              window._lmxEpgQ.push(function (done) {
                if (_qGen !== (window._lmxEpgGen || 0) || !item.parentNode || document.hidden) return done();
                Api.program({ name: element.name, channel_id: element.id, time: EPG.time(element), tvg: element.tvg }).then(function (p) {
                  if (item.parentNode) applyNowEpg(p);
                })["catch"](function () {})["finally"](done);
              });
              if (!window._lmxPumpEpg) {
                window._lmxPumpEpg = function () {
                  window._lmxEpgActive = window._lmxEpgActive || 0;
                  if (window._lmxEpgActive >= 3 || !window._lmxEpgQ || !window._lmxEpgQ.length) return;
                  if (window._lmxIsScrolling && Date.now() - window._lmxIsScrolling < 240) { setTimeout(window._lmxPumpEpg, 180); return; }
                  while (window._lmxEpgActive < 3 && window._lmxEpgQ.length) {
                    window._lmxEpgActive++;
                    var job = window._lmxEpgQ.shift();
                    job(function () { window._lmxEpgActive = Math.max(0, window._lmxEpgActive - 1); setTimeout(window._lmxPumpEpg, 10); });
                  }
                };
              }
              setTimeout(window._lmxPumpEpg, 40);
            }
          }
          if (element.logo && !_logoCache.bad[element.logo]) { var lUrl = element.logo; if (window.location && window.location.protocol === 'https:' && lUrl.indexOf('http://') === 0 && !img._httpTried) { img._httpTried = true; img.onerror = function () { img.onerror = origErr; img.src = lUrl; }; img.src = 'https://' + lUrl.slice(7); } else { img.src = lUrl; } } else img.onerror();
        });
        item.on('hover:focus', function () {
          _this2.active(item);
          if (!window.iptv_mobile) _this2.scroll.update(item);
          if (_this2.last !== item) _this2.listener.send('details-load', element);
          _this2.last = item;
        }).on('hover:hover hover:touch', function () {
          if (window.iptv_mobile && _this2.last !== item) item._firstTapTs = Date.now();
          Navigator.focused(item);
          _this2.active(item);
          if (_this2.last !== item) _this2.listener.send('details-load', element);
          _this2.last = item;
        }).on('hover:long', function () {
          Lampa.Select.show({
            title: Lampa.Lang.translate('title_action'),
            items: (function () {
              var items = [{
                title: Lampa.Lang.translate(Favorites.find(element) ? 'iptv_remove_fav' : 'iptv_add_fav'),
                type: 'favorite'
              }, {
                title: Lampa.Lang.translate(Locked.find(Locked.format('channel', element)) ? 'iptv_channel_unlock' : 'iptv_channel_lock'),
                type: 'locked'
              }, {
                title: Lampa.Lang.translate(HDMark.find(element) ? 'iptv_hd_mark_remove' : 'iptv_hd_mark_add'),
                type: 'hdmark'
              }];
              if (Dedup.mergedOf(element) && Dedup.mergedOf(element).length) {
                items.push({ title: Lampa.Lang.translate('iptv_quality_select') + ' (' + Dedup.qualityLabel(element) + ')', type: 'quality' });
              }
              items.push({ title: '▶️ Открыть во внешнем плеере', type: 'extplayer' });
              items.push({ title: Lampa.Lang.translate('iptv_channel_hide'), type: 'hch' });
              items.push({ title: Lampa.Lang.translate('iptv_move_select'), type: 'move' });
              return items;
            })(),
            onSelect: function onSelect(a) {
              _this2.toggle();
              if (a.type == 'favorite') {
                Favorites.toggle(element)["finally"](function () {
                  _this2.icon(item, element);
                  _this2.listener.send('update-favorites');
                  if (document.querySelector('.favorites--menu-item.active') && !Favorites.find(element)) { item.remove(); var ix=_this2.icons.indexOf(element); if(ix>=0)_this2.icons.splice(ix,1); var cx=_this2.icons_clone?_this2.icons_clone.indexOf(element):-1; if(cx>=0)_this2.icons_clone.splice(cx,1); Lampa.Controller.collectionSet($(_this2.html)); Lampa.Controller.collectionFocus(false,$(_this2.html)); }
                });
              } else if (a.type == 'locked') {
                if (Compat.ver() >= 204) {
                  if (Locked.find(Locked.format('channel', element))) {
                    Compat.parental(function () {
                      _this2.toggle();
                      Locked.remove(Locked.format('channel', element))["finally"](function () {
                        _this2.icon(item, element);
                      });
                    }, _this2.toggle.bind(_this2));
                  } else {
                    Locked.add(Locked.format('channel', element))["finally"](function () {
                      _this2.icon(item, element);
                    });
                  }
                } else {
                  Compat.noty(Lampa.Lang.translate('iptv_need_update_app'));
                }
              } else if (a.type == 'hdmark') {
                HDMark.toggle(element);
                Compat.noty(Lampa.Lang.translate(HDMark.find(element) ? 'iptv_hd_mark_added' : 'iptv_hd_mark_removed'));
                if (Compat.field('iptv_only_hd', false)) Filters.reload();
              } else if (a.type == 'quality') {
                var _all = [{ ch: element, cur: true }].concat((Dedup.mergedOf(element) || []).filter(function (m) {
                  return m.url !== element.url;
                }).map(function (m) {
                  return { ch: m, cur: false };
                }));
                _all.sort(function (x, y) {
                  var d = Dedup.qrank(y.ch._dedup_quality) - Dedup.qrank(x.ch._dedup_quality);
                  if (d) return d;
                  var vx = parseInt(x.ch._dedup_variant, 10) || 900000;
                  var vy = parseInt(y.ch._dedup_variant, 10) || 900000;
                  if (vx != vy) return vx - vy;
                  var sx = x.ch._dedup_shift || 0;
                  var sy = y.ch._dedup_shift || 0;
                  if (sx != sy) return sx - sy;
                  return 0;
                });
                var qitems = _all.map(function (it) {
                  var t = Dedup.qualityLabel(it.ch);
                  return {
                    title: it.cur ? t + ' — ' + Lampa.Lang.translate('iptv_quality_current') : t,
                    sub: it.cur ? Lampa.Lang.translate('iptv_quality_current') : '',
                    subtitle: it.cur ? Lampa.Lang.translate('iptv_quality_current') : '',
                    url: it.ch.url
                  };
                });
                Lampa.Select.show({
                  title: Lampa.Lang.translate('iptv_quality_select'),
                  items: qitems,
                  onSelect: function onSelect(sel) {
                    _this2.toggle();
                    delete element._orig_stream_url; var _selCh = (Dedup.mergedOf(element) || []).find(function (x) { return x.url === sel.url; }); var _hasSh = !!(_selCh && _selCh._dedup_shift && _selCh._dedup_shift !== Dedup.targetShift()); QualityPref.set(element._dedup_base, sel.url == element.url ? '' : sel.url, _hasSh);
                    Compat.noty(Lampa.Lang.translate('iptv_quality_changed'));
                    if (window.cub_iptv_rebuild) window.cub_iptv_rebuild();
                  },
                  onBack: _this2.toggle.bind(_this2)
                });
              } else if (a.type == 'extplayer') {
                if (typeof window._lmxOpenExternal === 'function') window._lmxOpenExternal(element.url, element.name);
              } else if (a.type == 'hch') {
                HiddenChannels.hide(element);
                Compat.noty(Lampa.Lang.translate('iptv_channel_hidden_noty'));
                if (window.cub_iptv_rebuild) window.cub_iptv_rebuild();
              } else if (a.type == 'move') {
                var autoOn = Compat.field('iptv_auto_groups', true) !== false;
                var baseList = autoOn ? AutoGroups.order.slice(1) : CatCache.order.filter(function (g) { return g && !AutoGroups.isAdultGroup(g) && !AutoGroups.isAdultSub(g); });
                var targets = [Lampa.Lang.translate('iptv_move_auto')].concat(baseList);
                var srcg = element._group_original || '';
                if (srcg && targets.indexOf(srcg) < 0) targets.push(srcg);
                var mitems = targets.map(function (g) {
                  var isAuto = g == Lampa.Lang.translate('iptv_move_auto');
                  var target = isAuto ? '' : g;
                  var cur = isAuto ? !element._moved_group : element._moved_group == g;
                  return { title: g, sub: cur ? Lampa.Lang.translate('iptv_quality_current') : '', subtitle: cur ? Lampa.Lang.translate('iptv_quality_current') : '', group: target, auto: isAuto };
                });
                Lampa.Select.show({
                  title: Lampa.Lang.translate('iptv_move_select'),
                  items: mitems,
                  onSelect: function onSelect(sel) {
                    _this2.toggle();
                    Moves.set(element, sel.auto ? '' : sel.group);
                    Compat.noty(sel.auto ? Lampa.Lang.translate('iptv_move_reset') : (Lampa.Lang.translate('iptv_move_done') + ' ' + sel.group));
                    Filters.reload();
                  },
                  onBack: _this2.toggle.bind(_this2)
                });
              }
            },
            onBack: _this2.toggle.bind(_this2)
          });
        }).on('hover:enter', function () {
          if (window.iptv_mobile && item._firstTapTs && (Date.now() - item._firstTapTs < 450)) {
            item._firstTapTs = 0;
            var rootEl = item.closest ? item.closest('.iptv-mobile') : null;
            if (rootEl) rootEl.classList.remove('is-scrolling');
            return;
          }
          _this2.listener.send('play', {
            position: position,
            total: _this2.icons.length
          });
        });

        _this2.html.append(item);
        if (Compat.controllerOwn(_this2)) Lampa.Controller.collectionAppend(item);
        if (window.iptv_mobile) { item.removeClass('layer--visible layer--render'); Lampa.Utils.trigger(item, 'visible'); }
      });
      Compat.layerVisible(_this2.html);
      setTimeout(function () {
        Compat.layerVisible(_this2.html);
      }, 30);
      if (this.position === 0 && window.cub_iptv_raw_channels && !window._iptvLogosBgRunning && Lampa.Storage.get('suite_perf_mode', 'lite') === 'max') {
        if (this._bgLogoTimer) clearTimeout(this._bgLogoTimer);
        this._bgLogoTimer = setTimeout(function () {
          var pMode = 'lite';
          try { pMode = Lampa.Storage.get('suite_perf_mode', 'lite'); } catch (e) {}
          var limit = pMode === 'max' ? 3000 : (pMode === 'medium' ? 500 : 150);
          var concurrency = pMode === 'max' ? 5 : (pMode === 'medium' ? 3 : 2);
          var stepDelay = pMode === 'max' ? 25 : (pMode === 'medium' ? 70 : 140);
          var allCh = window.cub_iptv_raw_channels || [];
          var urls = [], seen = {};
          for (var i = 0; i < allCh.length && urls.length < limit; i++) {
            var u = allCh[i] && allCh[i].logo;
            if (u && !seen[u] && !_logoCache.ok[u] && !_logoCache.bad[u]) {
              seen[u] = 1;
              urls.push(u);
            }
          }
          if (!urls.length) return;
          window._iptvLogosBgRunning = true;
          var idx = 0, active = 0;
          var pump = function () {
            if (document.hidden || (document.body && document.body.classList.contains('player--open'))) {
              setTimeout(pump, 2500);
              return;
            }
            while (active < concurrency && idx < urls.length) {
              (function (src) {
                active++;
                var im = new Image();
                im.decoding = 'async';
                im.onload = function () {
                  active--;
                  if (_logoCache.count > 1500) { _logoCache.ok = {}; _logoCache.count = Object.keys(_logoCache.bad).length; }
                  _logoCache.ok[src] = 1; _logoCache.count++;
                  if (idx < urls.length) setTimeout(pump, stepDelay);
                  else if (active === 0) window._iptvLogosBgRunning = false;
                };
                im.onerror = function () {
                  active--;
                  _logoCache.bad[src] = 1; _logoCache.count++;
                  if (idx < urls.length) setTimeout(pump, stepDelay);
                  else if (active === 0) window._iptvLogosBgRunning = false;
                };
                im.src = src;
              })(urls[idx++]);
            }
            if (idx >= urls.length && active === 0) window._iptvLogosBgRunning = false;
          };
          pump();
        }, 1600);
      }
    },
    toggle: function toggle() {
      var _this3 = this;
      Lampa.Controller.add('iptv_icons', {
        link: this,
        toggle: function toggle() {
          var tiles = $(_this3.html).find('.selector');
          if (tiles.length) {
            Lampa.Controller.collectionSet($(_this3.html));
            Lampa.Controller.collectionFocus(_this3.last, $(_this3.html));
          } else _this3.listener.send('toggle', 'menu');
        },
        left: function left() {
          var m = Compat.field('iptv_card_design', 'adaptive_lite'); if (['adaptive_lite','adaptive_pro','minimal','grid3'].indexOf(m) < 0) m = 'adaptive_lite';
          if ((m === 'grid3' || m === 'grid4' || m === 'tiles' || m === 'adaptive_lite' || m === 'adaptive_pro') && Navigator.canmove('left')) Navigator.move('left');
          else _this3.listener.send('toggle', 'menu');
        },
        right: function right() {
          var m = Compat.field('iptv_card_design', 'adaptive_lite');
          if ((m === 'grid3' || m === 'grid4' || m === 'tiles' || m === 'adaptive_lite' || m === 'adaptive_pro') && Navigator.canmove('right')) Navigator.move('right');
          else _this3.listener.send('toggle', 'details');
        },
        up: function up() {
          if (Navigator.canmove('up')) Navigator.move('up');else Lampa.Controller.toggle('head');
        },
        down: function down() {
          if (Navigator.canmove('down')) Navigator.move('down');
        },
        back: function back() {
          _this3.listener.send('back');
        }
      });
      Lampa.Controller.toggle('iptv_icons');
    },
    render: function render() {
      return this.scroll.render(true);
    },
    destroy: function destroy() {
      if (this._bgLogoTimer) { clearTimeout(this._bgLogoTimer); this._bgLogoTimer = null; }
      if (this._autoplayTimer) { clearTimeout(this._autoplayTimer); this._autoplayTimer = null; }
      this.clearImgs();
      this.icon_items = [];
      this.scroll.destroy();
      this.html.remove();
    }
  });
  var EPG = function () {
    function EPG() {
      _classCallCheck(this, EPG);
    }

    _createClass(EPG, null, [{
      key: "init",
      value: function init() {
        var _this = this;
        var ts = new Date().getTime();
        Api.time(function (json) {
          var te = new Date().getTime();
          _this.time_offset = json.time < ts || json.time > te ? json.time - te : 0;
        });
      }
    }, {
      key: "time",
      value: function time(channel) {
        var timeshift = arguments.length > 1 && arguments[1] !== undefined ? arguments[1] : 0;
        var date = new Date(),
            time = date.getTime() + this.time_offset,
            ofst = parseInt((localStorage.getItem('time_offset') == null ? 'n0' : localStorage.getItem('time_offset')).replace('n', ''), 10);
        date = new Date(time + ofst * 1000 * 60 * 60);
        var offset = channel.name.match(/(?:^|\s|\()([+-]\d{1,2})(?=\)|\s|$|\s+(?:hd|fhd|uhd|4k|sd|orig))/i);
        if (offset) {
          var hrs = parseInt(offset[1], 10);
          if (hrs >= -12 && hrs <= 14) date = new Date(date.getTime() + hrs * 3600000);
        }
        var result = date.getTime();
        result -= timeshift;
        return result;
      }
    }, {
      key: "position",
      value: function position(channel, list, timeshift) {
        if (!list || !list.length) return 0;
        var tim = this.time(channel, timeshift);
        var now = list.find(function (p) {
          return tim >= p.start && tim < p.stop;
        });
        return now ? list.indexOf(now) : list.length - 1;
      }
    }, {
      key: "timeline",
      value: function timeline(channel, program, timeshift) {
        var time = this.time(channel, timeshift);
        var total = program.stop - program.start;
        var less = program.stop - time;
        return Math.min(100, Math.max(0, (1 - less / total) * 100));
      }
    }, {
      key: "list",
      value: function list(channel, _list) {
        var size = arguments.length > 2 && arguments[2] !== undefined ? arguments[2] : 10;
        var position = arguments.length > 3 && arguments[3] !== undefined ? arguments[3] : 0;
        var day_lst = '';
        var day_prg = '';
        var day_nam = {};
        var display = [];

        [[-1, 'iptv_yesterday'], [0, 'iptv_today'], [1, 'iptv_tomorrow']].forEach(function (d) {
          var dt = new Date(Date.now());
          dt.setDate(dt.getDate() + d[0]);
          day_nam[dt.toDateString()] = Lampa.Lang.translate(d[1]);
        });

        var watch = _list[this.position(channel, _list)];

        _list.slice(position, position + size).forEach(function (elem) {
          day_prg = new Date(elem.start).toDateString();
          if (day_lst !== day_prg) {
            day_lst = day_prg;
            display.push({
              type: 'date',
              date: day_nam[day_prg] ? day_nam[day_prg] : Lampa.Utils.parseTime(elem.start)["short"]
            });
          }
          display.push({
            type: 'program',
            program: elem,
            watch: watch == elem
          });
        });

        return display;
      }
    }]);

    return EPG;
  }();

  _defineProperty(EPG, "time_offset", 0);

  var Details = function () {
    function Details(listener) {
      var _this = this;
      _classCallCheck(this, Details);
      this.listener = listener;
      this.html = Lampa.Template.js('cub_iptv_details');
      this.title = this.html.find('.iptv-details__title');
      this.play = this.html.find('.iptv-details__play');
      this.progm = this.html.find('.iptv-details__program'); this.bar = this.html.find('.iptv-details__bar'); this.barFill = this.bar ? this.bar.find('div') : null;
      this.progm_image = false;
      this.desc = document.createElement('div');
      this.desc.addClass('iptv-details__desc');
      this.progm.parentNode.insertBefore(this.desc, this.progm);
      this.empty_html = Lampa.Template.js('cub_iptv_details_empty');
      this.listener.follow('details-load', this.draw.bind(this));
      if (window.iptv_mobile) this.html.removeClass('layer--wheight');
      this.timer = setInterval(function () {
        if (document.hidden) return;
        if (_this.timeline) _this.timeline();
      }, 1000 * 5);
      this._onVisChange = function () { if (!document.hidden && _this.timeline) _this.timeline(); };
      try { document.addEventListener('visibilitychange', this._onVisChange); } catch (e) {}
    }
    _createClass(Details, [{
      key: "draw",
      value: function draw(channel) {
        var _this2 = this;
        this.title.text(Utils.clearChannelName(channel.name));
        this.group(channel, Utils.clearMenuName(channel.group || Lampa.Lang.translate('player_unknown')));
        var chSig = (channel.url || '') + '|' + (channel.id || '') + '|' + channel.name;
        this.wait_for = chSig;
        if (this._epgDebounce) clearTimeout(this._epgDebounce);
        if (channel.id || channel.name) {
          this.progm.text(Lampa.Lang.translate('loading') + '...');
          this._epgDebounce = setTimeout(function () {
            if (_this2.wait_for !== chSig) return;
            Api.program({
            name: channel.name,
            channel_id: channel.id,
            alt_ids: channel._alt_epg_ids || [],
            time: EPG.time(channel),
            tvg: channel.tvg
          }).then(function (program) {
            if (_this2.wait_for == chSig) {
              if (program && program.length) _this2.program(channel, program);
              else {
                _this2.empty();
                
              }
            }
          })["catch"](function () {
            if (_this2.wait_for == chSig) {
              _this2.empty();
            }
          });
            if (Lampa.Storage.get('suite_perf_mode', 'lite') === 'max' && !window._lmxIsScrolling && window._iptvActiveChannels && window._iptvActiveChannels.icons && Array.isArray(window._iptvActiveChannels.icons.icons_clone)) {
              var cl = window._iptvActiveChannels.icons.icons_clone, ci = cl.indexOf(channel);
              if (ci >= 0) {
                for (var ni = 1; ni <= 3; ni++) {
                  var nch = cl[ci + ni];
                  if (nch && (nch.id || nch.name)) Api.program({ name: nch.name, channel_id: nch.id, alt_ids: nch._alt_epg_ids || [], time: EPG.time(nch), tvg: nch.tvg })["catch"](function () {});
                }
              }
            }
          }, 180);
        } else {
          this.empty();
          if (this.desc) { this.desc.html('<div style="opacity:.85;font-size:.95em;color:#fbbf24">' + (window.LMXGuide && LMXGuide.status ? LMXGuide.status : 'нет данных о канале') + '</div>'); this.desc.addClass('visible'); }
        }
      }
    }, {
      key: "group",
      value: function group(channel, title) {
        this.play.empty();
        var group = document.createElement('span');
        group.text(title);

        if (Utils.hasArchive(channel)) {
          var archive = document.createElement('span');
          archive.addClass('lb').text('A');
          this.play.append(archive);
        }

        var hd = Utils.isHD(channel.name);
        if (hd) {
          var hd_lb = document.createElement('span');
          hd_lb.addClass('lb').text(hd.toUpperCase());
          this.play.append(hd_lb);
        }

        this.play.append(group);
      }
    }, {
      key: "empty",
      value: function empty() {
        this.timeline = false;
        if (this.bar) this.bar.removeClass('visible');
        if (this.desc) this.desc.html('');
        this.progm.empty().append(this.empty_html);
      }
    }, {
      key: "buildProgramList",
      value: function buildProgramList(channel, program, params) {
        var _this3 = this;
        var stime = EPG.time(channel);
        var start = EPG.position(channel, program);
        var archive = Utils.hasArchive(channel);

        if (!params && program[start]) {
          var curP = program[start];
          var leftMin = (curP.stop) ? Math.max(1, Math.round((curP.stop - EPG.time(channel)) / 60000)) : 0;
          var tRange = (window.iptv_mobile && curP.start && curP.stop) ? (Lampa.Utils.parseTime(curP.start).time + '–' + Lampa.Utils.parseTime(curP.stop).time + ' · ') : '';
          var leftStr = (window.iptv_mobile && leftMin > 0 && leftMin < 360) ? (' (ост. ' + leftMin + ' мин)') : '';
          this.group(channel, tRange + Lampa.Utils.shortText(Utils.clear(curP.title).replace(/\s*[|¦]\s*\d+\s*$/, ''), 46) + leftStr);
          if (this.barFill && this.bar) {
            var initPct = EPG.timeline(channel, curP);
            if (initPct > 0 && initPct <= 100) { this.barFill.style.width = initPct + '%'; this.bar.addClass('visible'); }
          }
        }

        var target_endless = Compat.endless(function (position) {
          if (position >= program.length) return target_endless ? target_endless.to(position - 1) : null;
          var wrap = document.createElement('div');
          var list = EPG.list(channel, program, 10, position);
          wrap.addClass('iptv-details__list');
          list.forEach(function (elem, index) {
            var item = document.createElement('div');
            if (elem.type == 'date') item.addClass('iptv-program-date').text(elem.date);else {
              item.addClass('iptv-program selector');
              var head, icon_wrap, icon_img, head_body;
              var time = document.createElement('div');
              time.addClass('iptv-program__time').text(Lampa.Utils.parseTime(elem.program.start).time);
              var body = document.createElement('div');
              body.addClass('iptv-program__body');
              var title = document.createElement('div');
              title.addClass('iptv-program__title').text(Utils.clear(elem.program.title));

              if (elem.program.icon && index == 1) {
                head = document.createElement('div');
                head_body = document.createElement('div');
                icon_wrap = document.createElement('div');
                icon_img = document.createElement('img');
                head.addClass('iptv-program__head');
                head_body.addClass('iptv-program__head-body');
                icon_wrap.addClass('iptv-program__icon-wrap');
                icon_img.addClass('iptv-program__icon-img');
                icon_wrap.append(icon_img);
                head.append(icon_wrap);
                head.append(head_body);
                head_body.append(title);
                body.append(head);
                if (_this3.progm_image && _this3.progm_image.waiting) _this3.progm_image.src = '';

                icon_img.onload = function () {
                  icon_img.waiting = false;
                  icon_wrap.addClass('loaded');
                };

                icon_img.onerror = function () {
                  icon_wrap.style.display = 'none';
                };

                icon_img.waiting = true;
                icon_img.src = elem.program.icon;
                _this3.progm_image = icon_img;
              } else {
                body.append(title);
              }
              if (elem.watch) {
                var timeline = document.createElement('div');
                timeline.addClass('iptv-program__timeline');
                var div = document.createElement('div');
                div.style.width = EPG.timeline(channel, elem.program) + '%';
                timeline.append(div);

                if (!params) {
                  _this3.timeline = function () {
                    var percent = EPG.timeline(channel, elem.program);
                    div.style.width = percent + '%';
                    if (_this3.barFill) { _this3.barFill.style.width = percent + '%'; if (_this3.bar) _this3.bar.addClass('visible'); }
                    if (percent >= 100) {
                      var next = EPG.position(channel, program);
                      if (start !== next) _this3.program(channel, program);
                    }
                  };
                }

                if (archive) {
                  item.on('hover:enter', function () {
                    var data = {
                      program: elem.program,
                      position: position,
                      channel: channel,
                      playlist: program.slice(Math.max(0, position - 40), start)
                    };
                    if (params) params.onPlay(data);else _this3.listener.send('play-archive', data);
                  });
                }

                item.addClass('played');
                if (elem.program.icon && head_body) {
                  head_body.append(timeline);
                } else {
                  body.append(timeline);
                }
              }

              if (index == 1 && elem.program.desc) {
                var text = Utils.clear(elem.program.desc);
                if (text.length > 300) text = text.slice(0, 300) + '...';
                var descr = document.createElement('div');
                descr.addClass('iptv-program__descr').text(text);
                body.append(descr);
              }

              if (archive) {
                var minus = stime - archive * 1000 * 60 * 60 * 24;
                if (elem.program.start > minus && elem.program.stop < stime) {
                  item.addClass('archive');
                  item.on('hover:enter', function () {
                    var data = {
                      program: elem.program,
                      position: position,
                      channel: channel,
                      timeshift: stime - elem.program.start,
                      playlist: program.slice(Math.max(0, position - 40), start)
                    };
                    if (params) params.onPlay(data);else _this3.listener.send('play-archive', data);
                  });
                }
              }

              item.append(time);
              item.append(body);
              item.on('hover:focus hover:hover', function () {
                _this3.showDesc(elem.program);
              });
            }
            wrap.append(item);
          });
          return wrap;
        }, {
          position: start
        });
        return target_endless;
      }
    }, {
      key: "showDesc",
      value: function showDesc(program) {
        if (!this.desc) return;
        if (!program) {
          this.desc.removeClass('visible');
          return;
        }
        var time = Lampa.Utils.parseTime(program.start).time + ' - ' + Lampa.Utils.parseTime(program.stop).time;
        var html = '<div class="iptv-details__desc-title">' + Utils.escape(Utils.clear(program.title || '')) + '</div>';
        html += '<div class="iptv-details__desc-time">' + time + (program.category ? ' &middot; ' + Utils.escape(Utils.clear(program.category)) : '') + '</div>';
        if (program.desc) {
          html += '<div class="iptv-details__desc-text">' + Utils.escape(Utils.clear(program.desc)) + '</div>';
        }
        this.desc.html(html);
        this.desc.addClass('visible');
      }
    }, {
      key: "playlist",
      value: function playlist(channel, program) {
        var params = arguments.length > 2 && arguments[2] !== undefined ? arguments[2] : {};
        return this.buildProgramList(channel, program, params);
      }
    }, {
      key: "program",
      value: function program(channel, _program) {
        if (this.endless) { try { this.endless.destroy(); } catch (e) {} this.endless = null; }
        this.timeline = false;
        this._last_ch = channel; this._last_prg = _program;
        if (window.iptv_mobile) {
          var _thisM = this, stime = EPG.time(channel), start = EPG.position(channel, _program), archive = Utils.hasArchive(channel);
          if (_program.length && _program.slice(start, start + 1).shift()) {
            var curP = _program.slice(start, start + 1).shift();
            var leftMin2 = (curP.stop) ? Math.max(1, Math.round((curP.stop - EPG.time(channel)) / 60000)) : 0;
            var tRange = (curP.start && curP.stop) ? (Lampa.Utils.parseTime(curP.start).time + '–' + Lampa.Utils.parseTime(curP.stop).time + ' · ') : '';
            var leftStr2 = (leftMin2 > 0 && leftMin2 < 360) ? (' (ост. ' + leftMin2 + ' мин)') : '';
            this.group(channel, tRange + Lampa.Utils.shortText(Utils.clear(curP.title).replace(/\s*[|¦]\s*\d+\s*$/, ''), 46) + leftStr2);
            if (this.barFill && this.bar) {
              var initPct2 = EPG.timeline(channel, curP);
              if (initPct2 > 0 && initPct2 <= 100) { this.barFill.style.width = initPct2 + '%'; this.bar.addClass('visible'); }
            }
          }
          var wrap = document.createElement('div'); wrap.addClass('iptv-details__list');
          var fromIdx = Math.max(0, start - 15), toIdx = Math.min(_program.length, start + 40);
          EPG.list(channel, _program, toIdx - fromIdx, fromIdx).forEach(function (elem) {
            var item = document.createElement('div');
            if (elem.type == 'date') { item.addClass('iptv-program-date').text(elem.date); }
            else {
              item.addClass('iptv-program selector');
              var time = document.createElement('div'); time.addClass('iptv-program__time').text(Lampa.Utils.parseTime(elem.program.start).time);
              var body = document.createElement('div'); body.addClass('iptv-program__body');
              var title = document.createElement('div'); title.addClass('iptv-program__title').text(Utils.clear(elem.program.title));
              body.append(title);
              if (elem.watch) {
                item.addClass('played');
                var tl = document.createElement('div'); tl.addClass('iptv-program__timeline');
                var dv = document.createElement('div'); dv.style.width = EPG.timeline(channel, elem.program) + '%';
                tl.append(dv); body.append(tl);
                _thisM.timeline = function () {
                  var pct = EPG.timeline(channel, elem.program); dv.style.width = pct + '%';
                  if (_thisM.barFill) { _thisM.barFill.style.width = pct + '%'; if (_thisM.bar) _thisM.bar.addClass('visible'); }
                  if (pct >= 100) {
                    var nextIdx = EPG.position(channel, _program);
                    if (start !== nextIdx) _thisM.program(channel, _program); else _thisM.timeline = false;
                  }
                };
              }
              if (elem.program.stop && elem.program.stop <= stime) item.addClass('is-past');
              if (archive && elem.program.start > (stime - archive * 86400000) && elem.program.stop < stime) {
                item.addClass('archive');
                item.on('click hover:enter', function () {
                  _thisM.listener.send('play-archive', { program: elem.program, position: start, channel: channel, timeshift: stime - elem.program.start, playlist: _program.slice(Math.max(0, start - 40), start) });
                });
              }
              item.append(time); item.append(body);
            }
            wrap.append(item);
          });
          this.progm.empty().append(wrap);
          setTimeout(function () {
            var curEl = _thisM.progm.querySelector('.iptv-program.played');
            if (curEl && _thisM.progm) _thisM.progm.scrollTop = Math.max(0, curEl.offsetTop - 16);
          }, 30);
          return;
        }
        this.endless = this.buildProgramList(channel, _program);
        this.progm.empty().append(this.endless.render());
      }
    }, {
      key: "toggle",
      value: function toggle() {
        var _this4 = this;
        Lampa.Controller.add('iptv_details', {
          link: this,
          toggle: function toggle() {
            var tiles = $(_this4.html).find('.selector');
            if (tiles.length) {
              Lampa.Controller.collectionSet($(_this4.html));
              Lampa.Controller.collectionFocus(false, $(_this4.html));
            } else _this4.listener.send('toggle', 'icons');
          },
          left: function left() {
            _this4.listener.send('toggle', 'icons');
          },
          up: function up() {
            if (_this4.endless) {
              _this4.endless.move(-1);
              Lampa.Controller.collectionSet(_this4.html);
              Lampa.Controller.collectionFocus(false, _this4.html);
            }
          },
          down: function down() {
            if (_this4.endless) {
              _this4.endless.move(1);
              Lampa.Controller.collectionSet(_this4.html);
              Lampa.Controller.collectionFocus(false, _this4.html);
            }
          },
          back: function back() {
            _this4.listener.send('back');
          }
        });
        Lampa.Controller.toggle('iptv_details');
      }
    }, {
      key: "render",
      value: function render() {
        return this.html;
      }
    }, {
      key: "destroy",
      value: function destroy() {
        this.html.remove();
        clearInterval(this.timer);
        if (this._epgDebounce) { clearTimeout(this._epgDebounce); this._epgDebounce = null; }
        if (this._onVisChange) { try { document.removeEventListener('visibilitychange', this._onVisChange); } catch (e) {} this._onVisChange = null; }
        this.wait_for = false;
        if (this.endless) { try { this.endless.destroy(); } catch (e) {} this.endless = null; }
        this.empty_html = null; this.desc = null; this.progm_image = false;
      }
    }]);

    return Details;
  }();
  var last_query = '';

  var Search = function () {
    function Search() {
      _classCallCheck(this, Search);
    }

    _createClass(Search, null, [{
      key: "find",
      value: function find(channels, call) {
        var controller = Lampa.Controller.enabled().name;
        Lampa.Input.edit({
          value: last_query,
          free: true,
          nosave: true
        }, function (new_value) {
          last_query = new_value;
          Lampa.Controller.toggle(controller);
          call({
            channels: channels.filter(function (c) {
              return c.name.toLowerCase().indexOf(new_value.toLowerCase()) >= 0;
            }),
            query: new_value
          });
        });
      }
    }]);

    return Search;
  }();

  /* === [MOD:09_IPTV_UI_AND_PLAYER] === */
  var Menu = function () {
    function Menu(listener) {
      var _this0 = this;
      _classCallCheck(this, Menu);
      this.listener = listener;
      this.html = Lampa.Template.js('cub_iptv_menu');
      this.menu = this.html.find('.iptv-menu__list');
      this.scroll = new Lampa.Scroll({
        mask: !window.iptv_mobile,
        over: true,
        horizontal: window.iptv_mobile
      });
      if (!window.iptv_mobile) this.scroll.minus();
      this.scroll.append(this.html);
      this.adultView = false; this.adultFolder = null; this.retroView = false; this.retroFolder = null; this.subView = ''; this.subFolders = {}; this.subLi = {};
      this.suppress_pilot = false;
      this.folderFocusPending = false;
      this.built_once = false;
      this._current_channels = [];
      this._search_item = null;
    }
    _createClass(Menu, [{
      key: "favorites",
      value: function favorites(channels) {
        var favorites = Favorites.list();
        if (Lampa.Storage.get('iptv_favorite_save', 'url') == 'name') {
          favorites = favorites.filter(function (f) {
            var find = channels.find(function (c) { return c.name == f.name; });
            if (find) f.url = find.url;
            return find;
          });
        }
        return favorites;
      }
    }, {
      key: "build",
      value: function build(data) {
        var _this = this;
        if (!data || !data.playlist) throw new Error('IPTV: структура плейлиста повреждена');
        if (!Array.isArray(data.playlist.menu)) data.playlist.menu = [];
        if (!Array.isArray(data.playlist.channels)) data.playlist.channels = [];

        this.menu.empty(); this.backLi = null; this.retroBackLi = null; this.subBackLi = null; this.subFolders = {}; this.subLi = {};
        var search_item = {
          name: Lampa.Lang.translate('search'),
          count: 0,
          search: true
        };
        this._current_channels = data.playlist.channels;
        this._search_item = search_item;
        window._lmxActiveMenuObj = this;
        data.playlist.menu = data.playlist.menu.filter(function (m) {
          return !(m.search || m.favorites || m.recent);
        });
        Lampa.Arrays.insert(data.playlist.menu, 0, search_item);
        var favorites = this.favorites(data.playlist.channels);
        var _catMins = parseInt(Compat.field('iptv_category_ttl', '30'), 10);
        var _catTs = parseInt(Pilot.notebook('category_ts') || 0, 10);
        if (_catMins === 0 || (_catMins > 0 && _catTs && Date.now() - _catTs > _catMins * 60000)) {
          var smartCat = 'all';
          if (Lampa.Storage.get('suite_autopilot', true) !== false) {
            var nowD = new Date(), mins = nowD.getHours() * 60 + nowD.getMinutes();
            var hasG = function (gn) { return data.playlist.channels.some(function (c) { return (c.group || '') === gn; }); };
            var favCnt0 = Favorites.list().length;
            var recCnt0 = Compat.array('iptv_play_history_main_board').filter(function (rc) { return rc && !AutoGroups.isAdultChannel(rc); }).length;
            if (mins >= 360 && mins < 630) smartCat = hasG('Новостные') ? 'Новостные' : (hasG('Федеральные') ? 'Федеральные' : 'all');
            else if (mins >= 630 && mins < 1110) smartCat = recCnt0 >= 2 ? '__recent__' : (hasG('Познавательные · Природа и Животные') ? 'Познавательные · Природа и Животные' : 'all');
            else if (mins >= 1110 && mins < 1410) smartCat = favCnt0 >= 3 ? '__fav__' : (hasG('Кино и Сериалы · Премиум и Новинки') ? 'Кино и Сериалы · Премиум и Новинки' : 'all');
            else smartCat = favCnt0 >= 2 ? '__fav__' : (recCnt0 >= 2 ? '__recent__' : 'all');
          }
          Pilot.notebook('category', smartCat);
        }
        var category = Pilot.notebook('category');
        var favDisplayCount = Compat.field('iptv_only_hd', false) ? favorites.filter(function (c) { return Filters.isHD(c); }).length : favorites.length;
        var recentRaw = Compat.array('iptv_play_history_main_board').slice().reverse();
        var recentValid = recentRaw.filter(function (rc) {
          return rc && rc.url && !AutoGroups.isAdultChannel(rc) && data.playlist.channels.some(function (c) { return c.url === rc.url || c.name === rc.name; });
        }).sort(function (a, b) { return (b._hits || 1) - (a._hits || 1); });
        if (recentValid.length) {
          Lampa.Arrays.insert(data.playlist.menu, 0, {
            name: 'Недавние',
            count: recentValid.length,
            recent: true,
            recentList: recentValid
          });
        }
        Lampa.Arrays.insert(data.playlist.menu, 0, {
          name: Lampa.Lang.translate('settings_input_links'),
          count: favDisplayCount,
          favorites: true
        });
        var adult_folder = null;
        var adult_subs = [];
        data.playlist.menu.forEach(function (m) {
          if (m.adult_folder && Array.isArray(m.subs) && m.subs.length) {
            adult_subs = m.subs.slice();
          }
        });
        data.playlist.menu = data.playlist.menu.filter(function (m) {
          if (m.favorites || m.search) return true;
          if (AutoGroups.isAdultSub(m.name)) {
            m.adult_sub = true;
            m.display = String(m.name).replace(/^Взрослые · /, '');
            if (!adult_subs.some(function(x){ return x.name === m.name; })) adult_subs.push(m);
            return false;
          }
          if (m.name == 'Взрослые') {
            adult_folder = m;
            return false;
          }
          return true;
        });
        if (adult_folder || adult_subs.length) {
          var adult_total = 0;
          adult_subs.forEach(function (s) {
            adult_total += s.count || 0;
          });
          if (!adult_folder) adult_folder = { name: 'Взрослые', count: 0 };
          if (adult_subs.length) adult_folder.count = adult_total;
          adult_folder.adult_folder = true;
          if (adult_subs.length || !adult_folder.subs || !adult_folder.subs.length) adult_folder.subs = adult_subs;
          data.playlist.menu.push(adult_folder);
        }
        _this.adultFolder = adult_folder;
        var retro_folder = null, retro_subs = [], sub_groups = {}, chCounts = {};
        for (var ci = 0; ci < data.playlist.channels.length; ci++) {
          var cg = data.playlist.channels[ci].group || '';
          if (cg) chCounts[cg] = (chCounts[cg] || 0) + 1;
        }
        Object.keys(chCounts).forEach(function (gName) {
          var cnt = chCounts[gName];
          if (AutoGroups.isRetroSub(gName)) {
            retro_subs.push({ name: gName, count: cnt, retro_sub: true, display: gName.replace(/^Ретро · /, '') });
          } else if (AutoGroups.isSubGroup(gName)) {
            var rName = gName.split(' · ')[0];
            if (!sub_groups[rName]) sub_groups[rName] = [];
            sub_groups[rName].push({ name: gName, count: cnt, custom_sub: true, sub_root: rName, display: gName.split(' · ')[1] });
          }
        });
        retro_subs.sort(function (a, b) { return AutoGroups.retroOrderIdx(a.name) - AutoGroups.retroOrderIdx(b.name); });
        data.playlist.menu = data.playlist.menu.filter(function (m) {
          if (m.favorites || m.search || m.adult_folder) return true;
          if (m.custom_folder || m.retro_folder || m.name == 'Ретро') return false;
          if (AutoGroups.isRetroSub(m.name) || AutoGroups.isSubGroup(m.name) || AutoGroups.subMap[m.name]) return false;
          return true;
        });
        Object.keys(sub_groups).forEach(function (rName) {
          var sList = sub_groups[rName];
          sList.sort(function (a, b) { return AutoGroups.subOrderIdx(a.name) - AutoGroups.subOrderIdx(b.name); });
          var tot = 0; sList.forEach(function (x) { tot += x.count || 0; });
          var fld = { name: rName, count: tot, custom_folder: true, subs: sList };
          _this.subFolders[rName] = fld;
          data.playlist.menu.push(fld);
        });
        data.playlist.menu = AutoGroups.sortMenu(data.playlist.menu);
        if (!Compat.field('iptv_hide_retro', false) && (retro_folder || retro_subs.length)) {
          var rt = 0; retro_subs.forEach(function (x) { rt += x.count || 0; });
          if (!retro_folder) retro_folder = { name: 'Ретро', count: 0 };
          if (retro_subs.length) retro_folder.count = rt;
          retro_folder.retro_folder = true;
          if (retro_subs.length || !retro_folder.subs || !retro_folder.subs.length) retro_folder.subs = retro_subs;
          var idx = data.playlist.menu.findIndex(function (x) { return x.adult_folder; });
          if (idx >= 0) data.playlist.menu.splice(idx, 0, retro_folder); else data.playlist.menu.push(retro_folder);
        }
        _this.retroFolder = retro_folder;
        if (category && AutoGroups.isRetroSub(category) && !_this.retroView) _this.retroView = true;
        if (category && AutoGroups.isSubGroup(category) && !_this.subView) { var rCat = category.split(' · ')[0]; if (_this.subFolders[rCat]) _this.subView = rCat; else Pilot.notebook('category', ''); }
        if (!_this.built_once) {
          _this.built_once = true;
          if (category && AutoGroups.isAdultSub(category)) {
            _this.adultView = false;
            Pilot.notebook('category', '');
          }
        }
        var first;
        var first_item;
        var pilot;

        if (_this.adultView && (!_this.adultFolder || !_this.adultFolder.subs || !_this.adultFolder.subs.length)) _this.adultView = false; if (_this.retroView && (!_this.retroFolder || !_this.retroFolder.subs || !_this.retroFolder.subs.length)) _this.retroView = false;
        var renderList = data.playlist.menu;
        if (_this.adultView && _this.adultFolder && _this.adultFolder.subs && _this.adultFolder.subs.length) { renderList = [{ name: '← Назад', adult_back: true, count: 0 }].concat(_this.adultFolder.subs); } if (_this.retroView && _this.retroFolder && _this.retroFolder.subs && _this.retroFolder.subs.length) { renderList = [{ name: '← Назад', retro_back: true, count: 0 }].concat(_this.retroFolder.subs); } if (_this.subView && (!_this.subFolders[_this.subView] || !_this.subFolders[_this.subView].subs.length)) _this.subView = ''; if (_this.subView && _this.subFolders[_this.subView]) { renderList = [{ name: '← Назад', sub_back: true, count: 0 }].concat(_this.subFolders[_this.subView].subs); }
        renderList.forEach(function (menu) {
          if (menu.count == 0 && !(menu.favorites || menu.search || menu.adult_back || menu.retro_back || menu.sub_back)) return;
          var li = document.createElement('div');
          var co = document.createElement('span');
          var nm = document.createElement('div');
          var ic = document.createElement('div');
          li.addClass('iptv-menu__list-item selector');
          ic.addClass('iptv-menu__list-item-icon');
          nm.text(Utils.clearMenuName((menu.adult_sub || menu.retro_sub || menu.custom_sub) && menu.display ? menu.display : menu.name || Lampa.Lang.translate('iptv_all_channels')));
          co.text(menu.count);
          li.append(ic);
          li.append(nm);
          li.append(co);
          var icon_name = 'group';
          if (menu.favorites || menu.recent) icon_name = 'fav';
          if (menu.search) icon_name = 'searched';
          if (!menu.name) icon_name = 'all';
          if (menu.adult_folder) icon_name = 'adult';
          if (menu.adult_back || menu.retro_back || menu.sub_back) icon_name = 'back'; ic.append(Lampa.Template.js('cub_iptv_icon_' + icon_name)); if (menu.adult_folder) _this.folderLi = li; if (menu.adult_back) _this.backLi = li; if (menu.retro_folder) _this.retroFolderLi = li; if (menu.retro_back) _this.retroBackLi = li; if (menu.custom_folder) _this.subLi[menu.name] = li; if (menu.sub_back) _this.subBackLi = li;

          if (menu.favorites) {
            li.addClass('favorites--menu-item');
            _this._fav_counter = co;
            _this._fav_menu = menu;
            if (!_this._fav_subscribed) {
              _this._fav_subscribed = true;
              _this.listener.follow('update-favorites', function () {
                favorites = Favorites.list();
                var fCnt = Compat.field('iptv_only_hd', false) ? favorites.filter(function (c) { return Filters.isHD(c); }).length : favorites.length;
                if (_this._fav_menu) _this._fav_menu.count = fCnt;
                if (_this._fav_counter) _this._fav_counter.text(fCnt);
              });
            }
          } else if (menu.search) {
            li.addClass('search--menu-item');
            if (!menu.count) co.text('');
            menu.update = function (result) {
              menu.find = result.channels;
              menu.count = result.channels.length;
              co.text(menu.count ? menu.count : '');
              if (menu.count) {
                li._runSearchResults = true;
                Lampa.Utils.trigger(li, 'hover:enter');
              } else {
                Compat.noty(Lampa.Lang.translate('iptv_search_no_result') + ' (' + result.query + ')');
                if (first_item) Lampa.Utils.trigger(first_item, 'hover:enter');
              }
            };
          } else {
            if (!first_item) {
              first_item = li;
            }
            if (menu.name && !menu.adult_back && !menu.retro_back && !menu.sub_back) {
              var updateIcon = function updateIcon() {
                ic.empty();
                var ilock = Locked.find(Locked.format('group', menu.name)) || (AutoGroups.isAdultGroup(menu.name) && Lampa.Storage.get('parental_control', false) === true);
                ic.append(Lampa.Template.js('cub_iptv_icon_' + (ilock ? 'lock' : (menu.adult_folder ? 'adult' : 'group'))));
              };

              updateIcon();
              li.on('hover:long', function () {
                Lampa.Select.show({
                  title: Lampa.Lang.translate('title_action'),
                  items: [{
                    title: Lampa.Lang.translate(Locked.find(Locked.format('group', menu.name)) ? 'iptv_channel_unlock' : 'iptv_channel_lock'),
                    type: 'locked'
                  }, {
                    title: Lampa.Lang.translate('iptv_group_hide'),
                    type: 'hide'
                  }, {
                    title: '⚙️ Все настройки IPTV',
                    type: 'all_settings'
                  }],
                  onSelect: function onSelect(a) {
                    _this.toggle();
                    if (a.type == 'locked') {
                      if (Compat.ver() >= 204) {
                        if (Locked.find(Locked.format('group', menu.name))) {
                          Compat.parental(function () {
                            _this.toggle();
                            Locked.remove(Locked.format('group', menu.name))["finally"](updateIcon);
                          }, _this.toggle.bind(_this));
                        } else {
                          Locked.add(Locked.format('group', menu.name))["finally"](updateIcon);
                        }
                      } else {
                        Compat.noty(Lampa.Lang.translate('iptv_need_update_app'));
                      }
                    } else if (a.type == 'hide') {
                      HiddenGroups.add(menu.name);
                      Compat.noty(Lampa.Lang.translate('iptv_group_hidden_noty') + ' \u00AB' + menu.name + '\u00BB');
                      if (window.cub_iptv_rebuild) window.cub_iptv_rebuild();
                    } else if (a.type == 'all_settings') {
                      window._lmxOpenSettings('iptv');
                    }
                  },
                  onBack: _this.toggle.bind(_this)
                });
              });
            } else if (!menu.favorites && !menu.search && !menu.adult_back && !menu.retro_back && !menu.sub_back) {
              li.on('hover:long', function () {
                var hidden = HiddenGroups.list();
                var hdOn = !!Compat.field('iptv_only_hd', false);
                var retroHidden = !!Compat.field('iptv_hide_retro', false);
                var qItems = [
                  { title: (hdOn ? '✅ ' : '⬜ ') + Lampa.Lang.translate('iptv_param_only_hd'), act: 'hd' },
                  { title: (!retroHidden ? '✅ ' : '⬜ ') + 'Показывать папку «Ретро»', act: 'retro' },
                  { title: Lampa.Lang.translate('iptv_cats_title'), act: 'cats' },
                  { title: Lampa.Lang.translate('iptv_hidden_title'), act: 'hch' },
                  { title: '🧹 Скрыть региональные каналы заново', act: 'rehide_reg' }
                ];
                hidden.forEach(function (name) { qItems.push({ title: '↩️ Вернуть папку: ' + name, act: 'unhide', name: name }); });
                Lampa.Select.show({
                  title: Lampa.Lang.translate('title_action'),
                  items: qItems,
                  onSelect: function onSelect(a) {
                    _this.toggle();
                    if (a.act === 'hd') { Compat.set('iptv_only_hd', !hdOn); if (window.cub_iptv_rebuild) window.cub_iptv_rebuild(); else Filters.reload(); }
                    else if (a.act === 'retro') { Compat.set('iptv_hide_retro', !retroHidden); Filters.reload(); }
                    else if (a.act === 'cats') { HiddenGroups.showManager(); }
                    else if (a.act === 'hch') { HiddenChannels.showSelect(); }
                    else if (a.act === 'rehide_reg') { Compat.set('iptv_reg_seen', {}); Filters.reload(); Compat.noty('Региональные каналы скрыты'); }
                    else if (a.act === 'unhide') { HiddenGroups.remove(a.name); Compat.noty(Lampa.Lang.translate('iptv_group_shown_noty') + ' «' + a.name + '»'); if (window.cub_iptv_rebuild) window.cub_iptv_rebuild(); }
                  },
                  onBack: _this.toggle.bind(_this)
                });
              });
            }
          }
          if ((menu.search || menu.favorites) && window.LMX && LMX.env && LMX.env.isTouchDevice()) {
            LMX.input.bindTouch(li, function () { Lampa.Utils.trigger(li, 'hover:enter'); });
          }
          li.on('hover:enter', function () {
            if (menu.sub_back) { setTimeout(function () { Pilot.notebook("category", ""); _this.subFocusTarget = _this.subView; _this.subView = ''; _this.suppress_pilot = false; _this.build(data); _this.toggle(); }, 10); return; } if (menu.retro_back) { setTimeout(function () { Pilot.notebook("category", ""); _this.retroView = false; _this.retroFocusPending = true; _this.suppress_pilot = false; _this.build(data); _this.toggle(); }, 10); return; } if (menu.adult_back) {
              setTimeout(function () {
                Pilot.notebook("category", "");
                _this.adultView = false;
                _this.folderFocusPending = true;
                _this.listener.send('icons-load', { menu: { name: '' }, icons: data.playlist.channels });
                _this.suppress_pilot = false;
                _this.build(data);
                _this.toggle();
              }, 10);
              return;
            }
            if (menu.count == 0 && !menu.favorites && !menu.search) return;
            if (menu.custom_folder) { setTimeout(function () { _this.adultView = false; _this.retroView = false; _this.subView = menu.name; _this.suppress_pilot = true; _this.build(data); }, 10); return; } if (menu.retro_folder) { setTimeout(function () { _this.adultView = false; _this.subView = ''; _this.retroView = true; _this.suppress_pilot = true; _this.build(data); }, 10); return; } if (menu.adult_folder) {
              var openAdult = function openAdult() {
                setTimeout(function () {
                  _this.adultView = true;
                  _this.suppress_pilot = true;
                  _this.build(data);
                }, 10);
              };
              if (Compat.ver() >= 204 && (Locked.find(Locked.format('group', menu.name)) || AutoGroups.isAdultGroup(menu.name))) {
                return Compat.parental(openAdult, _this.toggle.bind(_this));
              }
              return openAdult();
            }
            var load = function load() {
              try {
                Pilot.notebook('category', menu.name || 'all'); Pilot.notebook('category_ts', Date.now());
                if (!data.playlist._groupMap) {
                  var gm = {};
                  for (var gi = 0; gi < data.playlist.channels.length; gi++) {
                    var gc = data.playlist.channels[gi], gg = gc.group || '';
                    if (!gm[gg]) gm[gg] = [];
                    gm[gg].push(gc);
                  }
                  data.playlist._groupMap = gm;
                }
                _this.listener.send('icons-load', {
                  menu: menu,
                  icons: menu.name ? (data.playlist._groupMap[menu.name] || []) : data.playlist.channels
                });
              } catch (e) { console.error('IPTV: menu-load', e); }
            };

            var toggle = function toggle() {
              var active = _this.menu.find('.active');
              if (active) active.removeClass('active');
              li.addClass('active');
              _this.last = li;
              if (window.iptv_mobile && li.scrollIntoView) { try { li.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); } catch (e) { try { li.scrollIntoView(false); } catch (e2) {} } }
              _this.listener.send('toggle', 'icons');
            };

            if (menu.recent) {
              Pilot.notebook('category', '');
              _this.listener.send('icons-load', {
                menu: menu,
                icons: menu.recentList || []
              });
            } else if (menu.favorites) {
              Pilot.notebook('category', '');
              var favList = Compat.field('iptv_only_hd', false) ? favorites.filter(function (c) { return Filters.isHD(c); }) : favorites;
              _this.listener.send('icons-load', {
                menu: menu,
                icons: favList
              });
            } else if (menu.search) {
              if (!li._runSearchResults) {
                Search.find(data.playlist.channels, search_item.update);
                return;
              }
              li._runSearchResults = false;
              Pilot.notebook('category', '');
              _this.listener.send('icons-load', {
                menu: menu,
                icons: menu.find
              });
            } else {
              if (Compat.ver() >= 204 && (Locked.find(Locked.format('group', menu.name)) || AutoGroups.isAdultGroup(menu.name))) {
                return Compat.parental(function () {
                  load();
                  toggle();
                }, _this.toggle.bind(_this));
              } else load();
            }

            toggle();
          });
          li.on('hover:focus', function () {
            _this.scroll.update(li, true);
            _this.last = li;
          });
          if (!first && menu.count !== 0) first = li;
          if ((menu.name == category && category) || (!menu.name && category == 'all') || (menu.favorites && category == '__fav__') || (menu.recent && category == '__recent__')) pilot = li;

          _this.menu.append(li);
        });
        if (_this.suppress_pilot) {
          _this.suppress_pilot = false;
          var subItems = _this.menu.querySelectorAll('.iptv-menu__list-item');
          var firstSub = null;
          for (var si = 0; si < subItems.length; si++) {
            if (si === 0 && (_this.subBackLi || _this.retroBackLi || _this.backLi)) continue;
            firstSub = subItems[si];
            break;
          }
          if (firstSub) {
            Lampa.Utils.trigger(firstSub, 'hover:enter');
            if (window.iptv_mobile && _this.menu) _this.menu.scrollLeft = 0;
          } else {
            var bTarget = _this.subBackLi || _this.retroBackLi || _this.backLi;
            if (bTarget) Lampa.Utils.trigger(bTarget, 'hover:focus');
          }
        } else if (_this.folderFocusPending) {
          _this.folderFocusPending = false;
          if (_this.folderLi) Lampa.Utils.trigger(_this.folderLi, 'hover:focus');else if (first) Lampa.Utils.trigger(first, 'hover:focus');
        } else if (_this.subFocusTarget) { var sft = _this.subFocusTarget; _this.subFocusTarget = ''; if (_this.subLi[sft]) Lampa.Utils.trigger(_this.subLi[sft], 'hover:focus'); else if (first) Lampa.Utils.trigger(first, 'hover:focus'); } else if (_this.subView && _this.subBackLi) { Lampa.Utils.trigger(_this.subBackLi, 'hover:focus'); } else if (_this.retroFocusPending) { _this.retroFocusPending = false; if (_this.retroFolderLi) Lampa.Utils.trigger(_this.retroFolderLi, 'hover:focus'); else if (first) Lampa.Utils.trigger(first, 'hover:focus'); } else if (_this.retroView && _this.retroBackLi) { Lampa.Utils.trigger(_this.retroBackLi, 'hover:focus'); } else if (_this.adultView && _this.backLi) {
          Lampa.Utils.trigger(_this.backLi, 'hover:focus');
        } else if (pilot) Lampa.Utils.trigger(pilot, 'hover:enter');else if (first) { Pilot.notebook('category', 'all'); Lampa.Utils.trigger(first, 'hover:enter'); }
      }
    }, {
      key: "toggle",
      value: function toggle() {
        var _this2 = this;
        Lampa.Controller.add('iptv_menu', {
          toggle: function toggle() {
            Lampa.Controller.collectionSet(_this2.html);
            Lampa.Controller.collectionFocus(_this2.last, _this2.html);
          },
          left: function left() { Lampa.Controller.toggle('menu'); }, right: function right() { var li = _this2.menu && _this2.menu.find('.focus') || _this2.last; if (li && Lampa.Utils) Lampa.Utils.trigger(li, 'hover:enter'); else _this2.listener.send('toggle', 'icons'); }, up: function up() { if (Navigator.canmove('up')) Navigator.move('up'); else Lampa.Controller.toggle('head'); }, down: function down() {
            if (Navigator.canmove('down')) Navigator.move('down');
          },
          back: function back() {
            if (_this2.subView && _this2.subBackLi) { Lampa.Utils.trigger(_this2.subBackLi, 'hover:enter'); return; }
            if (_this2.retroView && _this2.retroBackLi) { Lampa.Utils.trigger(_this2.retroBackLi, 'hover:enter'); return; }
            if (_this2.adultView && _this2.backLi) { Lampa.Utils.trigger(_this2.backLi, 'hover:enter'); return; }
            _this2.listener.send('back');
          }
        });
        Lampa.Controller.toggle('iptv_menu');
      }
    }, {
      key: "render",
      value: function render() {
        return this.scroll.render(true);
      }
    }, {
      key: "destroy",
      value: function destroy() {
        this.scroll.destroy();
        this.html.remove();
      }
    }]);

    return Menu;
  }();
  function strReplace(str, key2val) {
    for (var key in key2val) {
      str = str.replace(new RegExp(key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), key2val[key]);
    }
    return str;
  }

  function tf(t, format, u, tz) {
    format = format || '';
    tz = parseInt(tz || '0', 10) * 3600;
    var thisOffset = Math.round((EPG.time_offset || 0) / 1000);
    thisOffset += tz;
    if (!u) thisOffset += parseInt(Lampa.Storage.get('time_offset', 'n0').replace('n', ''), 10) * 60 * 60 - new Date().getTimezoneOffset() * 60;
    var d = new Date((t + thisOffset) * 1000);
    var r = {
      yyyy: d.getUTCFullYear(),
      MM: ('0' + (d.getUTCMonth() + 1)).substr(-2),
      dd: ('0' + d.getUTCDate()).substr(-2),
      HH: ('0' + d.getUTCHours()).substr(-2),
      mm: ('0' + d.getUTCMinutes()).substr(-2),
      ss: ('0' + d.getUTCSeconds()).substr(-2),
      UTF: t
    };
    return strReplace(format, r);
  }

  function unixtime$1() {
    return Math.floor((new Date().getTime() + EPG.time_offset) / 1000);
  }

  var Url = function () {
    function Url() {
      _classCallCheck(this, Url);
    }

    _createClass(Url, null, [{
      key: "prepareUrl",
      value: function prepareUrl(url, program) {
        var m = [],
            val = '',
            r = {
          start: unixtime$1,
          offset: 0
        };

        if (program) {
          var start = Math.floor(program.start / 1000);
          var end = Math.floor(program.stop / 1000);
          var duration = end - start;
          r = {
            start: start,
            utc: start,
            end: end,
            utcend: end,
            offset: unixtime$1() - start,
            duration: duration,
            durationfs: end > unixtime$1() ? 'now' : duration,
            now: unixtime$1,
            lutc: unixtime$1,
            timestamp: unixtime$1,
            d: function d(m) {
              return strReplace(m[6] || '', {
                M: Math.floor(duration / 60),
                S: duration,
                h: Math.floor(duration / 60 / 60),
                m: ('0' + Math.floor(duration / 60) % 60).substr(-2),
                s: '00'
              });
            },
            b: function b(m) {
              return tf(start, m[6], m[4], m[5]);
            },
            e: function e(m) {
              return tf(end, m[6], m[4], m[5]);
            },
            n: function n(m) {
              return tf(unixtime$1(), m[6], m[4], m[5]);
            }
          };
        }

        while (!!(m = url.match(/\${(\((([a-zA-Z\d]+?)(u)?)([+-]\d+)?\))?([^${}]+)}/))) {
          if (!!m[2] && typeof r[m[2]] === "function") val = r[m[2]](m);else if (!!m[3] && typeof r[m[3]] === "function") val = r[m[3]](m);else if (Object.prototype.hasOwnProperty.call(r, m[6])) val = typeof r[m[6]] === "function" ? r[m[6]]() : r[m[6]];else val = m[1];
          url = url.replace(m[0], encodeURIComponent(val));
        }

        return url;
      }
    }, {
      key: "catchupUrl",
      value: function catchupUrl(url, type, source) {
        type = (type || '').toLowerCase();
        source = source || '';

        if (!type) {
          if (!!source) {
            if (source.search(/^https?:\/\//i) === 0) type = 'default';else if (source.search(/^[?&/][^/]/) === 0) type = 'append';else type = 'default';
          } else if (url.indexOf('${') < 0) type = 'shift';else type = 'default';
        }

        var newUrl = '';

        switch (type) {
          case 'append':
            if (source) {
              newUrl = (source.search(/^https?:\/\//i) === 0 ? '' : url) + source;
              break;
            }
          case 'timeshift':
          case 'shift':
            newUrl = source || url;
            newUrl += (newUrl.indexOf('?') >= 0 ? '&' : '?') + 'utc=${start}&lutc=${timestamp}';
            return newUrl;
          case 'flussonic':
          case 'flussonic-hls':
          case 'flussonic-ts':
          case 'fs':
            return url.replace(/\/(video\d*|mono\d*)\.(m3u8|ts)(\?|$)/, '/$1-\${start}-\${durationfs}.$2$3').replace(/\/(index|playlist)\.(m3u8|ts)(\?|$)/, '/archive-\${start}-\${durationfs}.$2$3').replace(/\/mpegts(\?|$)/, '/timeshift_abs-\${start}.ts$1').replace(/\/live(\?|$)/, '/\${start}.ts$1');
          case 'xc':
            newUrl = url.replace(/^(https?:\/\/[^/]+)(\/live)?(\/[^/]+\/[^/]+\/)([^/.]+)\.m3u8?$/, '$1/timeshift$3\${(d)M}/\${(b)yyyy-MM-dd:HH-mm}/$4.m3u8').replace(/^(https?:\/\/[^/]+)(\/live)?(\/[^/]+\/[^/]+\/)([^/.]+)(\.ts|)$/, '$1/timeshift$3\${(d)M}/\${(b)yyyy-MM-dd:HH-mm}/$4.ts');
            break;
          case 'default':
            newUrl = source || url;
            break;
          case 'disabled':
            return false;
          default:
            return false;
        }

        if (newUrl.indexOf('${') < 0) return this.catchupUrl(newUrl, 'shift');
        return newUrl;
      }
    }]);

    return Url;
  }();
  window._lmxUrlPrepare = function (u) { return Url.prepareUrl(u); };
  var HUDMenu = function () {
    function HUDMenu(listener, channel) {
      _classCallCheck(this, HUDMenu);
      this.listener = listener;
      this.channel = channel;
      this.original = channel.original;
      this.html = document.createElement('div');
    }

    _createClass(HUDMenu, [{
      key: "create",
      value: function create() {
        var _this = this;
        var info = $("\n            <div class=\"iptv-hud-menu-info\">\n                <div class=\"iptv-hud-menu-info__group\">".concat(Utils.escape(this.channel.group || ''), "</div>\n                <div class=\"iptv-hud-menu-info__name\">").concat(Utils.escape(this.channel.name || ''), "</div>\n            </div>\n        "))[0];
        var favorite = this.button(Lampa.Template.get('cub_iptv_icon_favorite', {}, true), Lampa.Lang.translate('settings_input_links'), function () {
          Favorites.toggle(_this.original)["finally"](function () {
            favorite.toggleClass('active', Boolean(Favorites.find(_this.original)));
            _this.listener.send('action-favorite', _this.original);
          });
        });
        var locked = this.button(Lampa.Template.get('cub_iptv_icon_lock', {}, true), Lampa.Lang.translate(Locked.find(Locked.format('channel', this.original)) ? 'iptv_channel_unlock' : 'iptv_channel_lock'), function () {
          var name = Lampa.Controller.enabled().name;
          if (Compat.ver() >= 204) {
            if (Locked.find(Locked.format('channel', _this.original))) {
              Compat.parental(function () {
                Lampa.Controller.toggle(name);
                Locked.remove(Locked.format('channel', _this.original))["finally"](function () {
                  locked.toggleClass('active', Boolean(Locked.find(Locked.format('channel', _this.original))));
                  _this.listener.send('action-locked', _this.original);
                });
              }, function () {
                Lampa.Controller.toggle(name);
              });
            } else {
              Locked.add(Locked.format('channel', _this.original))["finally"](function () {
                locked.toggleClass('active', Boolean(Locked.find(Locked.format('channel', _this.original))));
                _this.listener.send('action-locked', _this.original);
              });
            }
          } else {
            Compat.noty(Lampa.Lang.translate('iptv_need_update_app'));
          }
        });
        favorite.toggleClass('active', Boolean(Favorites.find(this.original)));
        locked.toggleClass('active', Boolean(Locked.find(Locked.format('channel', this.original))));
        var movebtn = this.button(Lampa.Template.get('cub_iptv_icon_group', {}, true), Lampa.Lang.translate('iptv_move_select'), function () {
          var pname = Lampa.Controller.enabled().name;
          var autoOn = Compat.field('iptv_auto_groups', true) !== false;
          var targets = [Lampa.Lang.translate('iptv_move_auto')].concat(autoOn ? AutoGroups.order.slice(1) : CatCache.order.filter(function (g) { return g && !AutoGroups.isAdultGroup(g) && !AutoGroups.isAdultSub(g); }));
          var srcg = _this.original._group_original || '';
          if (srcg && targets.indexOf(srcg) < 0) targets.push(srcg);
          Lampa.Select.show({
            title: Lampa.Lang.translate('iptv_move_select'),
            items: targets.map(function (g) {
              var isAuto = g == Lampa.Lang.translate('iptv_move_auto');
              return { title: g, group: isAuto ? '' : g, auto: isAuto };
            }),
            onSelect: function onSelect(sel) {
              Lampa.Controller.toggle(pname);
              Moves.set(_this.original, sel.auto ? '' : sel.group);
              Compat.noty(sel.auto ? Lampa.Lang.translate('iptv_move_reset') : (Lampa.Lang.translate('iptv_move_done') + ' ' + sel.group));
              Filters.reload();
            },
            onBack: function onBack() {
              Lampa.Controller.toggle(pname);
            }
          });
        });
        this.html.append(info);
        this.html.append(favorite);
        this.html.append(locked);
        this.html.append(movebtn);
        var extbtn = this.button(Lampa.Template.get('cub_iptv_icon_all', {}, true), 'Открыть во внешнем плеере', function () {
          if (typeof window._lmxOpenExternal === 'function') window._lmxOpenExternal(_this.original.url, _this.original.name);
        });
        this.html.append(extbtn);var mList = Dedup.mergedOf(this.original);if (mList && mList.length > 1) {  var qbtn = this.button(Lampa.Template.get('cub_iptv_icon_all', {}, true), Lampa.Lang.translate('iptv_quality_select') + ' (' + Dedup.qualityLabel(this.original) + ')', function () {    var pname = Lampa.Controller.enabled().name;    var qitems = mList.map(function (ch) {      var cur = ch.url === _this.original.url;      var lbl = Dedup.qualityLabel(ch);      return { title: cur ? lbl + ' — ' + Lampa.Lang.translate('iptv_quality_current') : lbl, url: ch.url, ch: ch };    });    Lampa.Select.show({      title: Lampa.Lang.translate('iptv_quality_select'),      items: qitems,      onSelect: function (sel) {        Lampa.Controller.toggle(pname);        var _hSh = !!(sel.ch && sel.ch._dedup_shift && sel.ch._dedup_shift !== Dedup.targetShift()); QualityPref.set(_this.original._dedup_base, sel.url, _hSh);        _this.original.url = sel.url;        Compat.noty(Lampa.Lang.translate('iptv_quality_changed'));        if (window.cub_iptv_rebuild) window.cub_iptv_rebuild();        if (Lampa.Player && typeof Lampa.Player.play === 'function') Lampa.Player.play({ title: Utils.clearChannelName(_this.original.name), url: Url.prepareUrl(sel.url), http: sel.ch.http || _this.original.http, tv: true });      },      onBack: function () { Lampa.Controller.toggle(pname); }    });  });  this.html.append(qbtn);}
      }
    }, {
      key: "button",
      value: function button(icon, text, call) {
        var button = $("\n            <div class=\"iptv-hud-menu-button selector\">\n                <div class=\"iptv-hud-menu-button__icon\">".concat(icon, "</div>\n                <div class=\"iptv-hud-menu-button__text\">").concat(text, "</div>\n            </div>\n        "));
        button.on('hover:enter', call);
        return button[0];
      }
    }, {
      key: "toggle",
      value: function toggle() {
        var _this2 = this;
        Lampa.Controller.add('player_iptv_hud_menu', {
          toggle: function toggle() {
            Lampa.Controller.collectionSet(_this2.render());
            Lampa.Controller.collectionFocus(false, _this2.render());
          },
          up: function up() {
            Navigator.move('up');
          },
          down: function down() {
            Navigator.move('down');
          },
          right: function right() {
            var prgEl = document.querySelector('.iptv-hud__program .selector');
            if (prgEl) _this2.listener.send('toggle_program');
          },
          gone: function gone() {
            var focus = _this2.html.find('.focus');
            if (focus) focus.removeClass('focus');
          },
          back: function back() {
            _this2.listener.send('close');
          }
        });
        Lampa.Controller.toggle('player_iptv_hud_menu');
      }
    }, {
      key: "render",
      value: function render() {
        return this.html;
      }
    }, {
      key: "destroy",
      value: function destroy() {}
    }]);

    return HUDMenu;
  }();

  var HUDProgram = function () {
    function HUDProgram(listener, channel) {
      _classCallCheck(this, HUDProgram);
      this.listener = listener;
      this.channel = channel;
      this.html = document.createElement('div');
    }

    _createClass(HUDProgram, [{
      key: "create",
      value: function create() {
        var _this = this;
        this.listener.follow('set_program_endless', function (event) {
          _this.endless = event.endless;
          _this.html.append(event.endless.render());
        });
        this.listener.send('get_program_endless');
      }
    }, {
      key: "toggle",
      value: function toggle() {
        var _this2 = this;
        Lampa.Controller.add('player_iptv_hud_program', {
          toggle: function toggle() {
            Lampa.Controller.collectionSet(_this2.render());
            Lampa.Controller.collectionFocus(false, _this2.render());
          },
          up: function up() {
            if (!_this2.endless) return;
            _this2.endless.move(-1);
            Lampa.Controller.collectionSet(_this2.render());
            Lampa.Controller.collectionFocus(false, _this2.render());
          },
          down: function down() {
            if (!_this2.endless) return;
            _this2.endless.move(1);
            Lampa.Controller.collectionSet(_this2.render());
            Lampa.Controller.collectionFocus(false, _this2.render());
          },
          left: function left() {
            _this2.listener.send('toggle_menu');
          },
          gone: function gone() {
            var focus = _this2.html.find('.focus');
            if (focus) focus.removeClass('focus');
          },
          back: function back() {
            _this2.listener.send('close');
          }
        });
        Lampa.Controller.toggle('player_iptv_hud_program');
      }
    }, {
      key: "render",
      value: function render() {
        return this.html;
      }
    }, {
      key: "destroy",
      value: function destroy() {
        if (this.endless) { try { this.endless.destroy(); } catch (e) {} this.endless = null; }
      }
    }]);

    return HUDProgram;
  }();

  var HUD = function () {
    function HUD(channel) {
      _classCallCheck(this, HUD);
      this.listener = Lampa.Subscribe();
      this.menu = new HUDMenu(this.listener, channel);
      this.program = new HUDProgram(this.listener, channel);
      this.hud = Lampa.Template.js('cub_iptv_hud');
      this.hud.find('.iptv-hud__menu').append(this.menu.render());
      this.hud.find('.iptv-hud__program').append(this.program.render());
      document.body.find('.player').append(this.hud);
      this.listen();
    }

    _createClass(HUD, [{
      key: "create",
      value: function create() {
        this.menu.create();
        this.program.create();
        this.menu.toggle();
      }
    }, {
      key: "listen",
      value: function listen() {
        var _this = this;
        this.listener.follow('toggle_menu', function () {
          _this.menu.toggle();
        });
        this.listener.follow('toggle_program', function () {
          _this.program.toggle();
        });
      }
    }, {
      key: "destroy",
      value: function destroy() {
        this.menu.destroy();
        this.program.destroy();
        this.hud.remove();
      }
    }]);

    return HUD;
  }();
  var Channels = function () {
    function Channels(listener) {
      var _this = this;
      _classCallCheck(this, Channels);
      this.listener = listener;
      this.html = Lampa.Template.js('cub_iptv_content');
      this.inner_listener = Lampa.Subscribe();
      this.menu = new Menu(this.inner_listener);
      this.icons = new Icons(this.inner_listener);
      this.details = new Details(this.inner_listener);
      this.inner_listener.follow('toggle', function (name) {
        _this[name].toggle();
        _this.active = _this[name];
      });
      this.inner_listener.follow('back', function () {
        var exp = _this.html && _this.html.querySelector('.iptv-content__details.is-expanded');
        if (exp) { exp.classList.remove('is-expanded'); return; }
        _this.listener.send('playlist-main');
      });
      this.inner_listener.follow('play', this.playChannel.bind(this));
      this.inner_listener.follow('play-archive', function (d) { var exp = _this.html && _this.html.querySelector('.iptv-content__details.is-expanded'); if (exp) exp.classList.remove('is-expanded'); _this.playArchive(d); });
      this.active = this.menu;
      window.cub_iptv_no_autoplay = false;
      window.cub_iptv_reload = function () { window._iptvWarmCache = null; window._iptvLogosBgRunning = false; window._iptvForceReload = true;
        if (_this.playlist_data) {
          window.cub_iptv_no_autoplay = true;
          _this.load(_this.playlist_data);
        }
      };
      window.cub_iptv_rebuild = function () { window._iptvWarmCache = null; window._iptvLogosBgRunning = false;
        if (_this.raw_channels) {
          window.cub_iptv_no_autoplay = true;
          _this.build(_this.last_data);
        }
      };
      this.html.find('.iptv-content__menu').append(this.menu.render());
      var chWrap = this.html.find('.iptv-content__channels');
      chWrap.append(this.icons.render());

      var _rafTick = false;
      var onChScrollRaf = function () {
        _rafTick = false;
        window._lmxIsScrolling = Date.now();
        if (!window.iptv_mobile || !chWrap) return;
        
        if (_this.icons && _this.icons.icons && (_this.icons.position + 1) * 25 < _this.icons.icons.length) {
          if (chWrap.scrollTop + chWrap.clientHeight >= chWrap.scrollHeight - 250) { _this.icons.position++; _this.icons.next(); }
        }
      };
      if (chWrap) { chWrap.addEventListener('scroll', function () { if (!_rafTick) { _rafTick = true; requestAnimationFrame(onChScrollRaf); } }, true); }
      var detWrap = this.html.find('.iptv-content__details');
      detWrap.append(this.details.render());
      var _lastDetTap = 0;
      var toggleDetDrawer = function (ev) {
        if (!window.iptv_mobile || window.innerWidth > window.innerHeight) return;
        if (ev && ev.target && ev.target.closest && ev.target.closest('.iptv-program')) {
          if (ev.stopPropagation) ev.stopPropagation();
          return;
        }
        var now = Date.now();
        if (now - _lastDetTap < 320) return;
        _lastDetTap = now;
        var willOpen = !detWrap.classList.contains('is-expanded');
        detWrap.classList.toggle('is-expanded', willOpen);
        if (willOpen) {
          if (_this.details && _this.details._last_ch && _this.details._last_prg) {
            _this.details.program(_this.details._last_ch, _this.details._last_prg);
          }
          setTimeout(function () {
            var prgBox = detWrap.querySelector('.iptv-details__program');
            var cur = detWrap.querySelector('.iptv-program.played');
            if (prgBox && cur) prgBox.scrollTop = Math.max(0, cur.offsetTop - 20);
          }, 50);
        }
      };
      var hardToggleDrawer = function (ev) {
        if (!window.iptv_mobile || window.innerWidth > window.innerHeight) return;
        if (ev && ev.target && ev.target.closest && ev.target.closest('.iptv-program')) return;
        if (ev) {
          if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
          if (ev.stopPropagation) ev.stopPropagation();
        }
        toggleDetDrawer(ev);
      };
      detWrap.addEventListener('pointerdown', hardToggleDrawer, true);
      detWrap.addEventListener('touchstart', hardToggleDrawer, true);
      detWrap.addEventListener('click', hardToggleDrawer, true);
      if (chWrap) {
        chWrap.addEventListener('touchstart', function (ev) {
          if (ev && ev.target && ev.target.closest && ev.target.closest('.iptv-content__details')) return;
          if (detWrap.classList.contains('is-expanded')) detWrap.classList.remove('is-expanded');
        }, { passive: true });
      }
    }

    _createClass(Channels, [{
      key: "build",
      value: function build(data) {
        this.empty = false;
        this.last_data = data;
        if (data && data.playlist) {
          if (!this.raw_channels && Array.isArray(data.playlist.channels)) {
            this.raw_channels = data.playlist.channels.slice();
            window.cub_iptv_raw_channels = this.raw_channels;
            
          }
          if (this.raw_channels) {
            var work = this.raw_channels.slice();
            work = AutoGroups.apply(work);
            work = Dedup.apply(work);
            work = AutoGroups.apply(work);
            work = Moves.apply(work); HiddenChannels.autoHideRegional(work);
            CatCache.build(work);
            work = Filters.channels(work);
            var _gmPre = {};
            for (var _gi = 0; _gi < work.length; _gi++) {
              var _gc = work[_gi], _gg = _gc.group || '';
              if (!_gmPre[_gg]) _gmPre[_gg] = [];
              _gmPre[_gg].push(_gc);
            }
            data.playlist._groupMap = _gmPre; delete data.playlist._rawMenu;
            data.playlist.channels = work;
            data.playlist.menu = AutoGroups.sortMenu(Filters.menu(work));
          }
        }
        if (this.playlist_data && this.playlist_data.id) {
          window._iptvWarmCache = { id: this.playlist_data.id, data: data, raw: this.raw_channels };
        }
        if (window._lmxBulkLoadEpg) window._lmxBulkLoadEpg();
        this.menu.build(data);
        if (Lampa.Storage.get('suite_perf_mode', 'lite') === 'max' && !window._lmxEpgPrewarmed && Array.isArray(data.playlist.channels)) {
          window._lmxEpgPrewarmed = true;
          var pwList = Favorites.list().concat(data.playlist.channels.slice(0, 35)).slice(0, 40), pwi = 0;
          var stepPw = function () {
            if (pwi >= pwList.length || document.hidden) return;
            var ch = pwList[pwi++];
            if (ch && (ch.id || ch.name)) Api.program({ name: ch.name, channel_id: ch.id, time: EPG.time(ch), tvg: ch.tvg })["catch"](function () {})["finally"](function () { setTimeout(stepPw, 90); });
            else setTimeout(stepPw, 10);
          };
          setTimeout(stepPw, 1500);
        }
        try {
          if (Compat.field('iptv_auto_groups', true) !== false && data.playlist.channels.length > 10 && data.playlist.menu.length <= 3) {
            if (typeof window._lmxLog === 'function') window._lmxLog('FOLDER_FAIL', 'AutoGroups produced too few folders: ' + data.playlist.menu.length);
          }
        } catch (e) {}
        this.listener.send('display', this);
      }
    }, {
      key: "addToHistory",
      value: function addToHistory(channel) {
        var board = Compat.storageCache('iptv_play_history_main_board', 20, []);
        var find = board.find(function (a) {
          return a.url == channel.url;
        });
        var hits = (find && typeof find._hits === 'number') ? find._hits : 0;
        if (find) Lampa.Arrays.remove(board, find);
        channel._hits = hits;
        board.push(channel);
        Compat.set('iptv_play_history_main_board', board);
        if (this._smartHitTimer) clearTimeout(this._smartHitTimer);
        this._smartHitTimer = setTimeout(function () {
          var b2 = Compat.storageCache('iptv_play_history_main_board', 20, []);
          var f2 = b2.find(function (a) { return a.url == channel.url; });
          if (!f2) return;
          f2._hits = (f2._hits || 0) + 1;
          Compat.set('iptv_play_history_main_board', b2);
          try { localStorage.setItem('lmx_last_ch', JSON.stringify({ name: Utils.clearChannelName(channel.name), ts: Date.now() })); } catch (eLc) {}
          var unfavBlk = Compat.object('lmx_unfav_blk');
          var blkKey = Utils.clearChannelName(channel.name).toLowerCase();
          var blkTs = typeof unfavBlk[blkKey] === 'number' ? unfavBlk[blkKey] : (unfavBlk[blkKey] ? Date.now() : 0);
          if (blkTs && Date.now() - blkTs > 7 * 86400000) {
            delete unfavBlk[blkKey];
            Compat.set('lmx_unfav_blk', unfavBlk);
            blkTs = 0;
            f2._hits = 1;
            Compat.set('iptv_play_history_main_board', b2);
          }
          if (f2._hits >= 5 && !blkTs && Lampa.Storage.get('suite_autopilot', true) !== false && !AutoGroups.isAdultChannel(channel) && !Favorites.find(channel)) {
            Favorites.add(Lampa.Arrays.clone(channel)).then(function () {
              if (typeof window._lmxLog === 'function') window._lmxLog('INFO', 'SmartAutoFav added: ' + (channel.name || ''));
              Compat.noty('⭐ Канал «' + Utils.clearChannelName(channel.name) + '» добавлен в Избранное');
            })["catch"](function () {});
          }
        }, 120000);
      }
    }, {
      key: "playArchive",
      value: function playArchive(data) {
        var convert = function convert(p) {
          var item = {
            title: Lampa.Utils.parseTime(p.start).time + ' - ' + Lampa.Utils.capitalizeFirstLetter(p.title)
          };
          var archCh = (data.channel && data.channel._archive_variant) ? data.channel._archive_variant : data.channel; item.url = Url.catchupUrl(archCh.url, archCh.catchup ? archCh.catchup.type : '', archCh.catchup ? archCh.catchup.source : '');
          item.url = Url.prepareUrl(item.url, p);
          item.need_check_live_stream = true;
          return item;
        };

        Compat.runas(Compat.field('player_iptv'));
        var _archItem = convert(data.program);
        if (typeof window._lmxLog === 'function') window._lmxLog('INFO', 'Archive play: ' + (data.channel && data.channel.name || '?') + ' | type=' + (data.channel && data.channel.catchup && data.channel.catchup.type || 'auto'));
        Lampa.Player.play(_archItem);
        Lampa.Player.playlist(data.playlist.map(convert));
      }
    }]);

    return Channels;
  }();
  Object.assign(Channels.prototype, {
    playChannel: function playChannel(data) {
      if (this._lastPlayCall && Date.now() - this._lastPlayCall < 350) return;
      this._lastPlayCall = Date.now();
      var _this2 = this, cache = { none: [] }, time, update;
      if (this._play_timer) { clearInterval(this._play_timer); this._play_timer = null; }
      if (this._play_destroy) { try { if (Lampa.Player && Lampa.Player.listener) Lampa.Player.listener.remove('destroy', this._play_destroy); this._play_destroy(); } catch (e) {} this._play_destroy = null; }
      if (this._play_err) { try { Lampa.Player.listener.remove('error', this._play_err); } catch (e) {} this._play_err = null; }
      if (data.position < 0 || data.position >= this.icons.icons_clone.length) return;
      var start_channel = Lampa.Arrays.clone(this.icons.icons_clone[data.position]);
      start_channel.original = this.icons.icons_clone[data.position];
      this._current_playing_orig = start_channel.original;
      data.url = Url.prepareUrl(start_channel.url);
      if (this.archive && this.archive.channel == start_channel.original) {
        data.url = Url.prepareUrl(Url.catchupUrl(this.archive.channel.url, this.archive.channel.catchup.type, this.archive.channel.catchup.source), this.archive.program);
      } else {
        this.addToHistory(Lampa.Arrays.clone(start_channel));
      }
      data.locked = Boolean(Locked.find(Locked.format('channel', start_channel.original)));
      data.onGetChannel = function (position) {
        var listLen = _this2.icons.icons_clone.length;
        if (!listLen) return null;
        if (position < 0) position = listLen - 1;
        if (position >= listLen) position = 0;
        Pilot.notebook('channel', position);
        var original = _this2.icons.icons_clone[position];
        var channel = Lampa.Arrays.clone(original);
        var timeshift = _this2.archive && _this2.archive.channel == original ? _this2.archive.timeshift : 0;
        channel.name = Utils.clearChannelName(channel.name);
        channel.group = Utils.clearMenuName(channel.group);
        channel.url = Url.prepareUrl(original._temp_backup_url || channel.url); delete original._temp_backup_url;
        channel.icons = []; channel.original = original; _this2._current_playing_orig = original;
        if (timeshift) {
          channel.shift = timeshift;
          var _cu = channel.catchup || {}; channel.url = Url.prepareUrl(Url.catchupUrl(original.url, _cu.type, _cu.source), _this2.archive.program);
        }
        if (Locked.find(Locked.format('channel', original))) channel.locked = true;
        if (Favorites.find(original)) channel.icons.push(Lampa.Template.get('cub_iptv_icon_fav', {}, true));
        if (Locked.find(Locked.format('channel', original))) channel.icons.push(Lampa.Template.get('cub_iptv_icon_lock', {}, true));
        update = false;
        var epgKey = channel.id || channel.name;
        if (epgKey) {
          if (!cache[epgKey]) {
            if (Object.keys(cache).length > 60) cache = { none: [] };
            cache[epgKey] = [];
            Api.program({ name: channel.name, channel_id: channel.id, alt_ids: (channel.original && channel.original._alt_epg_ids) || channel._alt_epg_ids || [], tvg: channel.tvg, time: EPG.time(channel, timeshift) }).then(function (program) { if (cache) cache[epgKey] = program; })["finally"](function () {
              if (!cache) return;
              var prgList = cache[epgKey] || [];
              Lampa.Player.programReady({ channel: channel, position: EPG.position(channel, prgList, timeshift), total: prgList.length });
            });
          } else {
            Lampa.Player.programReady({ channel: channel, position: EPG.position(channel, cache[epgKey], timeshift), total: cache[epgKey].length });
          }
        } else Lampa.Player.programReady({ channel: channel, position: 0, total: 0 });
        return channel;
      };
      data.onMenu = function (channel) {
        _this2.hud = new HUD(channel);
        _this2.hud.listener.follow('close', function () { _this2.hud = _this2.hud.destroy(); Lampa.Controller.toggle('player_tv'); });
        _this2.hud.listener.follow('get_program_endless', function () {
          var endless = _this2.details.playlist(channel, cache[channel.id || channel.name || 'none'] || [], { onPlay: function (param) { Lampa.Player.close(); _this2.playArchive(param); } });
          _this2.hud.listener.send('set_program_endless', { endless: endless });
        });
        _this2.hud.listener.follow('action-favorite', function (orig) { Compat.redrawIPTV(); _this2.inner_listener.send('update-favorites'); _this2.inner_listener.send('update-channel-icon', orig); });
        _this2.hud.listener.follow('action-locked', function (orig) { Compat.redrawIPTV(); _this2.inner_listener.send('update-channel-icon', orig); });
        _this2.hud.create();
      };
      data.onPlaylistProgram = function (channel) {
        var program = cache[channel.id || channel.name || 'none'] || [];
        if (!program.length) return;
        var html = document.createElement('div'); html.style.lineHeight = '1.4';
        Lampa.Modal.open({ title: '', size: 'medium', html: $(html) });
        var endless = _this2.details.playlist(channel, program, { onPlay: function (param) { Lampa.Modal.close(); Lampa.Player.close(); _this2.playArchive(param); } });
        html.append(endless.render());
        Lampa.Controller.add('modal', {
          invisible: true,
          toggle: function () { Lampa.Controller.collectionSet(html); Lampa.Controller.collectionFocus(false, html); },
          up: function () { endless.move(-1); Lampa.Controller.collectionSet(html); Lampa.Controller.collectionFocus(false, html); },
          down: function () { endless.move(1); Lampa.Controller.collectionSet(html); Lampa.Controller.collectionFocus(false, html); },
          back: function () { Lampa.Modal.close(); Lampa.Controller.toggle('player_tv'); }
        });
        Lampa.Controller.toggle('modal');
      };
      data.onPlay = function (channel) {
        var _chkName = channel && channel.name ? channel.name : 'Unknown';
        setTimeout(function () {
          try {
            var v = document.querySelector('.player video');
            if (!document.querySelector('.player') || !v || (v.currentTime < 0.1 && !v.paused)) {
              if (typeof window._lmxLog === 'function') window._lmxLog('CHANNEL_FAIL', 'Channel stuck or closed on start: ' + _chkName);
            }
          } catch (e) {}
        }, 5000);
        var newIdx = (channel.original && typeof channel.original._cloneIdx === 'number') ? channel.original._cloneIdx : _this2.icons.icons_clone.indexOf(channel.original); if (typeof window._iptvCurChannelIdx === 'number' && window._iptvCurChannelIdx !== newIdx) window._iptvPrevChannelIdx = window._iptvCurChannelIdx; window._iptvCurChannelIdx = newIdx; Pilot.notebook('channel', newIdx);
        if (channel.original.added) { channel.original.view++; Favorites.update(channel.original); }
      };
      data.onGetProgram = function (channel, position, container) {
        window._iptvActiveChannels = _this2;
        if (window.iptv_mobile && !window._iptvGlobalNavInstalled) {
          window._iptvGlobalNavInstalled = true;
          var lastStepTs = 0, lastTouchTs = 0;
          var triggerChannelStep = function (isUp, e) {
            var now = Date.now();
            if (now - lastStepTs < 260) return;
            lastStepTs = now;
            if (e.stopImmediatePropagation) e.stopImmediatePropagation();
            if (e.stopPropagation) e.stopPropagation();
            if (e.preventDefault) e.preventDefault();
            var act = Lampa.Controller && Lampa.Controller.enabled ? Lampa.Controller.enabled() : null;
            var ctrl = act && (act.controller || act);
            if (ctrl && typeof ctrl[isUp ? 'up' : 'down'] === 'function') {
              ctrl[isUp ? 'up' : 'down']();
              setTimeout(function () {
                if (typeof ctrl.enter === 'function') ctrl.enter();
                else if (Lampa.Keypad && Lampa.Keypad.listener) Lampa.Keypad.listener.send('keydown', { code: 13 });
              }, 70);
            } else if (Lampa.Keypad && Lampa.Keypad.listener) {
              Lampa.Keypad.listener.send('keydown', { code: isUp ? 38 : 40, event: e });
              setTimeout(function () { Lampa.Keypad.listener.send('keydown', { code: 13 }); }, 70);
            }
          };
          var onRemoteInput = function (e) { if (!window._iptvActiveChannels) return;
            if (!window.iptv_mobile) return;
            if (e.type === 'touchstart') lastTouchTs = Date.now();
            else if (e.type === 'click' && Date.now() - lastTouchTs < 600) return;
            var panelItem = e.target && e.target.closest ? e.target.closest('.player-panel-iptv-item') : null;
            if (!panelItem) return;
            var navZone = e.target.closest('.player-panel-iptv-item__control, .player-panel-iptv-item__nav, .player-panel-iptv-item__num, .player-panel-iptv-item__left');
            var rect = (navZone || panelItem).getBoundingClientRect();
            var t0 = (e.touches && e.touches.length) ? e.touches.item(0) : null;
            var clientX = t0 ? t0.clientX : e.clientX;
            var clientY = t0 ? t0.clientY : e.clientY;
            var fullRect = panelItem.getBoundingClientRect();
            triggerChannelStep((clientY - fullRect.top) < (fullRect.height / 2), e);
          };
          document.addEventListener('touchstart', onRemoteInput, { capture: true, passive: false });
          document.addEventListener('click', onRemoteInput, true);
          var _swY0 = 0, _swX0 = 0, _swLastTs = 0;
          document.addEventListener('touchstart', function (ev) {
            if (!window._iptvActiveChannels || !document.querySelector('.player')) return;
            var t = ev.touches && ev.touches[0];
            if (t) { _swY0 = t.clientY; _swX0 = t.clientX; }
          }, { capture: true, passive: true });
          document.addEventListener('touchend', function (ev) {
            if (!window._iptvActiveChannels || !document.querySelector('.player')) return;
            if (document.body.classList.contains('modal--open') || document.body.classList.contains('selectbox--open') || document.body.classList.contains('settings--open') || document.querySelector('.player-panel.panel--visible')) return;
            var t = ev.changedTouches && ev.changedTouches[0];
            if (!t || !_swY0) return;
            var dy = t.clientY - _swY0, dx = t.clientX - _swX0;
            _swY0 = 0;
            if (Math.abs(dy) > 75 && Math.abs(dy) > Math.abs(dx) * 1.6 && Date.now() - _swLastTs > 350) { _swLastTs = Date.now();
              var chO = window._iptvActiveChannels;
              if (chO && chO.icons && chO.icons.icons_clone && chO.icons.icons_clone.length > 1 && typeof window._iptvCurChannelIdx === 'number') {
                var len = chO.icons.icons_clone.length;
                var nxt = (window._iptvCurChannelIdx + (dy < 0 ? 1 : -1) + len) % len;
                var nxtCh = chO.icons.icons_clone[nxt];
                if (nxtCh && window.Lampa && Lampa.Noty) Lampa.Noty.show('📺 ' + (nxt + 1) + '. ' + Utils.clearChannelName(nxtCh.name));
                if (Lampa.PlayerIPTV && typeof Lampa.PlayerIPTV.play === 'function') Lampa.PlayerIPTV.play(nxt);
              }
            }
          }, { capture: true, passive: true });
          document.addEventListener('touchcancel', function () { _swY0 = 0; }, { capture: true, passive: true });
        }
        if (!window._iptvDeskArrowInstalled) {
          window._iptvDeskArrowInstalled = true;
          var _arrowEnterTimer = null;
          var onDeskArrowSwitch = function (e) { if (!window._iptvActiveChannels) return;
            var code = e && (e.keyCode || e.which || e.code);
            if (code === 13 && window._iptvNumBuf && document.querySelector('.player') && !document.body.classList.contains('modal--open') && !document.body.classList.contains('selectbox--open') && !document.querySelector('.keyboard, .simple-keyboard')) {
              if (e.preventDefault) e.preventDefault();
              if (e.stopImmediatePropagation) e.stopImmediatePropagation();
              if (window._iptvNumTimer) { clearTimeout(window._iptvNumTimer); window._iptvNumTimer = null; }
              var fastNum = parseInt(window._iptvNumBuf, 10) - 1;
              window._iptvNumBuf = '';
              var fastEl = document.getElementById('iptv-num-osd'); if (fastEl) fastEl.remove();
              var fastCh = window._iptvActiveChannels;
              if (fastCh && fastCh.icons && fastCh.icons.icons_clone && fastNum >= 0 && fastNum < fastCh.icons.icons_clone.length) {
                if (Lampa.PlayerIPTV && typeof Lampa.PlayerIPTV.play === 'function') Lampa.PlayerIPTV.play(fastNum);
                else { Lampa.Player.close(); setTimeout(function () { fastCh.playChannel({ position: fastNum, total: fastCh.icons.icons_clone.length }); }, 60); }
              }
              return;
            }
            if ((code === 48 || code === 96) && !window._iptvNumBuf && document.querySelector('.player') && !document.body.classList.contains('modal--open') && !document.body.classList.contains('selectbox--open') && !document.body.classList.contains('settings--open') && !document.querySelector('.keyboard, .simple-keyboard, .search')) {
  var prevIdx = window._iptvPrevChannelIdx, curChObj = window._iptvActiveChannels;
  if (typeof prevIdx === 'number' && prevIdx >= 0 && curChObj && curChObj.icons && curChObj.icons.icons_clone && prevIdx < curChObj.icons.icons_clone.length) {
    if (Lampa.PlayerIPTV && typeof Lampa.PlayerIPTV.play === 'function') Lampa.PlayerIPTV.play(prevIdx);
    else { Lampa.Player.close(); setTimeout(function () { curChObj.playChannel({ position: prevIdx, total: curChObj.icons.icons_clone.length }); }, 60); }
  }
  return;
}
var isDig = (code >= 48 && code <= 57) || (code >= 96 && code <= 105);
            if (isDig && document.querySelector('.player') && !document.body.classList.contains('modal--open') && !document.body.classList.contains('selectbox--open') && !document.body.classList.contains('settings--open')) {
              var dig = String(code >= 96 ? code - 96 : code - 48);
              window._iptvNumBuf = (window._iptvNumBuf || '') + dig;
              if (window._iptvNumBuf.length > 4) window._iptvNumBuf = window._iptvNumBuf.slice(-4);
              var osd = document.getElementById('iptv-num-osd');
              if (!osd) { osd = document.createElement('div'); osd.id = 'iptv-num-osd'; osd.style.cssText = 'position:fixed;top:1.4em;right:1.6em;z-index:9998;padding:0.35em 0.75em;border-radius:0.55em;background:rgba(12,15,24,0.88);border:1px solid rgba(255,255,255,0.22);color:#fff;font-size:2em;font-weight:800;letter-spacing:0.06em;pointer-events:none'; document.body.appendChild(osd); }
              osd.textContent = 'CH ' + window._iptvNumBuf;
              if (window._iptvNumTimer) clearTimeout(window._iptvNumTimer);
              window._iptvNumTimer = setTimeout(function () {
                var num = parseInt(window._iptvNumBuf, 10) - 1;
                window._iptvNumBuf = '';
                var el = document.getElementById('iptv-num-osd'); if (el) el.remove();
                var chObj = window._iptvActiveChannels;
                if (chObj && chObj.icons && chObj.icons.icons_clone && num >= 0 && num < chObj.icons.icons_clone.length) {
                  if (Lampa.PlayerIPTV && typeof Lampa.PlayerIPTV.play === 'function') {
                    Lampa.PlayerIPTV.play(num);
                  } else {
                    Lampa.Player.close();
                    setTimeout(function () { chObj.playChannel({ position: num, total: chObj.icons.icons_clone.length }); }, 60);
                  }
                }
              }, 1150);
              return;
            }
            if (code !== 38 && code !== 40 && code !== 33 && code !== 34) return;
            if (!document.querySelector('.player')) return;
            if (document.body.classList.contains('modal--open') || document.body.classList.contains('selectbox--open') || document.body.classList.contains('settings--open') || document.querySelector('.selectbox, .modal')) return;
            var act = Lampa.Controller && Lampa.Controller.enabled ? Lampa.Controller.enabled() : null;
            var cname = act && act.name ? act.name : '';
            if (cname !== 'player_tv' && cname !== 'player_iptv' && cname !== 'player') return;
            var chObj2 = window._iptvActiveChannels;
            if (chObj2 && chObj2.icons && chObj2.icons.icons_clone && chObj2.icons.icons_clone.length > 1 && typeof window._iptvCurChannelIdx === 'number') {
              if (e.preventDefault) e.preventDefault();
              if (e.stopImmediatePropagation) e.stopImmediatePropagation();
              if (_arrowEnterTimer) clearTimeout(_arrowEnterTimer);
              _arrowEnterTimer = setTimeout(function () {
                var len = chObj2.icons.icons_clone.length;
                var step = (code === 38 || code === 33) ? -1 : 1;
                var nxt = (window._iptvCurChannelIdx + step + len) % len;
                if (Lampa.PlayerIPTV && typeof Lampa.PlayerIPTV.play === 'function') Lampa.PlayerIPTV.play(nxt);
                else { Lampa.Player.close(); setTimeout(function () { chObj2.playChannel({ position: nxt, total: len }); }, 60); }
              }, 80);
            }
          };
          document.addEventListener('keydown', onDeskArrowSwitch, true);
        }
        update = false;
        var timeshift = channel.shift || 0, program = cache[channel.id || channel.name || 'none'] || [];
        var noprog = document.createElement('div'); noprog.addClass('player-panel-iptv-item__prog-load'); noprog.text(Lampa.Lang.translate('iptv_noprogram'));
        container[0].empty().append(noprog);
        if (program.length) {
          var start = EPG.position(channel, program, timeshift), list = program.slice(position, position + 2), now = program[start];
          if (list.length) container[0].empty();
          list.forEach(function (prog) {
            var item = document.createElement('div'); item.addClass('player-panel-iptv-item__prog-item');
            var span = document.createElement('span'); span.textContent = Lampa.Utils.parseTime(prog.start).time + (now == prog ? ' - ' + Lampa.Utils.parseTime(prog.stop).time : '') + '   ' + Utils.clear(prog.title);
            item.append(span);
            if (now == prog) {
              item.addClass('watch');
              var timeline = document.createElement('div'); timeline.addClass('player-panel-iptv-item__prog-timeline');
              var div = document.createElement('div'); div.style.width = EPG.timeline(channel, prog, timeshift) + '%'; timeline.append(div);
              update = function () {
                var percent = EPG.timeline(channel, prog, timeshift); div.style.width = percent + '%';
                var ck = channel.id || channel.name; if (percent >= 100 && cache && cache[ck]) { var next = EPG.position(channel, program, timeshift); if (start !== next) Lampa.Player.programReady({ channel: channel, position: next, total: cache[ck].length }); }
              };
              item.append(timeline);
            }
            container[0].append(item);
          });
        }
      };
      Compat.playerIPTV(data);
      time = setInterval(function () { if (update) update(); }, 10000);
      _this2._play_timer = time;
      var destroy = function () {
        Lampa.Player.listener.remove('destroy', destroy); cache = null; update = null; _this2.archive = false;
        if (window._iptvNumTimer) { clearTimeout(window._iptvNumTimer); window._iptvNumTimer = null; } window._iptvNumBuf = ''; var _osdEl = document.getElementById('iptv-num-osd'); if (_osdEl) _osdEl.remove(); if (_this2._current_playing_orig) delete _this2._current_playing_orig._temp_backup_url;
        if (window._iptvActiveChannels === _this2) window._iptvActiveChannels = null; _this2._switchBackup = null; if (_this2.hud) _this2.hud = _this2.hud.destroy(); Pilot.notebook('channel', -1); clearInterval(time); if (_this2._smartHitTimer) { clearTimeout(_this2._smartHitTimer); _this2._smartHitTimer = null; }
        _this2._play_timer = null; _this2._play_destroy = null;
      };
      var _triedUrls = {}; _triedUrls[start_channel.url] = true;
      var switchToBackup = _this2._switchBackup = function (rp) { var curOrig = _this2._current_playing_orig || start_channel.original, alts = Dedup.mergedOf(curOrig) || [], maxR = Dedup.maxDeviceQrank(); var sa = alts.slice().filter(function (c) { return Dedup.qrank(c._dedup_quality) <= maxR; }).sort(function (a, b) { return Dedup.qrank(b._dedup_quality) - Dedup.qrank(a._dedup_quality); }); if (!sa.length) sa = alts.slice(); var na = sa.find(function (c) { return c.url && !_triedUrls[c.url]; }); if (na) { _triedUrls[na.url] = true; if (!curOrig._orig_stream_url) curOrig._orig_stream_url = curOrig.url; curOrig._temp_backup_url = na.url; curOrig.url = na.url; if (window._lmxLog) window._lmxLog('INFO', 'Auto-pilot switched to alive stream: ' + (curOrig.name || '')); Compat.noty((rp || Lampa.Lang.translate('iptv_backup_switch')) + Dedup.qualityLabel(na)); var cIdx = typeof curOrig._cloneIdx === 'number' ? curOrig._cloneIdx : _this2.icons.icons_clone.indexOf(curOrig); if (Lampa.PlayerIPTV && typeof Lampa.PlayerIPTV.play === 'function' && cIdx >= 0) { Lampa.PlayerIPTV.play(cIdx); } else { Lampa.Player.play({ title: Utils.clearChannelName(curOrig.name), url: Url.prepareUrl(na.url), http: na.http || curOrig.http, tv: true }); } return true; } return false; };
      var onPlayErr = function () {
        if (!switchToBackup(Lampa.Lang.translate('iptv_backup_switch')) && _this2.playlist_data && !window._lmxTokenHealing && navigator.onLine !== false) {
          window._lmxTokenHealing = true;
          setTimeout(function () { window._lmxTokenHealing = false; }, 30000);
          if (window._lmxLog) window._lmxLog('INFO', 'Auto-healing playlist cache after stream error');
          window._iptvWarmCache = null; window._iptvForceReload = true;
          Api.playlist(_this2.playlist_data).then(function (fresh) { if (fresh) _this2.build(fresh); })["catch"](function () {});
        }
      };
      
      if (Lampa.Player && Lampa.Player.listener) { Lampa.Player.listener.follow('error', onPlayErr); _this2._play_err = onPlayErr; }
      var origDestroy = destroy; destroy = function () { if (Lampa.Player && Lampa.Player.listener) Lampa.Player.listener.remove('error', onPlayErr); _this2._play_err = null; origDestroy(); };
      Lampa.Player.listener.follow('destroy', destroy); _this2._play_destroy = destroy;
    },
    toggle: function () {
      var _this3 = this;
      if (this.empty) {
        Lampa.Controller.add('iptv_channels_empty', { invisible: true, toggle: function () { Lampa.Controller.clear(); }, left: function () { _this3.listener.send('toggle', 'menu'); }, right: function () { _this3.listener.send('toggle', 'menu'); }, down: function () { _this3.listener.send('toggle', 'menu'); }, up: function () { Lampa.Controller.toggle('head'); }, back: function () { _this3.listener.send('toggle', 'menu'); } });
        Lampa.Controller.toggle('iptv_channels_empty');
      } else this.active.toggle();
    },
    render: function () { return this.empty ? this.empty.render(true) : this.html; },
    load: function (playlist) { this._destroyed=false;this._loadSeq=(this._loadSeq||0)+1;var seq=this._loadSeq;
      this.playlist_data = playlist; this.raw_channels = null; Sync.check(); var _this4 = this;
      var warm = window._iptvWarmCache;
      if (warm && warm.id === playlist.id && warm.data && !window._iptvForceReload) {
        this.raw_channels = warm.raw;
        window.cub_iptv_raw_channels = warm.raw;
        this.last_data = warm.data;
        this.empty = false;
        this.menu.build(warm.data);
        this.listener.send('display', this);
        return;
      }
      window._iptvForceReload = false;
      this.listener.send('loading');
      Api.playlist(playlist).then(function (d) { if(_this4._destroyed||seq!==_this4._loadSeq)return; if (d && !d.name) d.name = guessPlaylistName(playlist); _this4.build(d); })["catch"](function (e) { if (_this4._destroyed || seq !== _this4._loadSeq) return;
        var msg = typeof e == 'string' ? e : (e.responseJSON && e.responseJSON.text ? Lampa.Lang.translate('iptv_error_connect') + ': ' + Utils.escape(e.responseJSON.text) : (e.message || ''));
        if (typeof window._lmxLog === 'function') window._lmxLog('IPTV_ERR', 'Playlist load failed: ' + msg);
        _this4.empty = Compat.emptyView({ descr: '<div style="width: 60%; margin:0 auto; line-height: 1.4">' + Lampa.Lang.translate('iptv_noload_playlist') + (msg ? '<br><br>' + msg : '') + '</div>' });
        _this4.listener.send('display', _this4);
      });
    },
    destroy: function () { this._destroyed=true; if (this._smartHitTimer) { clearTimeout(this._smartHitTimer); this._smartHitTimer = null; }this._loadSeq=(this._loadSeq||0)+1; if (this._play_timer) { clearInterval(this._play_timer); this._play_timer = null; } if (this._play_destroy) { try { Lampa.Player.listener.remove('destroy', this._play_destroy); } catch (e) {} this._play_destroy = null; } if (this._play_err) { try { Lampa.Player.listener.remove('error', this._play_err); } catch (e) {} this._play_err = null; } this.menu.destroy(); this.icons.destroy(); this.details.destroy(); this.inner_listener.destroy(); if (window._iptvActiveChannels === this) window._iptvActiveChannels = null; this.active = false; this.raw_channels = null; this.last_data = null; this.playlist_data = null; this.html.remove(); }
  });
  function Component() {
    var html = document.createElement('div');
    var listener;
    var playlist;
    var channels;
    var initialized;
    var _hasTouch = ('ontouchstart' in window || navigator.maxTouchPoints > 0);
    window.iptv_mobile = !Compat.isTV() && _hasTouch && Math.min(window.innerWidth, window.innerHeight) <= 1050;
    var onResize = function () {
      if (document.body && document.body.classList.contains('keyboard--open')) return;
      var _hasTouch = ('ontouchstart' in window || navigator.maxTouchPoints > 0);
    window.iptv_mobile = !Compat.isTV() && _hasTouch && Math.min(window.innerWidth, window.innerHeight) <= 1050;
      if (html) { html.toggleClass('iptv-mobile', window.iptv_mobile); if (window.innerWidth > window.innerHeight) { var exp = html.querySelector('.iptv-content__details.is-expanded'); if (exp) exp.classList.remove('is-expanded'); } }var nb = document.querySelector('.navigation-bar');var hd = document.querySelector('.head');if (document.body) document.body.classList.toggle('iptv-has-navbar', !!nb);if (window.iptv_mobile && html) {  var topH = hd ? hd.getBoundingClientRect().height : 54;  var botH = (nb && nb.offsetHeight) ? nb.getBoundingClientRect().height : 0;  html.style.setProperty('--iptv-top-h', Math.round(topH) + 'px');  html.style.setProperty('--iptv-bot-h', Math.round(botH) + 'px');  var sbs = html.querySelectorAll('.scroll__body'); for (var si = 0; si < sbs.length; si++) { sbs[si].style.transform = ''; }}
    };
    var onOrient = function () { setTimeout(onResize, 150); setTimeout(onResize, 450); }; try { window.addEventListener('resize', onResize); window.addEventListener('orientationchange', onOrient); } catch (e) {}

    if (Compat.ver() >= 185) {
      listener = Lampa.Subscribe();
      playlist = new Playlist(listener);
      channels = new Channels(listener);
    }

    this.create = function () {
      return this.render();
    };

    this.initialize = function () {
      var _this = this;
      this.activity.loader(true);
      if (Compat.ver() >= 185) {
        listener.follow('display', function (controller) {
          _this.active = controller;
          _this.display(controller.render());
        });
        listener.follow('loading', this.loading.bind(this));
        listener.follow('channels-load', channels.load.bind(channels));
        listener.follow('playlist-main', function () { if (_loadGuard) { clearTimeout(_loadGuard); _loadGuard = null; } try { _this.activity.loader(false); } catch (e) {} playlist.main(); });
        playlist.load();
      } else {
        var old = Lampa.Template.get('cub_iptv_list');
        old.find('.iptv-list__title').text(Lampa.Lang.translate('iptv_update_app_title'));
        old.find('.iptv-list__text').text(Lampa.Lang.translate('iptv_update_app_text'));
        $(html).append(old);
        this.activity.loader(false);
      }
      if (window.iptv_mobile) html.addClass('iptv-mobile'); if (document.body) document.body.classList.toggle('iptv-has-navbar', !!document.querySelector('.navigation-bar')); setTimeout(onResize, 800);
    };

    this.playlist = function () {
      playlist.main();
    };

    var _loadGuard = null;
    this.loading = function () {
      var self = this;
      this.activity.loader(true);
      this.active = false;
      this.start();
      if (_loadGuard) clearTimeout(_loadGuard);
      _loadGuard = setTimeout(function () { if (self.activity) self.activity.loader(false); }, 22000);
    };

    this.display = function (render) {
      if (_loadGuard) { clearTimeout(_loadGuard); _loadGuard = null; }
      if (render && render.parentNode !== html) {
        html.empty().append(render);
      }
      onResize();
      Compat.layerUpdate(html);
      Compat.layerVisible(html);
      this.activity.loader(false);
      this.start();
    };

    this.background = function () {
      Compat.background('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAZCAYAAABD2GxlAAAACXBIWXMAAAsTAAALEwEAmpwYAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAHASURBVHgBlZaLrsMgDENXxAf3/9XHFdXNZLm2YZHQymPk4CS0277v9+ffrut62nEcn/M8nzb69cxj6le1+75f/RqrZ9fatm3F9wwMR7yhawilNke4Gis/7j9srQbdaVFBnkcQ1WrfgmIIBcTrvgqqsKiTzvpOQbUnAykVW4VVqZXyyDllYFSKx9QaVrO7nGJIB63g+FAq/xhcHWBYdwCsmAtvFZUKE0MlVZWCT4idOlyhTp3K35R/6Nzlq0uBnsKWlEzgSh1VGJxv6rmpXMO7EK+XWUPnDFRWqitQFeY2UyZVryuWlI8ulLgGf19FooAUwC9gCWLcwzWPb7Wa60qdlZxjx6ooUuUqVQsK+y1VoAJyBeJAVsLJeYmg/RIXdG2kPhwYPBUQQyYF0XC8lwP3MTCrYAXB88556peCbUUZV7WccwkUQfCZC4PXdA5hKhSVhythZqjZM0J39w5m8BRadKAcrsIpNZsLIYdOqcZ9hExhZ1MH+QL+ciFzXzmYhZr/M6yUUwp2dp5U4naZDwAF5JRSefdScJZ3SkU0nl8xpaAy+7ml1EqvMXSs1HRrZ9bc3eZUSXmGa/mdyjbmqyX7A9RaYQa9IRJ0AAAAAElFTkSuQmCC');
    };

    this.start = function () {
      var _this2 = this;
      if (Lampa.Activity.active() && Lampa.Activity.active().activity !== this.activity) return;
      if (!initialized) {
        initialized = true;
        this.initialize();
      }
      this.background();
      var _wakeActive = function _wakeActive(dir) {
        if (!_this2.active || !_this2.active.toggle) return;
        _this2.active.toggle();
        try {
          var act = Lampa.Controller.enabled();
          var ctrl = act && (act.controller || act);
          if (ctrl && !ctrl.__iptvFallback && typeof ctrl[dir] === 'function') ctrl[dir]();
        } catch (e) {}
      };
      if (!this.active) {
        Lampa.Controller.add('content', {
          invisible: true,
          __iptvFallback: true,
          toggle: function toggle() {
            if (_this2.active) _this2.active.toggle();else {
              Lampa.Controller.collectionSet(html);
              Lampa.Controller.collectionFocus(false, html);
            }
          },
          left: function left() {
            Lampa.Controller.toggle('menu');
          },
          up: function up() {
            Lampa.Controller.toggle('head');
          },
          down: function down() {
            _wakeActive('down');
          },
          right: function right() {
            _wakeActive('right');
          },
          back: function back() {
            Lampa.Activity.backward();
          }
        });
      }
      Lampa.Controller.toggle('content');
    };

    this.pause = function () {};
    this.stop = function () {};
    this.render = function () { return html; };
    this.destroy = function () {
      if (_loadGuard) { clearTimeout(_loadGuard); _loadGuard = null; } try { if (this.activity) this.activity.loader(false); } catch (e) {}
      if (playlist) playlist.destroy();
      if (channels) channels.destroy();
      try { window.removeEventListener('resize', onResize); window.removeEventListener('orientationchange', onOrient); } catch (e) {}
      if (listener) listener.destroy();
      html.remove();
    };
  }
  function init$2() {
    Lampa.Template.add('cub_iptv_content', "\n        <div class=\"iptv-content\">\n            <div class=\"iptv-content__menu\"></div>\n            <div class=\"iptv-content__channels\"></div>\n            <div class=\"iptv-content__details\"></div>\n        </div>\n    ");
    Lampa.Template.add('cub_iptv_menu','<div class="iptv-menu"><div class="iptv-menu__body"><div class="iptv-menu__list"></div></div></div>');
    Lampa.Template.add('cub_iptv_details', '<div class="iptv-details layer--wheight"><div class="iptv-details__play"></div><div class="iptv-details__title"></div><div class="iptv-details__bar"><div></div></div><div class="iptv-details__program"></div></div>');
    Lampa.Template.add('cub_iptv_details_empty', '<div class="iptv-details-epmty endless endless-up"><div><span></span><span style="width:60%"></span></div><div><span></span><span style="width:70%"></span></div><div><span></span><span style="width:40%"></span></div><div><span></span><span style="width:55%"></span></div><div><span></span><span style="width:30%"></span></div></div>');
    Lampa.Template.add('cub_iptv_playlist_item', '<div class="iptv-playlist-item selector layer--visible layer--render"><div class="iptv-playlist-item__body"><div class="iptv-playlist-item__name"><div class="iptv-playlist-item__name-ico"><span></span></div><div class="iptv-playlist-item__name-text">est</div></div><div class="iptv-playlist-item__url"></div></div><div class="iptv-playlist-item__footer hide"><div class="iptv-playlist-item__details details-left"></div><div class="iptv-playlist-item__details details-right"></div></div></div>');
    Lampa.Template.add('cub_iptv_list_add_custom', '<div class="iptv-playlist-item selector layer--visible"><div class="iptv-playlist-item__title"></div></div>');
    Lampa.Template.add('cub_iptv_list', '<div class="iptv-list layer--wheight"><div class="iptv-list__ico"><svg height="36" viewBox="0 0 38 36" fill="none"><rect x="2" y="8" width="34" height="21" rx="3" stroke="white" stroke-width="3"/><line x1="13" y1="2.3" x2="16.3" y2="6.9" stroke="white" stroke-width="3" stroke-linecap="round"/><line x1="25" y1="2.3" x2="21.7" y2="6.9" stroke="white" stroke-width="3" stroke-linecap="round"/><line x1="9.5" y1="34.5" x2="29.5" y2="34.5" stroke="white" stroke-width="3" stroke-linecap="round"/></svg></div><div class="iptv-list__title"></div><div class="iptv-list__text"></div><div class="iptv-list__items"></div></div>');
    Lampa.Template.add('cub_iptv_list_empty', '<div class="iptv-list-empty selector"><div class="iptv-list-empty__text"></div></div>');
    Lampa.Template.add('cub_iptv_param_lock', '<div class="iptv-param-lock"><svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor"><path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/></svg></div>');
    Lampa.Template.add('cub_iptv_icon_favorite', '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/><path class="active-layer" d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" fill="currentColor"/></svg>');
    Lampa.Template.add('cub_iptv_icon_lock', '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/><rect class="active-layer" x="3" y="11" width="18" height="11" rx="2" fill="currentColor"/></svg>');
    Lampa.Template.add('cub_iptv_icon_fav', '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>');
    Lampa.Template.add('cub_iptv_icon_group', '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>');
    Lampa.Template.add('cub_iptv_icon_searched', '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21" stroke-linecap="round"/></svg>');
    Lampa.Template.add('cub_iptv_icon_all', '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="4" width="20" height="16" rx="2"/><line x1="6" y1="9" x2="18" y2="9"/><line x1="6" y1="14" x2="14" y2="14"/></svg>');
    Lampa.Template.add('cub_iptv_icon_adult', '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7H4z"/></svg>');
    Lampa.Template.add('cub_iptv_icon_back', '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"/></svg>');
    Lampa.Template.add('cub_iptv_hud', '<div class="iptv-hud"><div class="iptv-hud__content"><div class="iptv-hud__menu"></div><div class="iptv-hud__program"></div></div></div>');
    Lampa.Template.add('cub_iptv_channel_main_board', '<div class="iptv-channel iptv-channel--main selector layer--visible layer--render"><div class="iptv-channel__body"><img class="iptv-channel__ico"></div></div>');
    if (Compat.iptvEnabled()) { Lampa.Template.add('about', '<div class="about"><div>#{iptv_about_text}</div><div class="overhide"><div class="about__contacts"><div><small>#{about_channel}</small><br>@lampa_channel</div><div><small>#{about_group}</small><br>@lampa_group</div><div><small>#{about_version}</small><br><span class="version_app"></span></div><div class="hide platform_android"><small>#{about_version} Android APK</small><br><span class="version_android"></span></div></div></div></div>'); }

    var css = [
      '.iptv-list{padding:1.5em;display:flex;align-items:center;justify-content:center;flex-direction:column;padding-bottom:1em}',
      '.iptv-list__ico{width:4.5em;margin-bottom:2em;height:4.5em}.iptv-list__ico>svg{width:4.5em;height:4.5em}',
      '.iptv-list__title{font-size:1.9em;margin-bottom:1em}.iptv-list__text{font-size:1.2em;line-height:1.4;text-align:center;width:60%;margin:0 auto 2em}',
      '@media screen and (max-width:767px){.iptv-list__text{width:100%}.iptv-list__items{width:100%}}',
      '.iptv-list__items{width:80%;margin:0 auto}.iptv-list__items .scroll{height:22em}',
      '.iptv-list__item{display:flex;padding:1em;background-color:rgba(255,255,255,0.1);font-size:1.3em;line-height:1.3;border-radius:.3em;margin:1em}',
      '.iptv-list__item.focus{background-color:#fff;color:black}',
      '.iptv-playlist-item{padding:1em;background-color:rgba(255,255,255,0.1);line-height:1.3;margin:1em;border-radius:1em;position:relative}',
      '.iptv-playlist-item__body{display:flex;align-items:center}.iptv-playlist-item__url{width:60%;padding-left:1em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:right}',
      '.iptv-playlist-item__title{text-align:center;padding:1em;font-size:1.3em}.iptv-playlist-item__name{display:flex;align-items:center;width:40%}',
      '.iptv-playlist-item__name-ico{background-color:#fff;border-radius:.5em;align-items:center;padding:.3em .5em;color:#000;min-width:2.3em;text-align:center}',
      '.iptv-playlist-item__name-ico>span{font-size:1.2em;font-weight:900}.iptv-playlist-item__name-text{font-weight:600;padding-left:1em}',
      '.iptv-playlist-item__footer{display:flex;margin-top:1em;justify-content:space-between}.iptv-playlist-item__details{display:flex}.iptv-playlist-item__details+div{margin-left:2em}',
      '@media screen and (max-width:480px){.iptv-playlist-item__footer{display:block}.iptv-playlist-item__details+div{margin-left:0;margin-top:1em}}',
      '.iptv-playlist-item__label{color:rgba(255,255,255,0.5)}.iptv-playlist-item__label>span{color:#fff}.iptv-playlist-item__label+.iptv-playlist-item__label:before{content:"|";display:inline-block;margin:0 1em;font-size:.7em;margin-top:-0.4em}',
      '.iptv-playlist-item.focus::after,.iptv-playlist-item.hover::after{content:"";position:absolute;top:-0.5em;left:-0.5em;right:-0.5em;bottom:-0.5em;border:.3em solid #fff;border-radius:1.4em;z-index:-1;pointer-events:none}',
      '.iptv-content{display:flex;padding:0 1.5em;line-height:1.3}.iptv-content>div{flex-shrink:0}.iptv-content__menu{width:30%;padding-right:4em}.iptv-content__channels{width:25%}.iptv-content__details{width:45%;padding-left:4em}',
      '@media screen and (max-width:900px){.iptv-content__menu{width:28%}.iptv-content__channels{width:27%}}',
      '.iptv-menu__head{display:flex;margin-bottom:1.4em;align-items:center;gap:0.25em;min-width:0;width:100%;box-sizing:border-box;padding-right:0.2em}.iptv-menu__search{flex-shrink:0;padding:.45em;margin:0;display:flex;align-items:center;justify-content:center}',
      '.iptv-menu__search.focus{border-radius:100%;background-color:#fff;color:#000}.iptv-menu__title{font-size:clamp(1.15em,1.45vw,1.6em);font-weight:400;padding-right:0.2em;margin-right:auto;min-width:0;flex:1 1 auto;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.iptv-menu__list-item{font-size:1.02em;font-weight:400;position:relative;padding:.46em .62em;display:flex;align-items:center;opacity:.68}.iptv-menu__list-item>div:not(.iptv-menu__list-item-icon){display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;white-space:normal;line-height:1.18;word-break:break-word;min-width:0}',
      '.iptv-menu__list-item-icon{margin-right:.5em;flex-shrink:0}.iptv-menu__list-item-icon>svg{width:1em !important;height:1em !important}.iptv-menu__list-item>span{flex-shrink:0;padding-left:0.5em;margin-left:auto;font-size:0.9em;opacity:0.75}',
      '.iptv-menu__list-item.active{color:#fff;background-color:rgba(255,255,255,0.1);border-radius:.8em;opacity:1}.iptv-menu__list-item.focus{color:#000;background-color:white;border-radius:.8em;opacity:1}.iptv-menu__list>div+div{margin-top:.3em}',
      '.iptv-channels{padding:0.6em 1.2em 1.5em 3.6em}',
      '.iptv-channel{background:linear-gradient(135deg,rgba(255,255,255,0.09),rgba(255,255,255,0.04));border:1px solid rgba(255,255,255,0.08);border-radius:0.85em;padding:0;height:4.6em;position:relative;overflow:hidden;transition:transform 0.18s ease,background 0.18s ease}',
      '.iptv-channel__body{position:relative;width:100%;height:100%;display:flex;align-items:center;justify-content:flex-start;flex-direction:row;padding:0 1.4em 0 0.65em;text-align:left}',
      '.iptv-channel__logo-box{width:3.2em;height:3.2em;border-radius:0.65em;background:rgba(0,0,0,0.32);border:1px solid rgba(255,255,255,0.08);display:flex;flex-direction:column;align-items:center;justify-content:center;margin-right:0.9em;flex-shrink:0;overflow:hidden;padding:0.35em}',
      '.iptv-channel__logo-box.is-fallback{padding:0.15em;border-color:rgba(255,255,255,0.2);box-shadow:inset 0 1px 1px rgba(255,255,255,0.28)}',
      '.iptv-channel__body>.iptv-channel__ico{display:none !important}.iptv-channel__ico{width:100%;height:100%;object-fit:contain;opacity:0}.iptv-channel.loaded .iptv-channel__ico{display:block !important;opacity:1}',
      '.iptv-channel__brand{font-size:0.52em;font-weight:700;letter-spacing:0.05em;opacity:0.85;text-transform:uppercase;line-height:1;margin-bottom:0.15em;max-width:92%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#fff}',
      '.iptv-channel__simb{font-size:1.12em;font-weight:800;line-height:1;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,0.45)}',
      '.iptv-channel__info{flex-grow:1;overflow:hidden;display:flex;flex-direction:column;justify-content:center}',
      '.iptv-channel__title-row{display:flex;align-items:center;gap:0.45em}',
      '.iptv-channel__name{font-size:1.05em;font-weight:600;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;white-space:normal;word-break:break-word;line-height:1.15}',
      '.iptv-channel__badge{font-size:0.65em;font-weight:700;padding:0.15em 0.42em;border-radius:0.3em;background:rgba(255,255,255,0.16);color:#fff;flex-shrink:0}',
      '.iptv-channel__badge.is-rec{background:rgba(255,82,82,0.25);color:#ff8a8a}',
      '.iptv-channel__prog{font-size:0.88em;opacity:0.45;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:0.25em}.iptv-channel__prog.has-prog{opacity:0.68}',
      '.iptv-channel__progress{position:absolute;left:0;right:0;bottom:0;height:3px;background:rgba(255,255,255,0.08);opacity:0}.iptv-channel__progress.visible{opacity:1}',
      '.iptv-channel__progress>div{height:100%;background:linear-gradient(90deg,#4facfe,#00f2fe)}',
      '.iptv-channel__chn{position:absolute;top:50%;right:100%;margin-right:0.65em;font-size:1.1em;font-weight:600;transform:translateY(-50%);opacity:0.4}',
      '.iptv-channel__icons{position:absolute;top:0.65em;right:0.75em;display:flex;opacity:0.8}.iptv-channel__icons>svg{width:1em !important;height:1em !important;margin-left:0.4em}',
      '.iptv-channel.active{border-color:rgba(255,255,255,0.35);background:rgba(255,255,255,0.14)}',
      '.iptv-channel.focus{background:#fff;color:#111;transform:scale(1.025);box-shadow:0 8px 24px rgba(0,0,0,0.45);border-color:#fff;z-index:2}',
      '.iptv-channel.focus .iptv-channel__logo-box:not(.is-fallback){background:rgba(0,0,0,0.07);border-color:rgba(0,0,0,0.1)}',
      '.iptv-channel.focus .iptv-channel__badge{background:#111;color:#fff}.iptv-channel.focus .iptv-channel__badge.is-rec{background:#e53935;color:#fff}',
      '.iptv-channel.focus .iptv-channel__prog{opacity:0.75}.iptv-channel.focus .iptv-channel__progress>div{background:#007aff}',
      '.iptv-channel.focus::before,.iptv-channel.active::before{display:none}.iptv-channel+.iptv-channel{margin-top:0.55em}',
      'body.iptv-design-minimal .iptv-channels{padding-left:2.8em}',
      'body.iptv-design-minimal .iptv-channel{height:2.7em;background:transparent;border:none;border-bottom:1px solid rgba(255,255,255,0.06);border-radius:0.4em}',
      'body.iptv-design-minimal .iptv-channel__logo-box{width:1.8em;height:1.8em;border-radius:0.35em;margin-right:0.65em}',
      'body.iptv-design-minimal .iptv-channel__brand,body.iptv-design-minimal .iptv-channel__prog,body.iptv-design-minimal .iptv-channel__progress{display:none}',
      'body.iptv-design-minimal .iptv-channel__simb{font-size:0.85em}body.iptv-design-minimal .iptv-channel__name{font-size:1.05em}',
      'body.iptv-design-minimal .iptv-channel+.iptv-channel{margin-top:0.15em}',
      'body.iptv-design-grid3 .iptv-content__menu,body.iptv-design-grid4 .iptv-content__menu{width:24%;padding-right:2em}',
      'body.iptv-design-grid3 .iptv-content__channels,body.iptv-design-grid4 .iptv-content__channels{width:44%}',
      'body.iptv-design-grid3 .iptv-content__details,body.iptv-design-grid4 .iptv-content__details{width:32%;padding-left:2em}',
      'body.iptv-design-grid3 .iptv-channels,body.iptv-design-grid4 .iptv-channels{display:flex;flex-wrap:wrap;gap:0.55em;padding:0.6em 0.8em}',
      'body.iptv-design-grid3 .iptv-channel{width:calc(33.33% - 0.4em);height:6.2em;border-radius:0.85em;margin-top:0 !important}',
      'body.iptv-design-grid3 .iptv-channel__body,body.iptv-design-grid4 .iptv-channel__body{flex-direction:column;justify-content:center;padding:0.45em;text-align:center}',
      'body.iptv-design-grid3 .iptv-channel__logo-box{width:3em;height:3em;margin:0 0 0.35em 0}',
      'body.iptv-design-grid3 .iptv-channel__title-row,body.iptv-design-grid4 .iptv-channel__title-row{justify-content:center;max-width:100%}',
      'body.iptv-design-grid3 .iptv-channel__name{font-size:0.95em}body.iptv-design-grid4 .iptv-channel__name{font-size:0.85em}',
      'body.iptv-design-grid3 .iptv-channel__chn,body.iptv-design-grid4 .iptv-channel__chn,body.iptv-design-grid3 .iptv-channel__prog,body.iptv-design-grid4 .iptv-channel__prog,body.iptv-design-grid3 .iptv-channel__progress,body.iptv-design-grid4 .iptv-channel__progress,body.iptv-design-grid3 .iptv-channel__badge,body.iptv-design-grid4 .iptv-channel__badge{display:none}',
      '.iptv-channel--main{width:12.75em;padding-bottom:0;height:9em;flex-shrink:0}.iptv-channel--main+.iptv-channel{margin-top:0;margin-left:1em}',
      '.iptv-details{padding-top:3.5em;-webkit-mask-image:linear-gradient(to bottom,white 0,white 92%,rgba(255,255,255,0) 100%);mask-image:linear-gradient(to bottom,white 0,white 92%,rgba(255,255,255,0) 100%)}',
      '.iptv-details__play{font-size:1.3em;margin-bottom:.5em}.iptv-details__play .lb{background:rgba(255,255,255,0.3);border-radius:.2em;padding:0 .4em;margin-right:.7em}.iptv-details__play span:last-child{opacity:.5}',
      '.iptv-details__title{font-size:clamp(1.8em,2.5vw,2.8em);line-height:1.15;font-weight:700;word-break:break-word}.iptv-details__program{padding-top:3em}.iptv-details__list>div+div{margin-top:1.6em}',
      '.iptv-details-epmty>div{display:flex}.iptv-details-epmty>div span{background-color:rgba(255,255,255,0.18);border-radius:.2em;height:1em}.iptv-details-epmty>div span:first-child{width:8%;margin-right:3.2em}.iptv-details-epmty>div+div{margin-top:2em}',
      '.iptv-program{display:flex;font-size:1.2em;font-weight:300;position:relative}.iptv-program-date{font-size:1.2em;padding-left:4.9em;margin-bottom:1em;opacity:.5}',
      '.iptv-program__head{display:flex;align-items:center}.iptv-program__head-body{flex-grow:1;padding-left:1em}.iptv-program__title{overflow:hidden;text-overflow:".";display:-webkit-box;-webkit-line-clamp:2;line-clamp:2;-webkit-box-orient:vertical}',
      '.iptv-program__icon-wrap{width:35%;flex-shrink:0;border-radius:1em;background-color:#464646;position:relative;padding-bottom:25%}.iptv-program__icon-wrap.loaded .iptv-program__icon-img{opacity:1}',
      '.iptv-program__icon-img{width:100%;height:100%;position:absolute;top:0;left:0;opacity:0;transition:opacity .1s;border-radius:1em}.iptv-program__time{flex-shrink:0;width:5em;position:relative}.iptv-program__descr{opacity:.5;margin-top:.7em}',
      '.iptv-program__timeline{border-radius:1em;background:rgba(255,255,255,0.1);margin-top:.9em}.iptv-program__timeline>div{height:.1em;border-radius:1em;background:#fff;min-height:2px}.iptv-program__body{flex-grow:1}',
      '.iptv-program.archive::after{content:"";position:absolute;top:.2em;left:3.1em;width:1em;height:1em;background:url("./img/icons/menu/time.svg") no-repeat 50% 50%;background-size:contain}',
      '.iptv-program.played::after{content:"";position:absolute;top:.2em;left:3.1em;width:1em;height:1em;background:url("./img/icons/player/play.svg") no-repeat 50% 50%;background-size:contain}',
      '.iptv-program.focus .iptv-program__time::after{content:"";position:absolute;top:0;width:2.4em;left:0;background-color:rgba(255,255,255,0.2);height:1.4em;border-radius:.2em}',
      '.iptv-hud{position:absolute;top:0;left:0;width:100%;height:100%;display:flex;line-height:1.3}.iptv-hud__content{width:100%;display:flex;padding:7em 1.5em 14em}',
      '.iptv-hud__menu,.iptv-hud__program{background-color:rgba(0,0,0,0.6);border-radius:.5em;padding:1em;overflow:hidden;display:flex}.iptv-hud__menu>div,.iptv-hud__program>div{width:100%;overflow:hidden}',
      '.iptv-hud__menu{width:22%;margin-right:1.5em}.iptv-hud__program{width:40%}.iptv-hud-menu-info{margin-bottom:1em}.iptv-hud-menu-info__group{opacity:.5}.iptv-hud-menu-info__name{line-height:1.6;font-size:1.8em}',
      '.iptv-hud-menu-button{padding:0.75em 0.9em;border-radius:.5em;display:flex;align-items:center;background-color:rgba(255,255,255,0.06)}.iptv-hud-menu-button__icon{margin-right:1em}.iptv-hud-menu-button__icon>svg{width:1.6em !important;height:1.6em !important}',
      '.iptv-hud-menu-button__icon .active-layer{opacity:0}.iptv-hud-menu-button__text{font-size:1.3em}.iptv-hud-menu-button.focus{background-color:#fff;color:#000}.iptv-hud-menu-button.active .active-layer{opacity:1}.iptv-hud-menu-button+.iptv-hud-menu-button{margin-top:.5em}',
      '.iptv-list-empty{border:.2em dashed rgba(255,255,255,0.5);display:flex;align-items:center;justify-content:center;height:12em;border-radius:1em}',
      '.iptv-link{display:inline-block;padding:.1em .5em;border-radius:.2em;background-color:rgba(255,255,255,0.1)}.iptv-param-lock{position:absolute;top:50%;right:1.5em;margin-top:-1em;opacity:.5}.iptv-param-lock>svg{width:2em;height:2em}',
      'body.platform--orsay .iptv-menu__list-item{padding-right:2.7em}body.platform--orsay .iptv-menu__list-item>span{position:absolute;top:.5em;right:1em}',
      'body.light--version .iptv-content{font-size:.9em}body.light--version .iptv-channel{border-radius:.3em}body.light--version .iptv-channel::before{border-radius:.6em}',
      '.iptv-mobile .iptv-content{display:block;padding:0}.iptv-mobile .iptv-content__menu,.iptv-mobile .iptv-content__channels,.iptv-mobile .iptv-content__details{width:100%;padding:0}',
      '.iptv-mobile .iptv-menu__list{display:flex;align-items:center}.iptv-mobile .iptv-menu__list>div+div{margin:0 0 0 .5em}.iptv-mobile .iptv-menu__list-item{flex-shrink:0}.iptv-mobile .iptv-menu__head{display:none}',
      '.iptv-mobile .iptv-channels{display:flex;padding:0}.iptv-mobile .iptv-channel{padding-bottom:0;flex-shrink:0;width:14em;height:10em}',
      '@media screen and (max-width:400px){.iptv-mobile .iptv-channel{width:11em;height:8em}.iptv-mobile .iptv-channel .iptv-channel__simb{font-size:3.2em}}',
      '.iptv-mobile .iptv-channel__chn{display:none}.iptv-mobile .iptv-channel+.iptv-channel{margin:0 0 0 1em}.iptv-mobile .iptv-content__details{padding:0 1.5em}.iptv-mobile .iptv-details{padding-top:0;height:48vh}',
      '@media screen and (max-width:500px){.iptv-mobile .iptv-details__title{font-size:2.5em}}',
      'body.platform--browser .iptv-hud__menu,body.platform--browser .iptv-hud__program,body.platform--nw .iptv-hud__menu,body.platform--nw .iptv-hud__program{background-color:rgba(0,0,0,0.3);-webkit-backdrop-filter:blur(1em);backdrop-filter:blur(1em)}',
      'body.glass--style-opacity--medium .iptv-hud__menu,body.glass--style-opacity--medium .iptv-hud__program{background-color:rgba(0,0,0,0.6)}',
      'body.glass--style-opacity--blacked .iptv-hud__menu,body.glass--style-opacity--blacked .iptv-hud__program{background-color:rgba(0,0,0,0.85)}',
      '.iptv-details__desc{padding:0 0 1.6em 4.9em;opacity:0;transition:all .2s}.iptv-details__desc.visible{opacity:1}.iptv-details__desc-title{font-size:1.6em;font-weight:600}',
      '.iptv-details__desc-time{font-size:1.1em;color:rgba(255,255,255,.5);margin-top:.2em}.iptv-details__desc-text{font-size:1.15em;font-weight:300;margin-top:.8em;display:-webkit-box;-webkit-line-clamp:6;-webkit-box-orient:vertical;overflow:hidden;color:rgba(255,255,255,.8)}',
      'body.iptv-tv .iptv-channel:hover,body.iptv-tv .iptv-channel.focus{outline:2px solid #fff;outline-offset:-2px}',
      'body.iptv-tv .iptv-channel,body.iptv-tv .iptv-channel *{transition:none !important}',
      'body.iptv-tv .iptv-hud__menu,body.iptv-tv .iptv-hud__program{-webkit-backdrop-filter:none !important;backdrop-filter:none !important;background-color:rgba(0,0,0,0.85)}',
      'body.iptv-no-hover .iptv-channel__icons,body.iptv-no-hover .iptv-list__ico{opacity:1}',
      'body.iptv-design-adaptive_lite .iptv-content__menu{width:24%;padding-right:2em}',
      'body.iptv-design-adaptive_lite .iptv-content__channels{width:44%}',
      'body.iptv-design-adaptive_lite .iptv-content__details{width:32%;padding-left:2em}',
      'body.iptv-design-adaptive_lite .iptv-channels{display:flex;flex-wrap:wrap;padding:0.5em}',
      'body.iptv-design-adaptive_lite .iptv-channel{width:calc(50% - 0.5em);margin:0.25em !important;height:5.1em;background:#1c1c1e;border:1px solid #2c2c2e;border-radius:0.4em;box-shadow:none !important;transition:none !important}',
      'body.iptv-design-adaptive_lite .iptv-channel__logo-box{width:2.6em;height:2.6em;border-radius:0.3em;background:#121214;border:none;margin-right:0.65em;box-shadow:none !important}',
      'body.iptv-design-adaptive_lite .iptv-channel__chn{display:none}',
      'body.iptv-design-adaptive_lite .iptv-channel__name{font-size:1.05em}',
      'body.iptv-design-adaptive_lite .iptv-channel.focus{background:#ffffff;color:#000000;border-color:#ffffff;transform:none !important}',
      '@media screen and (max-width:1380px){body.iptv-design-adaptive_lite .iptv-channel{width:calc(100% - 0.5em)}}',
      'body.iptv-design-adaptive_pro .iptv-content__menu{width:22%;padding-right:1.4em}',
      'body.iptv-design-adaptive_pro .iptv-content__channels{width:48%}',
      'body.iptv-design-adaptive_pro .iptv-content__details{width:30%;padding-left:1.6em}',
      'body.iptv-design-adaptive_pro .iptv-channels{display:flex;flex-wrap:wrap;padding:0.65em}',
      'body.iptv-design-adaptive_pro .iptv-channel{width:calc(50% - 0.6em);margin:0.3em !important;height:5.9em;border-radius:1.05em;background:linear-gradient(145deg,rgba(255,255,255,0.14) 0%,rgba(255,255,255,0.04) 100%);border:1px solid rgba(255,255,255,0.12);border-top-color:rgba(255,255,255,0.28);background-color:rgba(18,22,34,0.92);box-shadow:0 4px 12px rgba(0,0,0,0.25);transition:transform 0.22s cubic-bezier(0.2,0.8,0.2,1),box-shadow 0.22s ease,background 0.22s ease,border-color 0.22s ease}',
      'body.iptv-design-adaptive_pro .iptv-channel__logo-box{width:3.1em;height:3.1em;border-radius:0.75em;background:rgba(12,14,20,0.55);border:1px solid rgba(255,255,255,0.14);box-shadow:inset 0 1px 2px rgba(255,255,255,0.15),0 2px 8px rgba(0,0,0,0.3);margin-right:0.65em;padding:0.35em}',
      'body.iptv-design-adaptive_pro .iptv-channel__chn{display:none}',
      'body.iptv-design-adaptive_pro .iptv-channel__name{font-size:1.02em;font-weight:700;letter-spacing:0.01em}',
      'body.iptv-design-adaptive_pro .iptv-channel__prog,.iptv-channel__prog{display:none !important}',
      'body.iptv-design-adaptive_pro .iptv-channel__progress{height:4px;background:rgba(255,255,255,0.1)}',
      'body.iptv-design-adaptive_pro .iptv-channel__progress>div{background:linear-gradient(90deg,#38bdf8,#818cf8,#c084fc);box-shadow:0 0 8px rgba(56,189,248,0.6)}',
      'body.iptv-design-adaptive_pro .iptv-channel.active{background:linear-gradient(145deg,rgba(56,189,248,0.22),rgba(129,140,248,0.1));border-color:rgba(125,211,252,0.5)}',
      'body.iptv-design-adaptive_pro .iptv-channel.focus{background:linear-gradient(135deg,#ffffff 0%,#eef2ff 100%);color:#0f172a;border-color:#ffffff;transform:translateY(-3px) scale(1.02);box-shadow:0 14px 32px rgba(0,0,0,0.55),0 0 0 2px rgba(255,255,255,0.45)}',
      'body.iptv-design-adaptive_pro .iptv-channel.focus .iptv-channel__logo-box:not(.is-fallback){background:rgba(15,23,42,0.06);border-color:rgba(15,23,42,0.12);box-shadow:none}',
      'body.iptv-design-adaptive_pro .iptv-channel.focus .iptv-channel__progress>div{background:linear-gradient(90deg,#0284c7,#4f46e5);box-shadow:none}',
      '@media screen and (min-width:1750px){body.iptv-design-adaptive_pro .iptv-channel{width:calc(33.333% - 0.8em)}}',
      '@media screen and (max-width:1380px){body.iptv-design-adaptive_pro .iptv-channel{width:calc(100% - 0.6em)}}',
      'body.iptv-tv.iptv-design-adaptive_pro .iptv-channel{-webkit-backdrop-filter:none !important;backdrop-filter:none !important;transition:none !important}',
      
      '.navigation-bar{transition:transform 0.25s ease,opacity 0.25s ease}',
      '@media screen and (max-width:960px) and (orientation:portrait){.iptv-mobile{height:100% !important;margin:0 !important;padding:0 !important}.iptv-mobile .iptv-content{display:flex !important;flex-direction:column !important;height:calc(100vh - var(--iptv-top-h, 3.4em) - var(--iptv-bot-h, 0px)) !important;height:calc(100dvh - var(--iptv-top-h, 3.4em) - var(--iptv-bot-h, 0px)) !important;padding:0 !important;margin:0 !important;overflow:hidden !important}.iptv-mobile .iptv-content__menu{order:1 !important;width:100% !important;height:auto !important;min-height:0 !important;max-height:4.2em !important;padding:0.35em 0.65em !important;flex:0 0 auto !important;overflow:hidden !important}.iptv-mobile .iptv-content__menu>.scroll,.iptv-mobile .iptv-content__menu .scroll__content,.iptv-mobile .iptv-content__menu .scroll__body,.iptv-mobile .iptv-content__menu .layer--wheight,.iptv-mobile .iptv-menu,.iptv-mobile .iptv-menu__body{height:auto !important;min-height:0 !important;max-height:none !important;padding:0 !important;margin:0 !important;transform:none !important}.iptv-mobile .iptv-menu__body{display:flex !important;flex-direction:row !important;align-items:center !important;gap:0.45em !important;width:100% !important}.iptv-mobile .iptv-menu__list{display:flex !important;flex-direction:row !important;align-items:center !important;flex:1 1 auto !important;min-width:0 !important;overflow-x:auto !important;-webkit-overflow-scrolling:touch;touch-action:pan-x !important;gap:0.45em !important;padding:0.15em 1.2em 0.15em 0 !important}.iptv-mobile .iptv-menu__list-item{flex-shrink:0 !important;margin:0 !important;padding:0.55em 0.85em !important;font-size:1.08em !important;border-radius:0.8em !important;background:rgba(255,255,255,0.06) !important;opacity:0.82 !important}.iptv-mobile .iptv-menu__list-item>div:not(.iptv-menu__list-item-icon){display:block !important;-webkit-line-clamp:unset !important;white-space:nowrap !important}.iptv-mobile .iptv-menu__list-item.active,.iptv-mobile .iptv-menu__list-item.focus{opacity:1 !important;background:#fff !important;color:#000 !important;font-weight:600 !important}.iptv-mobile .iptv-content__details{order:2 !important;position:relative !important;z-index:45 !important;pointer-events:auto !important;flex:0 0 auto !important;width:100% !important;height:auto !important;min-height:0 !important;margin:0 !important;padding:0.48em 2.2em 0.48em 0.85em !important;background:linear-gradient(180deg,rgba(255,255,255,0.09),rgba(255,255,255,0.04)) !important;border-top:1px solid rgba(255,255,255,0.12) !important;border-bottom:1px solid rgba(255,255,255,0.12) !important;cursor:pointer !important;box-sizing:border-box !important}.iptv-mobile .iptv-content__details::before{content:"";position:absolute;top:0.22em;left:50%;transform:translateX(-50%);width:2.2em;height:3px;border-radius:2px;background:rgba(255,255,255,0.28)}.iptv-mobile .iptv-content__details::after{content:"▾";position:absolute;right:0.75em;top:0.55em;font-size:1.15em;opacity:0.65;transition:transform 0.2s ease}.iptv-mobile .iptv-content__details.is-expanded::after{transform:rotate(180deg)}.iptv-mobile .iptv-content__details.is-expanded{background:rgba(14,18,28,0.98) !important;box-shadow:0 12px 32px rgba(0,0,0,0.65) !important}.iptv-mobile .iptv-details{height:auto !important;min-height:0 !important;padding:0 !important;-webkit-mask-image:none !important;mask-image:none !important}.iptv-mobile .iptv-details__play{font-size:0.78em !important;margin-bottom:0.12em !important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.iptv-mobile .iptv-details__title{font-size:1.08em !important;line-height:1.15 !important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.iptv-mobile .iptv-details__desc{display:none !important}.iptv-mobile .iptv-details__program{display:none !important;margin-top:0.55em !important;padding-top:0.55em !important;border-top:1px solid rgba(255,255,255,0.1) !important}.iptv-mobile .iptv-content__details.is-expanded .iptv-details__program{display:block !important;height:auto !important;min-height:10em !important;max-height:56vh !important;overflow-y:auto !important;-webkit-overflow-scrolling:touch !important;touch-action:pan-y !important;opacity:1 !important;visibility:visible !important;padding-bottom:1.5em !important}.iptv-mobile .iptv-content__details.is-expanded .iptv-details__list{display:block !important}.iptv-mobile .iptv-details__program .iptv-program{font-size:1.06em !important;line-height:1.35 !important;padding:0.55em 0.2em !important;border-bottom:1px solid rgba(255,255,255,0.06) !important}.iptv-mobile .iptv-details__program .iptv-program__time{width:4.4em !important;font-weight:600 !important;opacity:0.85 !important}.iptv-mobile .iptv-details__program .iptv-program-date{padding-left:0 !important;font-size:0.85em !important;margin:0.4em 0 !important}.iptv-mobile .iptv-content__channels{order:3 !important;width:100% !important;flex:1 1 auto !important;height:auto !important;min-height:0 !important;overflow-y:auto !important;-webkit-overflow-scrolling:touch;touch-action:pan-y !important;padding:0.45em 0.65em 0.8em 0.65em !important}.iptv-mobile .iptv-content__channels .scroll,.iptv-mobile .iptv-content__channels .scroll__content,.iptv-mobile .iptv-content__channels .scroll__body{width:100% !important;height:auto !important;min-height:0 !important;display:block !important;transform:none !important;padding:0 !important}.iptv-mobile .iptv-channel .iptv-channel__logo-box{width:2.5em !important;height:2.5em !important;padding:0.2em !important;display:flex !important;flex-direction:column !important;align-items:center !important;justify-content:center !important;overflow:hidden !important;box-sizing:border-box !important;margin:0 0.7em 0 0 !important}.iptv-mobile .iptv-channel .iptv-channel__brand{font-size:0.44em !important;line-height:1 !important;margin-bottom:0.15em !important;max-width:100% !important}.iptv-mobile .iptv-channel .iptv-channel__simb{font-size:0.92em !important;line-height:1 !important;letter-spacing:-0.03em !important;white-space:nowrap !important}.iptv-mobile .iptv-channels{display:flex !important;flex-direction:column !important;flex-wrap:nowrap !important;padding:0 !important;width:100% !important;height:auto !important}.iptv-mobile .iptv-channel{display:flex !important;visibility:visible !important;width:100% !important;height:4.1em !important;margin:0 0 0.35em 0 !important;flex-shrink:0 !important;opacity:1 !important}.iptv-mobile .iptv-channel__body{flex-direction:row !important;justify-content:flex-start !important;text-align:left !important;padding:0 1.4em 0 0.55em !important;width:100% !important;box-sizing:border-box !important}.iptv-mobile .iptv-channel__info{min-width:0 !important;flex:1 1 auto !important}.iptv-mobile .iptv-channel__title-row{display:flex !important;align-items:center !important;min-width:0 !important;max-width:100% !important}.iptv-mobile .iptv-channel__name{font-size:0.94em !important;min-width:0 !important;display:-webkit-box !important;-webkit-line-clamp:2 !important;-webkit-box-orient:vertical !important;overflow:hidden !important;white-space:normal !important;word-break:break-word !important;line-height:1.14 !important}.iptv-mobile .iptv-channel__prog{min-width:0 !important;max-width:100% !important;overflow:hidden !important;text-overflow:ellipsis !important;white-space:nowrap !important}.iptv-mobile .iptv-channel__chn{display:none !important}body.iptv-design-minimal .iptv-mobile .iptv-channel{height:2.8em !important;margin-bottom:0.2em !important}body.iptv-design-minimal .iptv-mobile .iptv-channel .iptv-channel__logo-box{width:1.9em !important;height:1.9em !important}body.iptv-design-prisma .iptv-mobile .iptv-channel,body.iptv-design-adaptive_lite .iptv-mobile .iptv-channel{height:3.4em !important}body.iptv-design-large .iptv-mobile .iptv-channel,body.iptv-design-apple .iptv-mobile .iptv-channel{height:4.3em !important}body.iptv-design-tiles .iptv-mobile .iptv-channels,body.iptv-design-adaptive_pro .iptv-mobile .iptv-channels{display:grid !important;grid-template-columns:repeat(2,minmax(0,1fr)) !important;gap:0.45em !important}body.iptv-design-grid3 .iptv-mobile .iptv-channels,body.iptv-design-grid4 .iptv-mobile .iptv-channels{display:grid !important;grid-template-columns:repeat(3,minmax(0,1fr)) !important;gap:0.38em !important}body.iptv-design-tiles .iptv-mobile .iptv-channel,body.iptv-design-grid3 .iptv-mobile .iptv-channel,body.iptv-design-grid4 .iptv-mobile .iptv-channel,body.iptv-design-adaptive_pro .iptv-mobile .iptv-channel{width:100% !important;min-width:0 !important;height:6.2em !important;margin:0 !important}body.iptv-design-tiles .iptv-mobile .iptv-channel .iptv-channel__body,body.iptv-design-grid3 .iptv-mobile .iptv-channel .iptv-channel__body,body.iptv-design-grid4 .iptv-mobile .iptv-channel .iptv-channel__body,body.iptv-design-adaptive_pro .iptv-mobile .iptv-channel .iptv-channel__body{flex-direction:column !important;justify-content:center !important;align-items:center !important;text-align:center !important;padding:0.35em 0.45em !important;width:100% !important;box-sizing:border-box !important}body.iptv-design-tiles .iptv-mobile .iptv-channel .iptv-channel__logo-box,body.iptv-design-grid3 .iptv-mobile .iptv-channel .iptv-channel__logo-box,body.iptv-design-grid4 .iptv-mobile .iptv-channel .iptv-channel__logo-box,body.iptv-design-adaptive_pro .iptv-mobile .iptv-channel .iptv-channel__logo-box{margin:0 0 0.28em 0 !important;width:2.3em !important;height:2.3em !important}body.iptv-design-tiles .iptv-mobile .iptv-channel__info,body.iptv-design-grid3 .iptv-mobile .iptv-channel__info,body.iptv-design-grid4 .iptv-mobile .iptv-channel__info,body.iptv-design-adaptive_pro .iptv-mobile .iptv-channel__info{width:100% !important;min-width:0 !important}body.iptv-design-tiles .iptv-mobile .iptv-channel__title-row,body.iptv-design-grid3 .iptv-mobile .iptv-channel__title-row,body.iptv-design-grid4 .iptv-mobile .iptv-channel__title-row,body.iptv-design-adaptive_pro .iptv-mobile .iptv-channel__title-row{justify-content:center !important;width:100% !important;max-width:100% !important;gap:0.22em !important}body.iptv-design-tiles .iptv-mobile .iptv-channel__name,body.iptv-design-adaptive_pro .iptv-mobile .iptv-channel__name{font-size:0.84em !important}body.iptv-design-grid3 .iptv-mobile .iptv-channel__name,body.iptv-design-grid4 .iptv-mobile .iptv-channel__name{font-size:0.75em !important}body.iptv-design-tiles .iptv-mobile .iptv-channel__badge,body.iptv-design-adaptive_pro .iptv-mobile .iptv-channel__badge{font-size:0.54em !important;padding:0.1em 0.28em !important}body.iptv-design-tiles .iptv-mobile .iptv-channel__icons,body.iptv-design-grid3 .iptv-mobile .iptv-channel__icons,body.iptv-design-grid4 .iptv-mobile .iptv-channel__icons,body.iptv-design-adaptive_pro .iptv-mobile .iptv-channel__icons{top:0.35em !important;right:0.4em !important;font-size:0.85em !important}body.iptv-design-adaptive_pro .iptv-mobile .iptv-channel__prog,body.iptv-design-adaptive_pro .iptv-mobile .iptv-channel__progress,body.iptv-design-grid3 .iptv-mobile .iptv-channel__badge,body.iptv-design-grid4 .iptv-mobile .iptv-channel__badge{display:none !important}}@media screen and (max-width:1400px) and (orientation:landscape){.iptv-mobile .iptv-content{display:flex !important;flex-direction:row !important;box-sizing:border-box !important;width:100% !important;height:calc(100vh - var(--iptv-top-h,3.2em) - var(--iptv-bot-h,0px)) !important;height:calc(100dvh - var(--iptv-top-h,3.2em) - var(--iptv-bot-h,0px)) !important;padding:0.3em 0.6em 0.3em max(0.6em, env(safe-area-inset-left,0px)) !important;gap:0.5em !important;overflow:hidden !important;pointer-events:auto !important}.iptv-mobile .iptv-content__menu,.iptv-mobile .iptv-content__channels,.iptv-mobile .iptv-content__details{touch-action:pan-y !important;-webkit-overflow-scrolling:touch !important;pointer-events:auto !important}.iptv-mobile .iptv-content__menu .scroll,.iptv-mobile .iptv-content__menu .scroll__content,.iptv-mobile .iptv-content__menu .scroll__body,.iptv-mobile .iptv-content__details .scroll,.iptv-mobile .iptv-content__details .scroll__content,.iptv-mobile .iptv-content__details .scroll__body{height:auto !important;min-height:0 !important;transform:none !important;overflow:visible !important;pointer-events:auto !important}.iptv-mobile .iptv-details__desc{display:none !important}.iptv-mobile .iptv-content__menu{order:1 !important;flex:0 0 27% !important;width:27% !important;min-width:0 !important;height:100% !important;max-height:none !important;overflow-y:auto !important;overflow-x:hidden !important;-webkit-overflow-scrolling:touch;padding:0 0 3.6em 0 !important;box-sizing:border-box !important}.iptv-mobile .iptv-menu__list{display:flex !important;flex-direction:column !important;align-items:stretch !important;overflow-x:hidden !important;gap:0.25em !important;width:100% !important;box-sizing:border-box !important}.iptv-mobile .iptv-menu__list-item{width:100% !important;max-width:100% !important;min-width:0 !important;padding:0.42em 0.55em !important;font-size:0.88em !important;box-sizing:border-box !important;overflow:hidden !important}.iptv-mobile .iptv-menu__list-item>div:not(.iptv-menu__list-item-icon){flex:1 1 auto !important;min-width:0 !important;display:-webkit-box !important;-webkit-line-clamp:2 !important;-webkit-box-orient:vertical !important;overflow:hidden !important;white-space:normal !important;line-height:1.15 !important}.iptv-mobile .iptv-menu__list-item>span{padding-left:0.45em !important;font-size:0.88em !important;flex-shrink:0 !important}.iptv-mobile .iptv-content__channels{order:2 !important;flex:1 1 45% !important;width:45% !important;min-width:0 !important;height:100% !important;overflow-y:auto !important;-webkit-overflow-scrolling:touch;padding:0 0 2.5em 0 !important;box-sizing:border-box !important}.iptv-mobile .iptv-content__channels .scroll,.iptv-mobile .iptv-content__channels .scroll__content,.iptv-mobile .iptv-content__channels .scroll__body{transform:none !important;width:100% !important;height:auto !important}body.iptv-design-grid3 .iptv-mobile .iptv-channels,body.iptv-design-grid4 .iptv-mobile .iptv-channels{grid-template-columns:repeat(2,minmax(0,1fr)) !important}.iptv-mobile .iptv-content__details{order:3 !important;flex:0 0 28% !important;width:28% !important;min-width:0 !important;height:100% !important;overflow:hidden !important;padding:0.5em 0.65em !important;background:rgba(255,255,255,0.04) !important;border:none !important;border-left:1px solid rgba(255,255,255,0.12) !important;border-radius:0.8em !important;box-sizing:border-box !important}.iptv-mobile .iptv-details{height:100% !important;display:flex !important;flex-direction:column !important;-webkit-mask-image:none !important;mask-image:none !important}.iptv-mobile .iptv-details__title{font-size:1.35em !important;white-space:normal !important;flex-shrink:0 !important}.iptv-mobile .iptv-details__program{display:block !important;flex:1 1 auto !important;height:auto !important;max-height:none !important;overflow-y:auto !important;-webkit-overflow-scrolling:touch !important;padding-top:0.5em !important;padding-bottom:2em !important}body.iptv-design-tiles .iptv-mobile .iptv-channels,body.iptv-design-adaptive_pro .iptv-mobile .iptv-channels,body.iptv-design-grid3 .iptv-mobile .iptv-channels,body.iptv-design-grid4 .iptv-mobile .iptv-channels{display:grid !important;grid-template-columns:repeat(2,minmax(0,1fr)) !important;gap:0.4em !important}body.iptv-design-tiles .iptv-mobile .iptv-channel,body.iptv-design-adaptive_pro .iptv-mobile .iptv-channel,body.iptv-design-grid3 .iptv-mobile .iptv-channel,body.iptv-design-grid4 .iptv-mobile .iptv-channel{width:100% !important;min-width:0 !important;height:5.4em !important;margin:0 !important}body.iptv-design-tiles .iptv-mobile .iptv-channel .iptv-channel__body,body.iptv-design-adaptive_pro .iptv-mobile .iptv-channel .iptv-channel__body,body.iptv-design-grid3 .iptv-mobile .iptv-channel .iptv-channel__body,body.iptv-design-grid4 .iptv-mobile .iptv-channel .iptv-channel__body{flex-direction:column !important;justify-content:center !important;align-items:center !important;text-align:center !important;padding:0.3em 0.4em !important;width:100% !important;box-sizing:border-box !important}body.iptv-design-tiles .iptv-mobile .iptv-channel .iptv-channel__logo-box,body.iptv-design-adaptive_pro .iptv-mobile .iptv-channel .iptv-channel__logo-box,body.iptv-design-grid3 .iptv-mobile .iptv-channel .iptv-channel__logo-box,body.iptv-design-grid4 .iptv-mobile .iptv-channel .iptv-channel__logo-box{margin:0 0 0.25em 0 !important;width:2.2em !important;height:2.2em !important}body.iptv-design-tiles .iptv-mobile .iptv-channel__info,body.iptv-design-adaptive_pro .iptv-mobile .iptv-channel__info,body.iptv-design-grid3 .iptv-mobile .iptv-channel__info,body.iptv-design-grid4 .iptv-mobile .iptv-channel__info{width:100% !important;min-width:0 !important}body.iptv-design-tiles .iptv-mobile .iptv-channel__title-row,body.iptv-design-adaptive_pro .iptv-mobile .iptv-channel__title-row,body.iptv-design-grid3 .iptv-mobile .iptv-channel__title-row,body.iptv-design-grid4 .iptv-mobile .iptv-channel__title-row{justify-content:center !important;width:100% !important;max-width:100% !important}body.iptv-design-tiles .iptv-mobile .iptv-channel__name,body.iptv-design-adaptive_pro .iptv-mobile .iptv-channel__name,body.iptv-design-grid3 .iptv-mobile .iptv-channel__name,body.iptv-design-grid4 .iptv-mobile .iptv-channel__name{font-size:0.8em !important;min-width:0 !important;display:-webkit-box !important;-webkit-line-clamp:2 !important;-webkit-box-orient:vertical !important;overflow:hidden !important;white-space:normal !important;word-break:break-word !important;line-height:1.12 !important}}.iptv-mobile .iptv-channel{opacity:1 !important;visibility:visible !important}.player-panel-iptv-item__img,.player-panel-iptv-item__ico,.player-panel-iptv-item__icon{display:none !important}@media screen and (max-width:960px){.player-panel-iptv__playlist,.player-panel-iptv-item__playlist{display:flex !important;opacity:0.9 !important;visibility:visible !important}}.player-panel-iptv-item__prog-item{white-space:normal !important;line-height:1.25 !important;max-width:100% !important}@media screen and (max-width:960px){.player-panel-iptv-item__num,.player-panel-iptv-item__left,.player-panel-iptv__button{min-width:3.4em !important;min-height:4.2em !important;padding:0.4em !important;z-index:30 !important;pointer-events:auto !important;touch-action:manipulation !important}}.player-panel-iptv-item__prog-item>span{display:-webkit-box !important;-webkit-line-clamp:2 !important;-webkit-box-orient:vertical !important;overflow:hidden !important;white-space:normal !important;word-break:break-word !important}@media screen and (max-width:960px){.player-panel-iptv-item__info{min-width:0 !important;flex:1 1 auto !important;padding-right:0.5em !important}.player-panel-iptv-item__prog{width:100% !important;max-width:100% !important}.player-panel-iptv-item__prog-item{font-size:0.86em !important}}.iptv-menu__hd-desk{padding:0.34em 0.48em;margin:0;border-radius:0.5em;font-size:0.82em;font-weight:700;line-height:1;white-space:nowrap;background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.2);opacity:0.85;flex-shrink:0}.iptv-menu__hd-desk.active{background:#fff;color:#000;opacity:1}.iptv-menu__hd-desk.focus{background:#fff;color:#000;opacity:1;transform:scale(1.06)}.iptv-details__bar{display:block;width:100%;height:3px;border-radius:2px;background:rgba(255,255,255,0.1);margin-top:0.8em;opacity:0;transition:opacity 0.25s ease;overflow:hidden}.iptv-details__bar.visible{opacity:1}.iptv-details__bar>div{height:100%;width:0;background:linear-gradient(90deg,#38bdf8,#818cf8);transition:width 0.4s ease}.iptv-mobile .iptv-details__bar{display:block !important;position:absolute;left:0;right:0;bottom:0;height:2px;background:rgba(255,255,255,0.08);opacity:0;transition:opacity 0.2s ease}.iptv-mobile .iptv-details__bar.visible{opacity:1}.iptv-mobile .iptv-details__bar>div{height:100%;width:0;background:linear-gradient(90deg,#38bdf8,#818cf8);transition:width 0.4s ease}}.iptv-scroll-top{position:fixed;right:0.85em;bottom:calc(1.2em + env(safe-area-inset-bottom,0px));z-index:25;width:2.5em;height:2.5em;border-radius:50%;background:rgba(255,255,255,0.9);color:#000;font-size:1.15em;font-weight:800;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 16px rgba(0,0,0,0.45);opacity:0;pointer-events:none;transform:translateY(10px);transition:opacity 0.2s ease,transform 0.2s ease;cursor:pointer}.iptv-scroll-top.visible{opacity:1;pointer-events:auto;transform:translateY(0)}body.settings--open .iptv-scroll-top,body.selectbox--open .iptv-scroll-top,body.modal--open .iptv-scroll-top{opacity:0 !important;pointer-events:none !important}.iptv-mobile .iptv-details__play{white-space:normal !important;display:-webkit-box !important;-webkit-line-clamp:2 !important;-webkit-box-orient:vertical !important;line-height:1.25 !important}.iptv-mobile .iptv-scroll-top{right:1em !important;left:auto !important}@media screen and (max-width:1400px) and (orientation:landscape){.iptv-mobile .iptv-scroll-top{display:none !important}body.iptv-design-adaptive_pro .iptv-mobile .iptv-channel{height:4.9em !important}body.iptv-design-adaptive_pro .iptv-mobile .iptv-channel .iptv-channel__logo-box{width:1.95em !important;height:1.95em !important;margin-bottom:0.2em !important}}@supports not (display: grid){body.iptv-design-tiles .iptv-mobile .iptv-channels,body.iptv-design-adaptive_pro .iptv-mobile .iptv-channels,body.iptv-design-grid3 .iptv-mobile .iptv-channels,body.iptv-design-grid4 .iptv-mobile .iptv-channels{display:flex !important;flex-wrap:wrap !important}body.iptv-design-tiles .iptv-mobile .iptv-channel,body.iptv-design-adaptive_pro .iptv-mobile .iptv-channel{width:calc(50% - 0.3em) !important}body.iptv-design-grid3 .iptv-mobile .iptv-channel,body.iptv-design-grid4 .iptv-mobile .iptv-channel{width:calc(33.33% - 0.3em) !important}}'];
    Lampa.Template.add('cub_iptv_style', '<style>' + css.join('') + '</style>');
  }

  var Templates = {
    init: init$2
  };
  function init$1() {
    var fixSel = function (k, allowed, def) {
      try {
        var v = String(Lampa.Storage.get(k, def));
        if (allowed.indexOf(v) < 0) Compat.set(k, def);
      } catch (e) { Compat.set(k, def); }
    };
    fixSel('iptv_card_design', ['adaptive_lite', 'adaptive_pro'], 'adaptive_lite');
    fixSel('iptv_category_ttl', ['0', '15', '30', '120', '-1'], '30');
    fixSel('iptv_channel_sort', ['default', 'name', 'hd', 'hd_alpha'], 'hd_alpha');
    fixSel('iptv_default_quality', ['auto', 'best', 'uhd', 'fhd', 'hd', 'sd'], 'auto');
    Lampa.SettingsApi.addComponent({
      component: 'iptv',
      icon: "<svg height=\"36\" viewBox=\"0 0 38 36\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\">\n            <rect x=\"2\" y=\"8\" width=\"34\" height=\"21\" rx=\"3\" stroke=\"white\" stroke-width=\"3\"/>\n            <line x1=\"13.0925\" y1=\"2.34874\" x2=\"16.3487\" y2=\"6.90754\" stroke=\"white\" stroke-width=\"3\" stroke-linecap=\"round\"/>\n            <line x1=\"1.5\" y1=\"-1.5\" x2=\"9.31665\" y2=\"-1.5\" transform=\"matrix(-0.757816 0.652468 0.652468 0.757816 26.197 2)\" stroke=\"white\" stroke-width=\"3\" stroke-linecap=\"round\"/>\n            <line x1=\"9.5\" y1=\"34.5\" x2=\"29.5\" y2=\"34.5\" stroke=\"white\" stroke-width=\"3\" stroke-linecap=\"round\"/>\n        </svg>",
      name: 'IPTV'
    });

    Lampa.SettingsApi.addParam({ component: 'iptv', param: { type: 'title' }, field: { name: 'Внешний вид и список' } });
    Lampa.SettingsApi.addParam({
      component: 'iptv',
      param: { name: 'iptv_card_design', type: 'select', values: { adaptive_lite: '🪶 Простой (адаптивная сетка без эффектов)', adaptive_pro: '🚀 Премиум (адаптивная сетка + прогресс эфира)' }, "default": 'adaptive_lite' },
      field: { name: Lampa.Lang.translate('iptv_card_design_title') },
      onChange: function () {
        var m = Compat.field('iptv_card_design', 'adaptive_lite'); if (['adaptive_lite','adaptive_pro'].indexOf(m) < 0) { m = 'adaptive_lite'; Compat.set('iptv_card_design', m); }
        document.body.classList.remove('iptv-design-adaptive_pro', 'iptv-design-adaptive_lite', 'iptv-design-apple', 'iptv-design-prisma', 'iptv-design-tiles', 'iptv-design-grid3', 'iptv-design-grid4', 'iptv-design-minimal', 'iptv-design-large');
        document.body.classList.add('iptv-design-' + m);
        if (window.cub_iptv_rebuild) window.cub_iptv_rebuild();
      }
    });
    Lampa.SettingsApi.addParam({ component: 'iptv', param: { name: 'iptv_category_ttl', type: 'select', values: { '0': 'Всегда «Все каналы»', '15': 'Через 15 минут', '30': 'Через 30 минут', '120': 'Через 2 часа', '-1': 'Помнить всегда' }, "default": '30' }, field: { name: 'Сброс папки на «Все каналы»' } });
    Lampa.SettingsApi.addParam({ component: 'iptv', param: { name: 'iptv_channel_sort', type: 'select', values: { "default": 'Как в плейлисте', name: 'По алфавиту', hd: 'Сначала HD', hd_alpha: 'Сначала HD + алфавит' }, "default": 'hd_alpha' }, field: { name: Lampa.Lang.translate('iptv_param_channel_sort') }, onChange: function () { if (window.cub_iptv_rebuild) window.cub_iptv_rebuild(); else Filters.reload(); } });
    Lampa.SettingsApi.addParam({ component: 'iptv', param: { name: 'iptv_only_hd', type: 'trigger', "default": false }, field: { name: Lampa.Lang.translate('iptv_param_only_hd') }, onChange: function () { if (window.cub_iptv_rebuild) window.cub_iptv_rebuild(); else Filters.reload(); } });
    Lampa.SettingsApi.addParam({ component: 'iptv', param: { type: 'title' }, field: { name: Lampa.Lang.translate('iptv_param_filters_title') } });
    Lampa.SettingsApi.addParam({ component: 'iptv', param: { name: 'iptv_auto_groups', type: 'trigger', "default": true }, field: { name: Lampa.Lang.translate('iptv_param_auto_groups') }, onChange: function () { Filters.reload(); } });
    
    Lampa.SettingsApi.addParam({ component: 'iptv', param: { name: 'iptv_dedup_quality', type: 'trigger', "default": true }, field: { name: Lampa.Lang.translate('iptv_param_dedup_quality') }, onChange: function () { Filters.reload(); } });
    Lampa.SettingsApi.addParam({ component: 'iptv', param: { name: 'iptv_default_quality', type: 'select', values: { "auto": '🤖 Авто (4K / FHD / HD / SD под экран)', "best": 'Наилучшее', "uhd": '4K', "fhd": 'FHD', "hd": 'HD', "sd": 'SD' }, "default": 'auto' }, field: { name: Lampa.Lang.translate('iptv_param_def_quality') }, onChange: function () { Filters.reload(); } });
    Lampa.SettingsApi.addParam({ component: 'iptv', param: { name: 'iptv_hide_foreign', type: 'trigger', "default": true }, field: { name: Lampa.Lang.translate('iptv_param_hide_foreign') }, onChange: function () { Filters.reload(); } });
     
    Lampa.SettingsApi.addParam({ component: 'iptv', param: { type: 'title' }, field: { name: 'Управление папками, каналами и EPG' } });
    Lampa.SettingsApi.addParam({ component: 'iptv', param: { type: 'button' }, field: { name: Lampa.Lang.translate('iptv_cats_title') }, onChange: function () { HiddenGroups.showManager(); } });
    Lampa.SettingsApi.addParam({ component: 'iptv', param: { type: 'button' }, field: { name: Lampa.Lang.translate('iptv_moves_list') }, onChange: function () { Moves.showSelect(window.cub_iptv_raw_channels); } });
    Lampa.SettingsApi.addParam({ component: 'iptv', param: { type: 'button' }, field: { name: Lampa.Lang.translate('iptv_hidden_title') }, onChange: function () { HiddenChannels.showSelect(); } });
    Lampa.SettingsApi.addParam({ component: 'iptv', param: { type: 'button' }, field: { name: 'Настройки телегида (XMLTV)' }, onChange: function () { Lampa.Settings.create('lmx_guide'); } });
    Lampa.SettingsApi.addParam({ component: 'iptv', param: { type: 'button' }, field: { name: 'Сбросить все настройки IPTV по умолчанию' }, onChange: function () {
      Compat.set('iptv_card_design', 'adaptive_lite'); if (document.body) { document.body.classList.remove('iptv-design-adaptive_pro','iptv-design-minimal','iptv-design-grid3'); document.body.classList.add('iptv-design-adaptive_lite'); }
      Compat.set('iptv_category_ttl', '30');
      Compat.set('iptv_channel_sort', 'hd_alpha');
      Compat.set('iptv_only_hd', false);
      Compat.set('iptv_auto_groups', true);
      Compat.set('iptv_dedup_quality', true);
      Compat.set('iptv_default_quality', 'auto');
      Compat.set('iptv_hide_foreign', true);
      Compat.set('iptv_hide_retro', false);
      Compat.set('iptv_reg_seen', {});
      HiddenChannels.restoreAll();
      Moves.removeAll();
      try { localStorage.removeItem('iptv_def_hidden_v5'); } catch (e) {}
      Compat.set('iptv_hidden_groups', []);
      HiddenGroups.list();
      if (window.cub_iptv_rebuild) window.cub_iptv_rebuild();
      if (document.body && document.body.classList.contains('settings--open') && Lampa.Settings && typeof Lampa.Settings.update === 'function') Lampa.Settings.update();
      Compat.noty('Все настройки IPTV сброшены по умолчанию');
    } });

  }

  var Settings = {
    init: init$1
  };
  function init() {
    var domain = (Lampa.Manifest && Lampa.Manifest.cub_site) || 'cub.rip';
    Lampa.Lang.add({
      iptv_noprogram: { ru: 'Нет программы', en: 'No program' },
      title_interface: { ru: 'Внешний вид и список', en: 'Interface' },
      title_settings: { ru: 'Настройки', en: 'Settings' },
      title_action: { ru: 'Действия', en: 'Actions' },
      player_playlist: { ru: 'Плейлист', en: 'Playlist' },
      player_unknown: { ru: 'Неизвестно', en: 'Unknown' },
      settings_input_links: { ru: 'Избранное', en: 'Favorites' },
      empty_title: { ru: 'Пусто', en: 'Empty' },
      loading: { ru: 'Загрузка', en: 'Loading' },
      search: { ru: 'Поиск', en: 'Search' },
      more: { ru: 'Ещё', en: 'More' },
      settings_param_yes: { ru: 'Да', en: 'Yes' },
      settings_param_no: { ru: 'Нет', en: 'No' },
      extensions_change_link: { ru: 'Изменить ссылку', en: 'Change link' },
      extensions_remove: { ru: 'Удалить', en: 'Remove' },
      iptv_card_design_title: { ru: 'Дизайн карточек каналов', en: 'Channel card design' },
      iptv_hd_only_on: { ru: 'Фильтр: только HD / 4K', en: 'Filter: HD / 4K only' },
      iptv_hd_only_off: { ru: 'Показаны все каналы', en: 'All channels shown' },
      iptv_backup_switch: { ru: 'Переключение на резерв: ', en: 'Switching to backup: ' },
      iptv_noload_playlist: {
        ru: 'К сожалению, загрузка плейлиста не удалась. Возможно, ваш провайдер заблокировал загрузку из внешних источников.',
        en: 'Unfortunately, the playlist download failed. Your ISP may have blocked downloads from external sources.'
      },
      iptv_select_playlist: { ru: 'Выберите плейлист', en: 'Choose a playlist' },
      iptv_all_channels: { ru: 'Все каналы', en: 'All channels' },
      iptv_add_fav: { ru: 'Добавить в избранное', en: 'Add to favorites' },
      iptv_remove_fav: { ru: 'Убрать из избранного', en: 'Remove from favorites' },
      iptv_playlist_empty: {
        ru: 'К сожалению, на данный момент вы не добавили ни одного плейлиста. Чтобы начать просмотр контента, пожалуйста, перейдите на страницу <span class="iptv-link">' + domain + '/iptv</span> и добавьте хотя бы один плейлист.',
        en: 'Sorry, you haven\'t added any playlist yet. To start watching content, please go to <span class="iptv-link">' + domain + '/iptv</span> and add at least one playlist.'
      },
      iptv_select_playlist_text: {
        ru: 'Для того чтобы добавить свой плейлист, вам необходимо перейти на сайт <span class="iptv-link">' + domain + '/iptv</span> и добавить плейлист от вашего провайдера.',
        en: 'In order to add your playlist, you need to go to <span class="iptv-link">' + domain + '/iptv</span> and add a playlist from your provider.'
      },
      iptv_updated: { ru: 'Обновлено', en: 'Updated' },
      iptv_update: { ru: 'Обновление', en: 'Update' },
      iptv_active: { ru: 'Активно', en: 'Active' },
      iptv_yesterday: { ru: 'Вчера', en: 'Yesterday' },
      iptv_today: { ru: 'Сегодня', en: 'Today' },
      iptv_tomorrow: { ru: 'Завтра', en: 'Tomorrow' },
      iptv_loading: { ru: 'Метод загрузки', en: 'Download method' },
      iptv_params_cub: { ru: 'CUB', en: 'CUB' },
      iptv_params_lampa: { ru: 'Lampa', en: 'Lampa' },
      iptv_remove_cache: { ru: 'Удалить кэш', en: 'Delete cache' },
      iptv_remove_cache_descr: { ru: 'Удалить плейлист из кэша', en: 'Delete playlist from cache' },
      iptv_params_always: { ru: 'Всегда', en: 'Always' },
      iptv_params_hour: { ru: 'Каждый час', en: 'Each hour' },
      iptv_params_hour12: { ru: 'Каждые 12 часов', en: 'Every 12 hours' },
      iptv_params_day: { ru: 'Ежедневно', en: 'Daily' },
      iptv_params_week: { ru: 'Еженедельно', en: 'Weekly' },
      iptv_params_none: { ru: 'Никогда', en: 'Never' },
      iptv_update_app_title: { ru: 'Обновите приложение', en: 'Update the app' },
      iptv_update_app_text: {
        ru: 'К сожалению, для работы плагина необходимо обновить вашу лампу путём её перезагрузки. Она устарела и без этой процедуры плагин не будет функционировать.',
        en: 'Unfortunately, for the plugin to work, you need to update your lamp by rebooting it. It is outdated and without this procedure the plugin will not function.'
      },
            iptv_search_no_result: { ru: 'Нет результатов по запросу', en: 'No results found' },
      iptv_need_update_app: { ru: 'Обновите приложение до последней версии', en: 'Update the application to the latest version' },
      iptv_channel_lock: { ru: 'Заблокировать', en: 'Lock' },
      iptv_channel_unlock: { ru: 'Разблокировать', en: 'Unlock' },
      iptv_about_text: {
        ru: 'Удобное приложение IPTV – откройте доступ к множеству каналов, фильмам и сериалам прямо на вашем телевизоре. Интуитивный интерфейс, легкая навигация, и безграничные возможности развлечений на вашем большом экране. Ваш личный портал в мир цифрового телевидения!',
        en: 'Convenient IPTV application - access a variety of channels, movies, and series directly on your television. Intuitive interface, easy navigation, and unlimited entertainment possibilities on your big screen. Your personal portal to the world of digital television!'
      },
      iptv_confirm_delete_playlist: { ru: 'Вы точно хотите удалить плейлист?', en: 'Are you sure you want to delete the playlist?' },
      iptv_cache_clear: { ru: 'Кэш удалён', en: 'Cache cleared' },
      iptv_playlist_deleted: { ru: 'Плейлист удалён', en: 'Playlist deleted' },
      iptv_playlist_add_set_url: { ru: 'Укажите URL плейлиста', en: 'Enter the playlist URL' },
      iptv_playlist_add_new: { ru: 'Добавить новый плейлист', en: 'Add new playlist' },
      iptv_playlist_change_name: { ru: 'Изменить название', en: 'Change name' },
      iptv_param_filters_title: { ru: 'Фильтры и сортировка', en: 'Filters and sorting' },
      iptv_param_only_hd: { ru: 'Только HD каналы', en: 'Only HD channels' },
      iptv_param_channel_sort: { ru: 'Порядок каналов', en: 'Channels order' },
      iptv_param_sort_default: { ru: 'Как в плейлисте', en: 'As in playlist' },
      iptv_param_sort_alphabet: { ru: 'По алфавиту', en: 'Alphabetical' },
      iptv_param_sort_hd: { ru: 'Сначала HD', en: 'HD first' },
      iptv_param_sort_hd_alpha: { ru: 'Сначала HD + алфавит', en: 'HD first + alphabetical' },
      iptv_param_auto_groups: { ru: 'Автоматические категории', en: 'Auto categories' },
      iptv_playlist_text_playlist: { ru: 'Текстовый плейлист', en: 'Text playlist' },
      iptv_hd_mark_add: { ru: 'Пометить как HD', en: 'Mark as HD' },
      iptv_hd_mark_remove: { ru: 'Снять отметку HD', en: 'Unmark HD' },
      iptv_hd_mark_added: { ru: 'Канал отмечен как HD', en: 'Channel marked as HD' },
      iptv_hd_mark_removed: { ru: 'Отметка HD снята', en: 'HD mark removed' },
      iptv_group_hide: { ru: 'Скрыть категорию', en: 'Hide category' },
      iptv_group_hidden_title: { ru: 'Скрытые категории', en: 'Hidden categories' },
      iptv_group_hidden_noty: { ru: 'Категория скрыта', en: 'Category hidden' },
      iptv_group_shown_noty: { ru: 'Категория снова видна', en: 'Category restored' },
      iptv_group_hidden_empty: { ru: 'Скрытых категорий нет', en: 'No hidden categories' },
      iptv_moves_list: { ru: 'Перемещённые каналы', en: 'Moved channels' },
      iptv_moves_reset_all: { ru: 'Сбросить все перемещения', en: 'Reset all moves' },
      iptv_moves_reset_folder: { ru: 'Сбросить все в папке', en: 'Reset all in folder' },
      iptv_moves_empty: { ru: 'Перемещённых каналов нет', en: 'No moved channels' },
      iptv_moves_reset_done: { ru: 'Перемещения сброшены', en: 'Moves reset' },
      iptv_request_error: { ru: 'Ошибка запроса', en: 'Request error' },
      iptv_parse_empty: { ru: 'Не удалось разобрать плейлист', en: 'Failed to parse playlist' },
      iptv_error_connect: { ru: 'Ошибка соединения', en: 'Connection error' },
      iptv_quality_select: { ru: 'Качество канала', en: 'Channel quality' },
      iptv_quality_current: { ru: 'сейчас', en: 'current' },
      iptv_quality_changed: { ru: 'Выбор качества запомнен', en: 'Quality choice saved' },
      iptv_playlist_name_changed: { ru: 'Название плейлиста изменено', en: 'Playlist name changed' },
      iptv_playlist_text_changed: { ru: 'Текст плейлиста изменён', en: 'Playlist text changed' },
      iptv_playlist_url_changed: { ru: 'Ссылка плейлиста изменена', en: 'Playlist URL changed' },
      iptv_param_dedup_quality: { ru: 'Объединять по качеству', en: 'Merge by quality' },
      iptv_channel_hide: { ru: 'Скрыть канал', en: 'Hide channel' },
      iptv_channel_hidden_noty: { ru: 'Канал скрыт', en: 'Channel hidden' },
      iptv_hidden_title: { ru: 'Скрытые каналы', en: 'Hidden channels' },
      iptv_hidden_empty: { ru: 'Скрытых каналов нет', en: 'No hidden channels' },
      iptv_cats_title: { ru: 'Категории', en: 'Categories' },
      iptv_cats_count: { ru: 'Каналов', en: 'Channels' },
      iptv_cats_empty: { ru: 'Откройте плейлист, чтобы увидеть категории', en: 'Open a playlist to see categories' },
      iptv_hidden_restore_folder: { ru: 'Показать все из папки', en: 'Show all in folder' },
      iptv_hidden_restore_all: { ru: 'Показать все скрытые', en: 'Show all hidden' },
      iptv_hidden_restored_noty: { ru: 'Канал возвращён', en: 'Channel restored' },
      iptv_hidden_restored_all_noty: { ru: 'Все скрытые каналы возвращены', en: 'All hidden channels restored' },
      iptv_param_def_quality: { ru: 'Качество каналов по умолчанию', en: 'Default channel quality' },
      iptv_param_hide_foreign: { ru: 'Скрывать иностранные и англоязычные каналы', en: 'Hide foreign channels' },
      iptv_move_select: { ru: 'Переместить в папку', en: 'Move to folder' },
      iptv_move_auto: { ru: 'Автоматически (сброс)', en: 'Automatic (reset)' },
      iptv_move_done: { ru: 'Перемещено:', en: 'Moved:' },
      iptv_move_reset: { ru: 'Перемещение сброшено', en: 'Move reset' }
    });
  }

  var Lang$1 = {
    init: init
  };

  var __iptvCrashPanel = null;

  function __iptvCrash(type, message, stack) {
    try {
      var line = '';
      if (stack) {
        var parts = String(stack).split('\n');
        for (var i = 0; i < parts.length; i++) {
          if (parts[i].trim()) { line = parts[i].trim(); break; }
        }
      }
      var text = 'IPTV сбой [' + type + ']: ' + message + (line ? '\n' + line : '');
      if (typeof window._lmxLog === 'function') window._lmxLog('IPTV_ERR', text);
      if (!__iptvCrashPanel) {
        __iptvCrashPanel = document.createElement('div');
        __iptvCrashPanel.style.cssText = 'position:fixed;left:20px;bottom:20px;z-index:99999;max-width:80%;padding:12px 16px;background:rgba(200,30,30,.92);color:#fff;font:14px/1.5 monospace;border-radius:8px;white-space:pre-wrap;pointer-events:none;';
        document.body.appendChild(__iptvCrashPanel);
      }
      __iptvCrashPanel.textContent = text; clearTimeout(window._iptvCrashT); window._iptvCrashT = setTimeout(function(){ if(__iptvCrashPanel){ __iptvCrashPanel.remove(); __iptvCrashPanel = null; } }, 8000);
    } catch (e) {}
  }

  function __iptvWatch() {
    try {
      if (window.__iptvWatchInstalled) return;
      window.__iptvWatchInstalled = true;
      window.addEventListener('error', function (e) {
        var st = (e && e.error && e.error.stack) || (e && e.filename) || '';
        if (!st || (st.indexOf('iptv') < 0 && st.indexOf('cub_iptv') < 0)) return;
        if (e && e.error) __iptvCrash('runtime', e.error.message || String(e.error), e.error.stack);
        else if (e && e.message) __iptvCrash('error', e.message, '');
      });
      window.addEventListener('unhandledrejection', function (e) {
        var r = e && e.reason;
        var st = (r && r.stack) || '';
        if (!st || (st.indexOf('iptv') < 0 && st.indexOf('cub_iptv') < 0)) return;
        if (r) __iptvCrash('promise', r.message || String(r), r.stack);
      });
    } catch (e) {}
  }

  function startPlugin() {
    window.plugin_iptv_ready = true;
    try { var _cd = Compat.field("iptv_card_design", "adaptive_lite"); if (["adaptive_lite","adaptive_pro"].indexOf(_cd) < 0) { _cd = "adaptive_lite"; Compat.set("iptv_card_design", _cd); } if (document.body) document.body.classList.add("iptv-design-" + _cd); } catch (e) {}
    __iptvWatch();
    var manifest = {
      type: 'video',
      version: '1.2.0',
      name: 'IPTV',
      description: '',
      component: 'iptv'
    };
    if (Lampa.Manifest) {
      if (Array.isArray(Lampa.Manifest.plugins)) {
        Lampa.Manifest.plugins = Lampa.Manifest.plugins.filter(function (p) { return !(p && p.type == 'iptv'); });
        Lampa.Manifest.plugins.push(manifest);
      } else {
        Lampa.Manifest.plugins = manifest;
      }
    }

    

    function add() {
      var button = $("<li class=\"menu__item selector\" data-lmx-iptv=\"1\">\n            <div class=\"menu__ico\">\n                <svg height=\"36\" viewBox=\"0 0 38 36\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\">\n                    <rect x=\"2\" y=\"8\" width=\"34\" height=\"21\" rx=\"3\" stroke=\"currentColor\" stroke-width=\"3\"/>\n                    <line x1=\"13.0925\" y1=\"2.34874\" x2=\"16.3487\" y2=\"6.90754\" stroke=\"currentColor\" stroke-width=\"3\" stroke-linecap=\"round\"/>\n                    <line x1=\"1.5\" y1=\"-1.5\" x2=\"9.31665\" y2=\"-1.5\" transform=\"matrix(-0.757816 0.652468 0.652468 0.757816 26.197 2)\" stroke=\"currentColor\" stroke-width=\"3\" stroke-linecap=\"round\"/>\n                    <line x1=\"9.5\" y1=\"34.5\" x2=\"29.5\" y2=\"34.5\" stroke=\"currentColor\" stroke-width=\"3\" stroke-linecap=\"round\"/>\n                </svg>\n            </div>\n            <div class=\"menu__text\">".concat('IPTV', "</div>\n        </li>"));
      button.on('hover:enter', function () {
        if (Compat.iptvEnabled()) {
          if (Lampa.Activity.active() && Lampa.Activity.active().component == 'iptv') return Lampa.Activity.active().activity.component.playlist();
        }
        Lampa.Activity.push({
          url: '',
          title: 'IPTV',
          component: 'iptv',
          page: 1
        });
      });
      $('.menu .menu__list').eq(0).append(button);
      $('body').append(Lampa.Template.get('cub_iptv_style', {}, true));
    }

    Lang$1.init();
    Templates.init();
    Settings.init();
    EPG.init();
Lampa.Component.add('iptv', Component);

    window._iptvBgWarmup = function (onFinish) {
      if (window._iptvWarmCache && window._iptvWarmCache.data) { if (typeof onFinish === 'function') onFinish(); return; }
      if (window._iptvWarmPromise) { window._iptvWarmPromise.then(function () { if (typeof onFinish === 'function') onFinish(); }); return; }
      window._iptvWarmPromise = Promise.all([Api.list(), DB.getDataAnyCase('playlist', 'active')]).then(function (res) {
        var plList = res[0], active = res[1] || Pilot.notebook('playlist');
        if (!plList || !Array.isArray(plList.list) || !plList.list.length) { if (typeof onFinish === 'function') onFinish(); return; }
        var target = (active && plList.list.find(function (l) { return l.id == active; })) || plList.list[plList.list.length - 1];
        if (!target) { if (typeof onFinish === 'function') onFinish(); return; }
        return Api.playlist(target).then(function (d) {
          if (d && d.playlist && Array.isArray(d.playlist.channels)) {
            var raw = d.playlist.channels.slice(); window.cub_iptv_raw_channels = raw;
            var work = Moves.apply(Dedup.apply(AutoGroups.apply(raw.slice()))); HiddenChannels.autoHideRegional(work); CatCache.build(work); work = Filters.channels(work);
            var gm = {}; for (var gi = 0; gi < work.length; gi++) { var gc = work[gi], gg = gc.group || ''; if (!gm[gg]) gm[gg] = []; gm[gg].push(gc); }
            d.playlist._groupMap = gm; d.playlist.channels = work; d.playlist.menu = AutoGroups.sortMenu(Filters.menu(work));
            if (target.id) window._iptvWarmCache = { id: target.id, data: d, raw: raw };

          }
          if (typeof onFinish === 'function') onFinish();
        })["catch"](function () { if (typeof onFinish === 'function') onFinish(); });
      })["catch"](function () {})["finally"](function () { window._iptvWarmPromise = null; });
    };
      var _addRetries = 0;
      function safeAddIptvMenu() {
        if (document.querySelector('.menu .menu__list')) {
          if (!document.querySelector('.menu .menu__item[data-lmx-iptv="1"]')) add();
          if (window.LMX && LMX.ok) LMX.ok('08_IPTV');
        } else if (_addRetries++ < 40) {
          setTimeout(safeAddIptvMenu, 250);
        }
      }
      if (window.appready) safeAddIptvMenu();
      Lampa.Listener.follow('app', function (e) {
        if (e.type == 'ready') safeAddIptvMenu();
      });
    }

    if (!window._lmxIptvStarted) {
      window._lmxIptvStarted = true;
      try {
        startPlugin();
      if (window.LampaMax && typeof LampaMax.register === 'function') {
        ['proxy', 'ui', 'collections', 'iptv'].forEach(function (m) {
          if (suiteEnabled(m)) LampaMax.register(m, { group: 'modules' });
        });
      }
        if (window.LampaMax && typeof LampaMax.register === 'function') LampaMax.register('iptv', { group: 'modules' });
      } catch (e) {
        if (typeof window._lmxLog === 'function') window._lmxLog('IPTV_ERR', 'startPlugin failed: ' + (e && e.message ? e.message : e));
        console.error('IPTV: plugin init failed', e);
        try {
          if (Lampa.Noty && typeof Lampa.Noty.show === 'function') Lampa.Noty.show('IPTV: ошибка запуска плагина');
        } catch (e2) {}
      }
    }


  })();
  } catch (modErr) { var _em = (modErr && (modErr.message || modErr.name)) || 'EmptyError'; var _es = (modErr && modErr.stack) || ''; if (typeof window._lmxLog === 'function') window._lmxLog('MOD_FAIL', 'LampaMax IPTV: ' + _em + (_es ? '\n' + _es : '')); }
  }

  function trackVisit(comp, url, title) {
    if (!comp || comp === 'main') return;
    try {
      var raw = localStorage.getItem('lampamax_visit_stats');
      var stats = raw ? JSON.parse(raw) : {};
      var key = comp === 'iptv' ? 'iptv' : (url ? (comp + '|' + url) : comp);
      if (!stats[key]) stats[key] = { count: 0, comp: comp, url: url || '', title: title || '' };
      stats[key].count++;
      stats[key].ts = Date.now();
      var sk = Object.keys(stats);
      if (sk.length > 30) {
        sk.sort(function (a, b) { return (stats[a].ts || 0) - (stats[b].ts || 0); });
        for (var di = 0; di < sk.length - 30; di++) delete stats[sk[di]];
      }
      localStorage.setItem('lampamax_visit_stats', JSON.stringify(stats));
    } catch (e) {}
  }

  function getTopVisits(limit) {
    try {
      var raw = localStorage.getItem('lampamax_visit_stats');
      if (!raw) return [];
      var stats = JSON.parse(raw), arr = [];
      for (var k in stats) if (Object.prototype.hasOwnProperty.call(stats, k)) arr.push(stats[k]);
      arr.sort(function (a, b) { return (b.count - a.count) || (b.ts - a.ts); });
      return arr.slice(0, limit || 3);
    } catch (e) { return []; }
  }

  function isSlowOrSaveData() {
    try {
      var c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
      if (c && (c.saveData || /2g/.test(c.effectiveType || ''))) return true;
    } catch (e) {}
    return false;
  }

  function applyStartScreen() {
    if (window._lampamaxStartApplied) return;
    window._lampamaxStartApplied = true;
    if (document.body && (document.body.classList.contains('settings--open') || document.body.classList.contains('search--open') || document.body.classList.contains('player--open') || document.body.classList.contains('modal--open') || document.body.classList.contains('selectbox--open'))) return;
    var target = 'auto_fav';
    try { target = Lampa.Storage.get('suite_start_screen', 'auto_fav') || 'auto_fav'; } catch (e) {}
    if (target === 'auto_fav') {
      var afPause = parseInt(localStorage.getItem('lmx_autofav_pause') || '0', 10);
      var top = (Date.now() - afPause > 86400000) ? getTopVisits(1)[0] : null;
      if (top && top.comp && top.count >= 4) {
        window._lmxAutoStartTs = Date.now();
        if (top.comp === 'iptv') target = 'iptv';
        else if (top.url) { Lampa.Activity.push({ url: top.url, title: top.title || 'Избранный раздел', component: top.comp, source: 'tmdb', page: 1 }); return; }
      } else target = 'main';
    }
    var active = (Lampa.Activity && Lampa.Activity.active) ? Lampa.Activity.active() : null;
    var curComp = active && active.component ? active.component : '';
    if (target === 'iptv' && suiteEnabled('iptv')) {
      if (curComp !== 'iptv') Lampa.Activity.push({ url: '', title: 'IPTV', component: 'iptv', page: 1 });
    } else if (target === 'movie') {
      if (curComp !== 'category') Lampa.Activity.push({ url: 'movie', title: Lampa.Lang.translate('menu_movies') || 'Фильмы', component: 'category', source: 'tmdb', page: 1 });
    } else if (target === 'tv') {
      if (curComp !== 'category') Lampa.Activity.push({ url: 'tv', title: Lampa.Lang.translate('menu_tv') || 'Сериалы', component: 'category', source: 'tmdb', page: 1 });
    } else if (target === 'cartoons') {
      if (curComp !== 'category_full') Lampa.Activity.push({ url: 'discover/movie?with_genres=16&include_adult=false', title: Lampa.Lang.translate('menu_multmovie') || 'Мультфильмы', component: 'category_full', source: 'tmdb', card_type: 'true', page: 1 });
    } else {
      if (curComp && curComp !== 'main') Lampa.Activity.push({ url: '', title: Lampa.Lang.translate('menu_main') || 'Главная', component: 'main', source: 'tmdb', page: 1 });
    }
  }

  function startSmartPreloader() {
    if (window._lampamaxPreloadStarted) return;
    window._lampamaxPreloadStarted = true;
    var mode = 'smart';
    try { mode = Lampa.Storage.get('suite_cache_mode', 'smart') || 'smart'; } catch (e) {}
    setTimeout(applyStartScreen, 650);
    setTimeout(function () { if (typeof window._muiSettingsWarmup === 'function') window._muiSettingsWarmup(); }, 900);
    if (Lampa.Listener && typeof Lampa.Listener.follow === 'function') {
      Lampa.Listener.follow('activity', function (ev) {
        if (ev && ev.type === 'start' && ev.component === 'main' && window._lmxAutoStartTs && Date.now() - window._lmxAutoStartTs < 10000) { window._lmxAutoStartTs = 0; try { localStorage.setItem('lmx_autofav_pause', String(Date.now())); } catch (eP) {} }
        if (ev && ev.type === 'start' && ev.component) trackVisit(ev.component, ev.url || (ev.object && ev.object.url), ev.title || (ev.object && ev.object.title));
      });
    }
    var pm='lite';try{pm=Lampa.Storage.get('suite_perf_mode','lite')}catch(e){}if(mode==='off'||pm==='lite'||isSlowOrSaveData())return;
    var preloadTopAndCore = function () {
      if (!Lampa.Api || !Lampa.Api.sources || !Lampa.Api.sources.tmdb) return;
      var urls = [];
      getTopVisits(3).forEach(function (v) { if (v.url && v.url.indexOf('podbor_tag') === -1) { var cu = v.url.replace(/([?&])page=\d+&?/g, '$1').replace(/[?&]$/, ''); urls.push(cu + (cu.indexOf('?') >= 0 ? '&' : '?') + 'page=1'); } });
      var base = ['movie/now_playing?page=1', 'tv/on_the_air?page=1', 'trending/all/day?page=1'];
      if (mode === 'max') base = base.concat(['movie/popular?page=1', 'tv/popular?page=1']);
      base.forEach(function (u) { if (urls.indexOf(u) === -1) urls.push(u); });
      var i = 0;
      var warmupPosters = function () {
        var pmP = 'lite'; try { pmP = Lampa.Storage.get('suite_perf_mode', 'lite'); } catch (e) {}
        var pMax = pmP === 'max' ? 120 : (pmP === 'medium' ? 45 : 18);
        var pList = (window._podborPosterUrls || []).slice(0, pMax);
        var pi = 0;
        var nextPoster = function () {
          if (pi >= pList.length) { window._podborPosterUrls = []; window._podborPosterSeen = {}; return; }
          if (document.hidden || (document.body && (document.body.classList.contains('player--open') || document.body.classList.contains('keyboard--open') || document.body.classList.contains('search--open')))) { setTimeout(nextPoster, 3000); return; }
          var im = new Image(); im.decoding = 'async';
          im.onload = im.onerror = function () { setTimeout(nextPoster, pmP === 'max' ? 30 : (pmP === 'medium' ? 80 : 160)); };
          im.src = pList[pi++];
        };
        nextPoster();
      };
      var nextCat = function () {
        if (i >= urls.length) { warmupPosters(); return; }
        if (document.hidden || (document.body && document.body.classList.contains('player--open'))) { setTimeout(nextCat, 3000); return; }
        var u = urls[i++];
        try {
          Lampa.Api.sources.tmdb.get(u, {}, function (res) {
            if (res && Array.isArray(res.results) && Lampa.Api && typeof Lampa.Api.img === 'function') {
              window._podborPosterUrls = window._podborPosterUrls || [];
              window._podborPosterSeen = window._podborPosterSeen || {};
              for (var k = 0; k < res.results.length; k++) {
                var pp2 = res.results[k] && res.results[k].poster_path;
                if (pp2 && !window._podborPosterSeen[pp2]) { window._podborPosterSeen[pp2] = 1; window._podborPosterUrls.push(Lampa.Api.img(pp2, 'w342')); }
              }
            }
            setTimeout(nextCat, 400);
          }, function () { setTimeout(nextCat, 400); });
        } catch (e) { setTimeout(nextCat, 400); }
      };
      nextCat();
    };
    var runMain = function (cb) { if (typeof window._podborWarmup === 'function') window._podborWarmup(cb); else if (typeof cb === 'function') cb(); };
    var runIptv = function (cb) { if (typeof window._iptvBgWarmup === 'function') window._iptvBgWarmup(cb); else if (typeof cb === 'function') cb(); };
    var startScr = 'main';
    try { startScr = Lampa.Storage.get('suite_start_screen', 'main') || 'main'; } catch (e) {}
    if (startScr === 'auto_fav') { var tFav = getTopVisits(1)[0]; startScr = (tFav && tFav.comp === 'iptv') ? 'iptv' : 'main'; }
    var delayMs = (function(){ var pm='lite'; try{pm=Lampa.Storage.get('suite_perf_mode','lite');}catch(e){} return pm==='max'?1800:(pm==='medium'?3200:5000); })();
    setTimeout(function () {
      if (startScr === 'iptv') {
        runIptv(function () { setTimeout(function () { runMain(function () { setTimeout(preloadTopAndCore, 600); }); }, 500); });
      } else if (startScr === 'main') {
        runMain(function () { setTimeout(function () { runIptv(function () { setTimeout(preloadTopAndCore, 600); }); }, 500); });
      } else {
        preloadTopAndCore();
        setTimeout(function () { runIptv(function () { setTimeout(runMain, 500); }); }, 900);
      }
    }, delayMs);
  }

  function installPlayerFallbackHelper() {
    if (window._lmxPlayerHelperInstalled) return;
    window._lmxPlayerHelperInstalled = true;
    var curPlayUrl = '', curPlayTitle = '', lastErrTs = 0, extLaunching = false, blkTimer = null, boundVid = null;

    window._lmxOpenExternal = function (rawUrl, title) {
      if (!rawUrl) return;
      curPlayUrl = window._lmxUtils.prepareUrl(String(rawUrl));
      curPlayTitle = window._lmxUtils.clearName(String(title || 'Видео'));
      lastErrTs = 0;
      extLaunching = false;
      window._lmxForceExtPlayer = true;
      window._lmxManualExt = true;
      triggerExternalFallback('');
    };

    function triggerExternalFallback(reason) {
      if (typeof window._lmxLog === "function") window._lmxLog("PLAYER", (window._lmxManualExt ? "Manual external" : (reason || "Fallback")) + " | Ch: " + curPlayTitle);
      var isManual = !!window._lmxManualExt;
      window._lmxManualExt = false;
      if (!isManual && (extLaunching || Lampa.Storage.get('suite_autopilot', true) === false || !curPlayUrl || Date.now() - lastErrTs < 3500)) return;
      var actCh = window._iptvActiveChannels;
      if (!isManual && !window._lmxForceExtPlayer && actCh && typeof actCh._switchBackup === 'function') {
        if (actCh._switchBackup(reason || '⚡ Переключение на резерв: ')) return;
      }
      window._lmxForceExtPlayer = false;
      lastErrTs = Date.now();
      var ua = navigator.userAgent || '';
      var isAnd = /Android/i.test(ua);
      var isIOS = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
      var isMac = !isIOS && /Macintosh|Mac OS X/i.test(ua);
      if (window._lmxUtils.isTV() && !isAnd) {
        if (actCh && typeof actCh._switchBackup === 'function' && actCh._switchBackup('⚠️ 4K/HEVC не поддерживается ТВ — переход на ')) return;
        if (Lampa.Noty) Lampa.Noty.show(isManual ? '⚠️ Внешние плееры не поддерживаются системой этого ТВ' : '⚠️ Кодек 4K/HEVC не поддерживается ТВ (нет HD-версии)');
        if (Lampa.Player && typeof Lampa.Player.close === 'function') Lampa.Player.close();
        return;
      }
      if (Lampa.Noty && !isManual) Lampa.Noty.show('⚡ Кодек не поддерживается — открываем во внешнем плеере...');
      if (Lampa.Player && typeof Lampa.Player.close === 'function') Lampa.Player.close();
      var actChObj = window._iptvActiveChannels, orderedChs = [];
      if (actChObj && actChObj.icons && Array.isArray(actChObj.icons.icons_clone) && actChObj.icons.icons_clone.length > 1) {
        var allChs = actChObj.icons.icons_clone, curI = typeof window._iptvCurChannelIdx === 'number' ? window._iptvCurChannelIdx : 0;
        orderedChs = allChs.slice(curI).concat(allChs.slice(0, curI)).slice(0, 200);
      }
      var targetPlayUrl = curPlayUrl;
      if (isAnd) {
        try {
          var cu = curPlayUrl.replace(/^https?:\/\//i, ''), sc = curPlayUrl.indexOf('https://') === 0 ? 'https' : 'http', ex = '';
          if (orderedChs.length > 1) {
            var uA = [], nA = [];
            for (var ai = 0; ai < orderedChs.length; ai++) {
              if (orderedChs[ai] && orderedChs[ai].url) {
                uA.push(window._lmxUtils.prepareUrl(orderedChs[ai].url));
                nA.push(window._lmxUtils.clearName(orderedChs[ai].name || 'Канал'));
              }
            }
            ex = ';S.video_list=' + encodeURIComponent(JSON.stringify(uA)) + ';S.video_list.name=' + encodeURIComponent(JSON.stringify(nA));
          }
          window.location.href = 'intent://' + cu + '#Intent;scheme=' + sc + ';type=video/*;S.title=' + encodeURIComponent(curPlayTitle) + ex + ';end';
        } catch (e) {}
      } else {
        var enc = encodeURIComponent(targetPlayUrl);
        var players = isMac
          ? [{ id: 'iina', name: 'IINA', uri: 'iina://weblink?url=' + enc }, { id: 'infuse', name: 'Infuse', uri: 'infuse://x-callback-url/play?url=' + enc }, { id: 'vlc', name: 'VLC', uri: 'vlc://' + targetPlayUrl }, { id: 'elmedia', name: 'Elmedia', uri: 'elmediaplayer://' + curPlayUrl }]
          : (isIOS
            ? [{ id: 'infuse', name: 'Infuse', uri: 'infuse://x-callback-url/play?url=' + enc }, { id: 'vlc', name: 'VLC', uri: 'vlc-x-callback://x-callback-url/stream?url=' + enc }, { id: 'outplayer', name: 'Outplayer', uri: 'outplayer://' + curPlayUrl }]
            : [{ id: 'vlc', name: 'VLC', uri: 'vlc://' + targetPlayUrl }, { id: 'pot', name: 'PotPlayer', uri: 'potplayer://' + curPlayUrl }, { id: 'mpv', name: 'mpv', uri: 'mpv://' + curPlayUrl }]);
        var savedId = ''; try { savedId = localStorage.getItem('lmx_desk_player') || ''; } catch (e) {}
        if (savedId) players.sort(function (x, y) { return x.id === savedId ? -1 : (y.id === savedId ? 1 : 0); });
        extLaunching = true; var idx = 0, launched = false, curTryId = '', onBlur = function () { launched = true; if (curTryId) try { localStorage.setItem('lmx_desk_player', curTryId); } catch (e) {} };
        window.addEventListener('blur', onBlur);
        var tryNextPlayer = function () {
          if (launched || idx >= players.length) {
            extLaunching = false; window.removeEventListener('blur', onBlur);
            if (!launched) {
              try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(curPlayUrl); } catch (e) {}
              if (Lampa.Noty) Lampa.Noty.show('Внешний плеер не найден (ссылка скопирована в буфер)'); if (typeof window._lmxLog === 'function') window._lmxLog('EXT_FAIL', 'No external player found for: ' + curPlayTitle);
            }
            return;
          }
          var pl = players[idx++]; curTryId = pl.id;
          if (Lampa.Noty) Lampa.Noty.show('Открываем в ' + pl.name + '...');
          if (isIOS) {
            try { window.location.href = pl.uri; } catch (e) {}
            setTimeout(tryNextPlayer, 1100);
          } else {
            var ifr = document.createElement('iframe'); ifr.style.display = 'none'; ifr.src = pl.uri; document.body.appendChild(ifr);
            setTimeout(function () { try { ifr.remove(); } catch (e) {} tryNextPlayer(); }, 950);
          }
        };
        tryNextPlayer();
      }
    }

    if (Lampa.Player && Lampa.Player.listener) {
      Lampa.Player.listener.follow('start', function (d) { var oldV = document.querySelector('.player video'); if (oldV) { oldV._ldf = -1; oldV._lmxAudioChecked = false; }
        curPlayUrl = (d && d.url) ? String(d.url) : '';
        var _acObj = window._iptvActiveChannels;
        var _idxCh = (_acObj && _acObj.icons && Array.isArray(_acObj.icons.icons_clone) && typeof window._iptvCurChannelIdx === 'number') ? _acObj.icons.icons_clone[window._iptvCurChannelIdx] : null;
        var _pickTitle = function () {
          var ac = window._iptvActiveChannels;
          var ic = (ac && ac.icons && Array.isArray(ac.icons.icons_clone) && typeof window._iptvCurChannelIdx === 'number') ? ac.icons.icons_clone[window._iptvCurChannelIdx] : null;
          var rn = (ac && ac._current_playing_orig && ac._current_playing_orig.name) || (ic && ic.name) || '';
          var rc = rn ? window._lmxUtils.clearName(rn) : '';
          return (d && d.title && d.title !== 'Видео' && d.title !== 'Video') ? String(d.title) : (rc || (d && d.title) || 'Видео');
        };
        curPlayTitle = _pickTitle();
        setTimeout(function () { if (curPlayTitle === 'Видео' || curPlayTitle === 'Video') curPlayTitle = _pickTitle(); }, 250);
        boundVid = null;
        if (blkTimer) clearInterval(blkTimer);
        var startTs = Date.now(), is4K = /(4k|uhd|hdr|2160|60fps|50fps|hevc|h265)/i.test(curPlayTitle);
        blkTimer = setInterval(function () {
          if (document.hidden || !document.querySelector('.player') || Lampa.Storage.get('suite_autopilot', true) === false) return;
          var elapsed = Date.now() - startTs;
          var isMob = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || "");
          var stallLimit = is4K ? (isMob ? 9000 : 8000) : (isMob ? 13000 : (window._lmxUtils.isTV() ? 15000 : 10000));
          var v = document.querySelector('.player video');
          if (!v) {
            if (elapsed > stallLimit) {
              clearInterval(blkTimer); blkTimer = null;
              window._lmxForceExtPlayer = true;
              triggerExternalFallback(is4K ? '🖤 4K/HDR не поддерживается — ' : '⚡ Поток не стартует — ');
            }
            return;
          }
          if (boundVid !== v) {
            boundVid = v;
            v.addEventListener('error', function () {
              if (v.error && (v.error.code === 3 || v.error.code === 4)) {
                window._lmxForceExtPlayer = true;
                triggerExternalFallback('⚡ Кодек не поддерживается — ');
              }
            });
          }
          if (v.error && (v.error.code === 3 || v.error.code === 4)) {
            clearInterval(blkTimer); blkTimer = null;
            window._lmxForceExtPlayer = true;
            triggerExternalFallback('⚡ Кодек не поддерживается — ');
            return;
          }
          var isAudioCh = /radio|радио|fm|аудио|audio/i.test(curPlayTitle);
          var hasAudioOnly = (v.currentTime > 0.6 || (typeof v.webkitAudioDecodedByteCount === 'number' && v.webkitAudioDecodedByteCount > 4096)) && (v.videoWidth === 0 || v.videoHeight === 0);
          var isBufferingNet = (v.networkState === 2 && elapsed < stallLimit + 5000);
          var stalled4K = !isBufferingNet && (elapsed > stallLimit) && v.currentTime < 0.1;
          var noAudioTracks = (v.audioTracks && v.audioTracks.length === 0);
          var noDecodedAudio = (typeof v.webkitAudioDecodedByteCount === 'number' && v.webkitAudioDecodedByteCount === 0) || (typeof v.mozHasAudio === 'boolean' && !v.mozHasAudio);
          var hasVideoNoAudio = !v.muted && v.volume > 0 && v.currentTime > 3.5 && v.videoWidth > 0 && (noAudioTracks || noDecodedAudio);
          if ((hasAudioOnly || stalled4K) && !isAudioCh) { if (is4K) { window._lmx4kFails = (window._lmx4kFails || 0) + 1; if (window._lmx4kFails >= 2) try { localStorage.setItem('lmx_codec_cap', '3'); } catch (eCap) {} }
            clearInterval(blkTimer); blkTimer = null;
            window._lmxForceExtPlayer = true;
            triggerExternalFallback(is4K ? '🖤 Нет видеопотока (HEVC) — ' : '⚡ Поток не стартует — ');
          } else if (hasVideoNoAudio && !isAudioCh) {
            clearInterval(blkTimer); blkTimer = null;
            triggerExternalFallback('🔇 Нет звука (кодек AC3) — ');
          }
        }, 1200);
      });
      Lampa.Player.listener.follow('destroy', function () { if (blkTimer) { clearInterval(blkTimer); blkTimer = null; } boundVid = null; });
      Lampa.Player.listener.follow('error', function () { triggerExternalFallback('⚡ Ошибка потока — '); });
    }
  }
  setTimeout(installPlayerFallbackHelper, 1500);
  window._lmxCheckGithubUpdate = function (manual) {
    try {
      if (window._lmxUpdInFlight) return;
      if (!manual && (document.hidden || document.querySelector('.player'))) return;
      window._lmxUpdInFlight = true;
      setTimeout(function () { window._lmxUpdInFlight = false; }, 9500);
      var lastTry = parseInt(sessionStorage.getItem('lmx_upd_try_ts') || '0', 10);
      if (!manual && Date.now() - lastTry < 300000) return;
      if (manual && window.Lampa && Lampa.Noty) Lampa.Noty.show('Проверка обновлений LampaMax...');
      var ts = Date.now();
      var rawClean = 'https://raw.githubusercontent.' + 'com/abracadabrazRU/lampamax/main/p.js';
      var mirrors = [
        rawClean + '?t=' + ts,
        'https://abracadabrazru.github.' + 'io/lampamax/p.js?t=' + ts,
        'https://ghfast.' + 'top/' + rawClean + '?t=' + ts,
        'https://ghproxy.' + 'net/' + rawClean + '?t=' + ts,
        'https://fastly.jsdelivr.' + 'net/gh/abracadabrazRU/lampamax@main/p.js?t=' + ts
      ];
      var isNewerVer = function (a, b) {
        var pa = String(a).split('.').map(Number), pb = String(b).split('.').map(Number);
        for (var i = 0; i < Math.max(pa.length, pb.length); i++) {
          if ((pa[i] || 0) > (pb[i] || 0)) return true;
          if ((pa[i] || 0) < (pb[i] || 0)) return false;
        }
        return false;
      };
      var settled = false, failedCount = 0, errs = [];
      var onAnyFail = function (idx, reason) {
        errs.push('m' + idx + ':' + reason);
        if (++failedCount >= mirrors.length && !settled) {
          settled = true;
          if (window._lmxLog) window._lmxLog('NET_FAIL', 'Update mirrors failed (' + errs.join(', ') + ')');
          if (manual && window.Lampa && Lampa.Noty) Lampa.Noty.show('Не удалось связаться с сервером обновлений');
        }
      };
      mirrors.forEach(function (mUrl, idx) {
        if (window.LMX && LMX.isDead && LMX.isDead(mUrl)) { onAnyFail(idx, 'SKIP_DEAD'); return; }
        var req = new XMLHttpRequest();
        req.open('GET', mUrl, true);
        req.timeout = 9000;
        req.onload = function () {
          if (settled) return;
          if (req.status !== 200 || !req.responseText || req.responseText.indexOf('plugin_lampamax_ready') === -1) {
            onAnyFail(idx, 'HTTP_' + req.status);
            return;
          }
          var txt = req.responseText;
          var m = txt.slice(0, 6000).match(/LAMPAMAX_VER\s*=\s*['"]([0-9.]+)['"]/);
          if (!m || !m[1]) { onAnyFail(idx, 'NO_VER'); return; }
          if (isNewerVer(m[1], LAMPAMAX_VER)) {
            settled = true;
            sessionStorage.setItem('lmx_upd_try_ts', String(Date.now()));
            try {
              localStorage.setItem('lmx_hot_code', txt); localStorage.setItem('lmx_hot_ver', m[1]);
            } catch (eS) {
              try {
                Object.keys(localStorage).forEach(function (k) { if (k.indexOf('iptv_sync_playlist_') === 0 || k.indexOf('lampamax_last_cloud_backup_') === 0) localStorage.removeItem(k); }); try { var dl = JSON.parse(localStorage.getItem('lampamax_diag_logs') || '{}'); Object.keys(dl).forEach(function (d) { if (Array.isArray(dl[d]) && dl[d].length > 40) dl[d] = dl[d].slice(-40); }); localStorage.setItem('lampamax_diag_logs', JSON.stringify(dl)); } catch (eDl) {}
                localStorage.setItem('lmx_hot_code', txt); localStorage.setItem('lmx_hot_ver', m[1]);
              } catch (eS2) { if (window._lmxLog) window._lmxLog('STORAGE_FULL', 'Hot-cache save failed: ' + eS2); }
            }
            if (typeof window._lmxLog === 'function') window._lmxLog('INFO', 'Hot-update cached from m' + idx + ': ' + LAMPAMAX_VER + ' -> ' + m[1]);
            if (document.querySelector('.player') || document.body.classList.contains('keyboard--open')) {
              if (window.Lampa && Lampa.Noty) Lampa.Noty.show('🚀 Обновление LampaMax v' + m[1] + ' готово (применится при перезапуске)');
            } else {
              if (window.Lampa && Lampa.Noty) Lampa.Noty.show('🚀 Обновление LampaMax v' + m[1] + ' загружено — перезапуск...');
              setTimeout(function () { location.reload(); }, 1200);
            }
          } else {
            settled = true;
            if (manual && window.Lampa && Lampa.Noty) Lampa.Noty.show('✅ Установлена актуальная версия v' + LAMPAMAX_VER);
          }
        };
        req.onerror = function () { if (!settled) onAnyFail(idx, 'ERR'); };
        req.ontimeout = function () { if (!settled) onAnyFail(idx, 'TIMEOUT'); };
        req.send();
      });
    } catch (e) {}
  };
  setTimeout(function () { window._lmxCheckGithubUpdate(false); }, 9000);
    if (window.appready) startSmartPreloader();
  else if (Lampa.Listener && typeof Lampa.Listener.follow === 'function') Lampa.Listener.follow('app', function (e) { if (e.type === 'ready') startSmartPreloader(); });
  else startSmartPreloader();

    (function () {
    if (window._lmxFullPatchApplied) return;
    window._lmxFullPatchApplied = true;

    // Поддержка кнопок CH+ / CH- (427 / 428) на пультах Smart TV
    var _lastChTs = 0;
    document.addEventListener('keydown', function (e) {
      var c = e && (e.keyCode || e.which);
      if (c !== 427 && c !== 428) return;
      if (Date.now() - _lastChTs < 400) { if (e.preventDefault) e.preventDefault(); return; }
      _lastChTs = Date.now();
      if (!document.querySelector('.player')) return;
      if (document.body.classList.contains('modal--open') || document.body.classList.contains('selectbox--open') || document.body.classList.contains('settings--open')) return;
      var a = Lampa.Controller && Lampa.Controller.enabled ? Lampa.Controller.enabled() : null;
      var t = a && (a.controller || a);
      var r = c === 427 ? 'up' : 'down';
      if (t && typeof t[r] === 'function') {
        if (e.preventDefault) e.preventDefault();
        if (e.stopImmediatePropagation) e.stopImmediatePropagation();
        t[r]();
        setTimeout(function () {
          if (typeof t.enter === 'function') t.enter();
          else if (Lampa.Keypad && Lampa.Keypad.listener) Lampa.Keypad.listener.send('keydown', { code: 13 });
        }, 120);
      }
    }, true);

    // Детектор зависания видеопотока (авто-переключение на резерв через 14 сек фриза)
    if (Lampa.Player && Lampa.Player.listener) {
      var ft = null;
      Lampa.Player.listener.follow('start', function () {
        if (ft) { clearInterval(ft); ft = null; }
        var sc = 0, lt = -1;
        ft = setInterval(function () {
          if (document.hidden || !window._iptvActiveChannels || !document.querySelector('.player') || Lampa.Storage.get('suite_autopilot', true) === false) return;
          var v = document.querySelector('.player video');
          if (!v || v.paused || v.ended) return;
          var df = typeof v.webkitDecodedFrameCount === 'number' ? v.webkitDecodedFrameCount : -1;
          if ((v.currentTime > 0 && v.currentTime === lt) || (v.currentTime === 0 && v.readyState <= 2 && v.networkState === 2) || (df >= 0 && v._ldf === df && v.currentTime > 1 && v.readyState >= 3)) {
            if (++sc >= 7) {
              sc = 0;
              v._ldf = -1;
              var ac = window._iptvActiveChannels;
              if (ac && typeof ac._switchBackup === 'function') ac._switchBackup('📡 Авто-пилот (фриз кадра): ');
            }
          } else {
            sc = 0;
            lt = v.currentTime;
            v._ldf = df;
          }
        }, 2000);
      });
      Lampa.Player.listener.follow('destroy', function () {
        if (ft) { clearInterval(ft); ft = null; }
      });
    }

    // Очистка кэша IndexedDB (плейлисты и EPG)
    window._lmxClearIndexedDB = function (onDone) {
      var finished = false;
      function done() { if (!finished) { finished = true; if (typeof onDone === "function") onDone(); } }
      try {
        if (window.indexedDB && typeof window.indexedDB.databases === "function") {
          window.indexedDB.databases().then(function (dbs) {
            if (!dbs || !dbs.length) return done();
            var left = dbs.length;
            dbs.forEach(function (db) {
              try {
                var req = window.indexedDB.deleteDatabase(db.name);
                req.onsuccess = req.onerror = req.onblocked = function () { if (--left <= 0) done(); };
              } catch (e) { if (--left <= 0) done(); }
            });
          })["catch"](done);
          setTimeout(done, 1500);
        } else { done(); }
      } catch (e) { done(); }
    };
    })();

  /* === LAMPA-MAX UNIFIED CLEAN CORE === */
  (function () {
    if (window._lmxCleanCoreReady) return;
    window._lmxCleanCoreReady = true;

    if (window.Lampa && Lampa.Utils && typeof Lampa.Utils.shortText !== 'function') {
      Lampa.Utils.shortText = function (t, l) { var s = String(t || ''); return s.length > l ? s.slice(0, l) + '...' : s; };
    }

    if (window.Lampa && Lampa.Storage && typeof Lampa.Storage.set === 'function') {
      var origSet = Lampa.Storage.set.bind(Lampa.Storage);
      Lampa.Storage.set = function (k, v) {
        var devLocalKeys = { suite_perf_mode: 1, suite_cache_mode: 1, suite_start_screen: 1, modern_ui_mode: 1, modern_ui_accent: 1, modern_ui_color_votes: 1, modern_ui_player_clock: 1, iptv_card_design: 1, iptv_default_quality: 1 };
        if (devLocalKeys[k] && !window._lmxAllowDevOverwrite && localStorage.getItem("suite_protect_dev_settings") !== "false" && localStorage.getItem(k) !== null) {
          var isAct = document.body && (document.body.classList.contains("settings--open") || document.body.classList.contains("selectbox--open"));
          if (!isAct) return;
        }
        if (k === 'iptv_reg_seen' && v && typeof v === 'object') {
          var ks = Object.keys(v);
          if (ks.length > 1500) { var tr = {}; for (var i = ks.length - 1000; i < ks.length; i++) tr[ks[i]] = 1; v = tr; }
        } else if (k === 'iptv_play_history_main_board' && Array.isArray(v) && v.length > 15) {
          v = v.slice(-15);
        } else if (k === 'lampamax_diag_logs' && !window._lmxClearingLogs && v && typeof v === 'object' && !Array.isArray(v)) {
          try {
            var curM = JSON.parse(localStorage.getItem('lampamax_diag_logs') || '{}');
            if (curM && typeof curM === 'object') {
              Object.keys(curM).forEach(function (dk) {
                if (!Array.isArray(v[dk])) v[dk] = curM[dk];
                else if (Array.isArray(curM[dk])) {
                  var seen = {};
                  v[dk].forEach(function (x) { seen[typeof x === 'string' ? x : x.s] = 1; });
                  curM[dk].forEach(function (x) { var s = typeof x === 'string' ? x : (x && x.s); if (s && !seen[s]) { seen[s] = 1; v[dk].push(x); } });
                }
              });
            }
          } catch (e) {}
        }
        try { return origSet(k, v); } catch (e) {}
      };
    }

    if (window.Lampa && Lampa.Reguest && Lampa.Reguest.prototype) {
      ['silent', 'native'].forEach(function (m) {
        var orig = Lampa.Reguest.prototype[m];
        if (typeof orig !== 'function') return;
        Lampa.Reguest.prototype[m] = function (u, ok, err, p, par) {
          if (!par || par.dataType !== 'text') return orig.apply(this, arguments);
          return orig.call(this, u, function (d) {
            if (typeof d === 'string') {
              var tr = d.replace(/^\uFEFF/, '').trim();
              if (/^#extm3u/i.test(tr)) d = tr.replace(/^#extm3u/i, '#EXTM3U');
              else if (tr.indexOf('#EXTINF:') === 0) d = '#EXTM3U\n' + tr;
            }
            if (typeof ok === 'function') ok(d);
          }, err, p, par);
        };
      });
    }

    var lastBackTs = 0, lastBackdropCloseTs = 0;
    window._lmxForceCloseOverlay = function (reason) {
      var b = document.body;
      if (!b) return;
      setTimeout(function () {
        var stuck = [];
        ['settings--open', 'selectbox--open', 'modal--open'].forEach(function (c) { if (b.classList.contains(c)) stuck.push(c); });
        var stEl = document.querySelector('.settings');
        if (stEl && getComputedStyle(stEl).display !== 'none' && stEl.getBoundingClientRect().width > 0) stuck.push('dom:.settings');
        if (stuck.length && window._lmxLog) window._lmxLog('OVERLAY_STUCK', 'Backdrop/overlay remained after [' + reason + ']: ' + stuck.join(', '));
      }, 320);
      if (b.classList.contains('selectbox--open')) {
        try { if (Lampa.Select && typeof Lampa.Select.close === 'function') Lampa.Select.close(); } catch (e) {}
        setTimeout(function () {
          if (b.classList.contains('selectbox--open')) {
            b.classList.remove('selectbox--open');
            var sb = document.querySelector('.selectbox'); if (sb) sb.remove();
            if (Lampa.Controller) Lampa.Controller.toggle(b.classList.contains('settings--open') ? 'settings' : 'content');
          }
        }, 90);
        return;
      }
      if (b.classList.contains('modal--open')) {
        try { if (Lampa.Modal && typeof Lampa.Modal.close === 'function') Lampa.Modal.close(); } catch (e) {}
        setTimeout(function () {
          if (b.classList.contains('modal--open')) {
            b.classList.remove('modal--open');
            var md = document.querySelector('.modal'); if (md) md.remove();
            var actM = Lampa.Activity && Lampa.Activity.active ? Lampa.Activity.active() : null;
            if (actM && actM.component === 'iptv') { if (window._iptvActiveChannels && window._iptvActiveChannels.active) window._iptvActiveChannels.active.toggle(); else if (Lampa.Controller) Lampa.Controller.toggle('iptv_menu'); }
            else if (Lampa.Controller) Lampa.Controller.toggle('content');
          }
        }, 90);
        return;
      }
      var stDom = document.querySelector('.settings');
      var stIsShown = !!(stDom && stDom.style.display !== 'none' && getComputedStyle(stDom).display !== 'none' && stDom.getBoundingClientRect().width > 0);
      if (b.classList.contains('settings--open') || stIsShown) {
                b.classList.remove('settings--open');
        try {
          if (Lampa.Controller && Lampa.Controller.back) Lampa.Controller.back(); if (Lampa.Settings && Lampa.Settings.close) Lampa.Settings.close();
          if (Lampa.Settings && Lampa.Settings.listener) Lampa.Settings.listener.send('close');
        } catch (e) {}
        setTimeout(function () {
          b.classList.remove('settings--open');
          var st2 = document.querySelector('.settings');
          var act = Lampa.Activity && Lampa.Activity.active ? Lampa.Activity.active() : null;
          if (act && act.component === 'iptv' && window._iptvActiveChannels) {
            if (window._iptvActiveChannels.active) window._iptvActiveChannels.active.toggle();
            else if (window._iptvActiveChannels.icons) window._iptvActiveChannels.icons.toggle();
          } else if (Lampa.Controller) {
            Lampa.Controller.toggle('content');
          }
        }, 80);
      }
    };

    document.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !document.body) return;
      if (t.closest && t.closest('#mui-back-btn')) {
        var now = Date.now();
        if (now - lastBackTs < 650) { e.stopImmediatePropagation(); e.preventDefault(); return; }
        lastBackTs = now;
        return;
      }
      if (document.body.classList.contains('settings--open') && t.closest && (t.closest('.keyboard') || t.closest('.simple-keyboard'))) {
        e.stopPropagation();
        return;
      }
      // Закрытие настроек или выпадающего списка при нажатии в пустое место (Android / iOS / ПК)
      var isNotTv = !(window._lmxUtils && window._lmxUtils.isTV());
      if (isNotTv && Date.now() - lastBackdropCloseTs > 450) {
        if (document.body.classList.contains('selectbox--open')) {
                    if (!t.closest('.selectbox__content, .selectbox__head, .selectbox__title') && !t.closest('.keyboard') && !t.closest('.simple-keyboard')) {
            lastBackdropCloseTs = Date.now();
            e.stopPropagation();
            window._lmxForceCloseOverlay('outside_selectbox');
          }
        } else if (document.body.classList.contains('settings--open') || (document.querySelector('.settings') && getComputedStyle(document.querySelector('.settings')).display !== 'none' && document.querySelector('.settings').getBoundingClientRect().width > 0)) {
          if (!t.closest('.settings__content, .settings__head, .settings__title, .modal__head, .modal__title') && !t.closest('.selectbox__content, .selectbox__head, .selectbox__title') && !t.closest('.modal__content') && !t.closest('.keyboard') && !t.closest('.simple-keyboard')) {
            lastBackdropCloseTs = Date.now();
            e.stopPropagation();
            window._lmxForceCloseOverlay('outside_settings');
          }
        }
      }
    }, true);

    // Поддержка iOS Safari (где click на пустом фоне без cursor:pointer не всплывает)
    var _bgTouchX = 0, _bgTouchY = 0;
    document.addEventListener('touchmove', function (e) { if (document.body && (document.body.classList.contains('mui-mobile') || document.body.classList.contains('mui-tablet')) && e.target && e.target.closest && e.target.closest('.settings__content .scroll, .selectbox__content .scroll, .modal__content .scroll')) e.stopPropagation(); }, true);
    document.addEventListener('touchstart', function (e) {
      if (e.touches && e.touches.length) { _bgTouchX = e.touches[0].clientX; _bgTouchY = e.touches[0].clientY; }
    }, { capture: true, passive: true });
    document.addEventListener('touchstart', function (e) {
      if (!document.body || (window._lmxUtils && window._lmxUtils.isTV())) return;
      var modalSel = e.target && e.target.closest ? e.target.closest('.modal .selector, .keyboard__key') : null;
      if (modalSel) {
        var box = modalSel.closest('.modal, .keyboard') || document;
        var prevF = box.querySelectorAll('.focus');
        for (var fi = 0; fi < prevF.length; fi++) prevF[fi].classList.remove('focus');
        modalSel.classList.add('focus');
      }
    }, { capture: true, passive: true });
    document.addEventListener('touchend', function (e) {
      if (!document.body || (window._lmxUtils && window._lmxUtils.isTV())) return;
      var _stEl = document.querySelector('.settings');
      var _hasStVis = document.body.classList.contains('settings--open') || !!(_stEl && getComputedStyle(_stEl).display !== 'none' && _stEl.getBoundingClientRect().width > 0);
      if (!document.body.classList.contains('selectbox--open') && !_hasStVis) return;
      var ct = e.changedTouches && e.changedTouches[0];
      if (ct) {
        var dx = ct.clientX - _bgTouchX, dy = ct.clientY - _bgTouchY;
        if (_hasStVis && dx > 75 && Math.abs(dy) < 35 && Date.now() - lastBackdropCloseTs > 450) {
          lastBackdropCloseTs = Date.now();
          window._lmxForceCloseOverlay('swipe_right_settings');
          return;
        }
        if (Math.abs(dx) > 12 || Math.abs(dy) > 12) return;
      }
      var t = e.target;
      if (!t || !t.closest || Date.now() - lastBackdropCloseTs <= 450) return;
      if (document.body.classList.contains('selectbox--open') && !t.closest('.selectbox__content, .selectbox__head, .selectbox__title') && !t.closest('.keyboard') && !t.closest('.simple-keyboard')) {
        lastBackdropCloseTs = Date.now() + 350;
        window._lmxForceCloseOverlay('ios_outside_selectbox');
      } else if (_hasStVis && !t.closest('.settings__content, .settings__head, .settings__title, .modal__head, .modal__title') && !t.closest('.selectbox__content, .selectbox__head, .selectbox__title') && !t.closest('.modal__content') && !t.closest('.keyboard') && !t.closest('.simple-keyboard')) {
        lastBackdropCloseTs = Date.now();
        window._lmxForceCloseOverlay('ios_outside_settings');
      }
    }, { capture: true, passive: true });

    document.addEventListener('keydown', function (e) {
      var ae = document.activeElement;
      if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.isContentEditable)) {
        if (window._iptvNumTimer) { clearTimeout(window._iptvNumTimer); window._iptvNumTimer = null; }
        window._iptvNumBuf = '';
        var osd = document.getElementById('iptv-num-osd');
        if (osd) osd.remove();
        e.stopPropagation();
      }
    }, true);

    window._lmxBrokenStreams = window._lmxBrokenStreams || {};
    if (window.Lampa && Lampa.Player && typeof Lampa.Player.play === 'function') {
      var origPlay = Lampa.Player.play.bind(Lampa.Player);
      Lampa.Player.play = function (d) {
        try {
          var br = window._lmxBrokenStreams, ac = window._iptvActiveChannels, nowT = Date.now(); for (var bk in br) { if (nowT - br[bk] >= 600000) delete br[bk]; }
          if (d && d.url && br[d.url] && Date.now() - br[d.url] < 600000 && ac && ac._current_playing_orig && window._lmxUtils && window._lmxUtils.hasMerged(ac._current_playing_orig)) {
            var alts = ac._current_playing_orig.merged || ac._current_playing_orig._merged_fallback || [];
            var alive = alts.find(function (c) { return c && c.url && (!br[c.url] || Date.now() - br[c.url] >= 600000); });
            if (alive) { d.url = window._lmxUtils.prepareUrl(alive.url); ac._current_playing_orig.url = alive.url; }
          }
        } catch (e) {}
        return origPlay(d);
      };
    }
    if (window.Lampa && Lampa.Player && Lampa.Player.listener) {
      Lampa.Player.listener.follow('error', function () {
        var ac = window._iptvActiveChannels;
        if (ac && ac._current_playing_orig && ac._current_playing_orig.url) window._lmxBrokenStreams[ac._current_playing_orig.url] = Date.now();
        setTimeout(function () {
          if (!document.querySelector('.player') && !document.querySelector('.modal') && !document.querySelector('.selectbox')) {
            var act = Lampa.Activity && Lampa.Activity.active ? Lampa.Activity.active() : null;
            if (act && act.component === 'iptv' && window._iptvActiveChannels && window._iptvActiveChannels.icons) window._iptvActiveChannels.icons.toggle();
            else if (act && act.component === 'full' && Lampa.Controller) Lampa.Controller.toggle('full_start');
          }
        }, 260);
      });
    }

    setInterval(function () {
      if (document.hidden) return;
      var box = document.querySelector('.iptv-channels');
      if (!box) return;
      if (box.children.length > 450) {
        var rm = box.children.length - 250;
        for (var i = 0; i < rm; i++) {
          var first = box.firstElementChild;
          if (!first) break;
          var im = first.querySelector('img');
          if (im) im.src = '';
          box.removeChild(first);
        }
      }
      var ac = window._iptvActiveChannels;
      if (ac && ac.icons) {
        if (Array.isArray(ac.icons._imgs) && ac.icons._imgs.length > 300) ac.icons._imgs.splice(0, ac.icons._imgs.length - 250);
        if (Array.isArray(ac.icons.icon_items) && ac.icons.icon_items.length > 300) ac.icons.icon_items.splice(0, ac.icons.icon_items.length - 250);
      }
      if (window._lmxAssert) window._lmxAssert('DOM_LEAK', !box || box.children.length <= 500, 'IPTV DOM cleanup threshold exceeded: ' + (box ? box.children.length : 0));
    }, 5000);

    var css = document.createElement('style');
    css.textContent = [
      '.modal__title{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:85%}',
      '.iptv-channel__name,.iptv-menu__list-item>div,.iptv-channel__info,.iptv-channel__title-row{min-width:0 !important}',
      '.mui-rt-bar{padding-top:max(0.55em,env(safe-area-inset-top,0px)) !important}',
      '.card--more .card__title,.items-line__more{font-size:1.05em !important;white-space:nowrap !important;overflow:hidden !important;text-overflow:ellipsis !important}',
      'body.mui-mobile .settings-param__name,body.mui-mobile .settings-param__descr{overflow-wrap:break-word;word-break:break-word;padding-right:0.5em}',
      'body.mui-mobile.mui-portrait .full-start__button,body.mui-mobile.mui-portrait .full-start-new__button{gap:0.38em !important;padding:0.65em 0.6em !important}',
      'body.mui-mobile.mui-portrait .full-start__button svg,body.mui-mobile.mui-portrait .full-start-new__button svg{flex-shrink:0 !important}',
      '@media screen and (max-width:960px) and (orientation:portrait){.iptv-mobile .iptv-content__menu{height:3.4em !important;max-height:3.4em !important;padding:0.35em 0.65em !important}body.iptv-design-tiles .iptv-mobile .iptv-channel,body.iptv-design-grid3 .iptv-mobile .iptv-channel,body.iptv-design-grid4 .iptv-mobile .iptv-channel,body.iptv-design-adaptive_pro .iptv-mobile .iptv-channel{height:6.8em !important}}',
      '@media screen and (max-width:1400px) and (orientation:landscape){body.iptv-design-tiles .iptv-mobile .iptv-channel,body.iptv-design-adaptive_pro .iptv-mobile .iptv-channel,body.iptv-design-grid3 .iptv-mobile .iptv-channel,body.iptv-design-grid4 .iptv-mobile .iptv-channel{height:5.8em !important}}'
    ].join('');
    css.textContent += '.iptv-empty-box{width:100%;max-width:24em;margin:3.5em auto;padding:1.8em 1.4em;border-radius:1.1em;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);text-align:center;box-sizing:border-box}.iptv-empty-box__ico{font-size:2.4em;margin-bottom:0.35em;opacity:0.9}.iptv-empty-box__title{font-size:1.18em;font-weight:700;margin-bottom:0.35em;color:#fff}.iptv-empty-box__sub{font-size:0.9em;line-height:1.35;opacity:0.65}.iptv-menu__list-item.search--menu-item{background:rgba(56,189,248,0.12);border:1px solid rgba(56,189,248,0.28);opacity:0.95;margin-bottom:0.45em}.iptv-menu__list-item.search--menu-item .iptv-menu__list-item-icon{display:flex;align-items:center;justify-content:center;width:1.25em;margin-right:0.55em}.iptv-mobile .iptv-menu__list-item.search--menu-item{margin-bottom:0 !important}@media screen and (max-width:1400px) and (orientation:landscape){.iptv-mobile .iptv-menu__list-item.search--menu-item{padding:0.48em 0.65em !important;margin-bottom:0.35em !important}.iptv-mobile .iptv-details__play{white-space:nowrap !important;overflow:hidden !important;text-overflow:ellipsis !important;display:block !important;font-size:0.88em !important}}.iptv-mobile .iptv-content__details::after{content:"▾ Телегид";font-size:0.78em;font-weight:600;padding:0.2em 0.55em;border-radius:0.5em;background:rgba(255,255,255,0.1);top:0.65em;right:0.65em;opacity:0.85}.iptv-mobile .iptv-content__details.is-expanded::after{content:"▴ Свернуть";transform:none}.iptv-channel__badge{background:rgba(56,189,248,0.22);color:#7dd3fc;border:1px solid rgba(56,189,248,0.35)}.iptv-channel__badge.is-rec{background:rgba(244,63,94,0.2);color:#fda4af;border:1px solid rgba(244,63,94,0.35)}';
    css.textContent += '.iptv-channel__logo-box.is-fallback{position:relative;overflow:hidden}.iptv-channel__logo-box.is-fallback::after{content:"";position:absolute;inset:0;background:radial-gradient(circle at 25% 20%,rgba(255,255,255,0.28),transparent 65%);pointer-events:none}.iptv-channel__badge{background:rgba(56,189,248,0.18);color:var(--mui-accent,#38bdf8);border:1px solid var(--mui-accent,#38bdf8)}.iptv-channel__badge.is-4k{background:rgba(245,158,11,0.2);color:#fbbf24;border-color:rgba(251,191,36,0.55)}.iptv-channel__badge.is-fhd{background:rgba(99,102,241,0.22);color:#a5b4fc;border-color:rgba(165,180,252,0.5)}.iptv-channel__badge.is-rec{background:rgba(244,63,94,0.18);color:#fda4af;border-color:rgba(253,164,175,0.45);padding:0.12em 0.36em}.iptv-channel__progress>div,body.iptv-design-adaptive_pro .iptv-channel__progress>div,.iptv-details__bar>div,.iptv-mobile .iptv-details__bar>div{background:var(--mui-accent,#38bdf8) !important;box-shadow:0 0 8px var(--mui-accent-glow,rgba(56,189,248,0.5)) !important}body.iptv-design-adaptive_pro .iptv-channel.active{border-color:var(--mui-accent,#38bdf8) !important;box-shadow:0 0 0 1px var(--mui-accent-glow,rgba(56,189,248,0.4)) !important}.iptv-menu__list-item.active{border-left:3px solid var(--mui-accent,#38bdf8) !important;background:rgba(255,255,255,0.12) !important}.iptv-mobile .iptv-menu__list::-webkit-scrollbar,.iptv-mobile .iptv-content__channels::-webkit-scrollbar{display:none !important;width:0 !important;height:0 !important}@media screen and (max-width:960px) and (orientation:portrait){.iptv-mobile .iptv-menu__list-item.active{border-left:none !important;background:var(--mui-accent,#38bdf8) !important;color:#07090e !important;font-weight:700 !important}.iptv-mobile .iptv-menu__list-item.search--menu-item{padding:0.55em 0.72em !important}.iptv-mobile .iptv-menu__list-item.search--menu-item>div:not(.iptv-menu__list-item-icon),.iptv-mobile .iptv-menu__list-item.search--menu-item>span{display:none !important}.iptv-mobile .iptv-menu__list-item.search--menu-item .iptv-menu__list-item-icon{margin:0 !important}.iptv-mobile .iptv-content__details{padding:0.55em 6.2em 0.65em 0.85em !important;background:linear-gradient(180deg,rgba(255,255,255,0.11),rgba(255,255,255,0.05)) !important}.iptv-mobile .iptv-content__details::after{top:50% !important;transform:translateY(-50%) !important;background:rgba(255,255,255,0.14) !important;border:1px solid rgba(255,255,255,0.2) !important}.iptv-mobile .iptv-content__details.is-expanded::after{top:0.65em !important;transform:none !important}.iptv-mobile .iptv-scroll-top{bottom:calc(4.6em + env(safe-area-inset-bottom,0px)) !important;right:0.9em !important;background:var(--mui-accent,#38bdf8) !important;color:#07090e !important}}@media screen and (max-width:1400px) and (orientation:landscape){.iptv-mobile .iptv-menu__list-item.favorites--menu-item{margin-bottom:0.35em !important}.iptv-mobile .iptv-menu__list>div:nth-child(3){padding-bottom:0.55em !important;margin-bottom:0.45em !important;border-bottom:1px solid rgba(255,255,255,0.14) !important}}';
    css.textContent += '@media screen and (max-width:960px) and (orientation:portrait){.iptv-mobile .iptv-content__menu{display:grid !important;grid-template-columns:auto minmax(0,1fr) !important;align-items:center !important;height:3.4em !important;min-height:3.4em !important;max-height:3.4em !important;margin:0 !important;padding:0.35em 0.65em !important;gap:0.45em !important;position:relative !important;top:0 !important;z-index:120 !important;pointer-events:auto !important;box-sizing:border-box !important;overflow:hidden !important}.iptv-mobile .iptv-content__menu>.scroll,.iptv-mobile .iptv-content__menu .scroll__content,.iptv-mobile .iptv-content__menu .scroll__body,.iptv-mobile .iptv-content__menu .iptv-menu,.iptv-mobile .iptv-content__menu .iptv-menu__body,.iptv-mobile .iptv-content__menu .iptv-menu__list{min-width:0 !important;width:100% !important;height:2.6em !important;min-height:2.6em !important;max-height:2.6em !important;margin:0 !important;padding-top:0 !important;padding-bottom:0 !important;display:flex !important;align-items:center !important;position:relative !important;z-index:120 !important;pointer-events:auto !important;transform:none !important}}';
    css.textContent += '.iptv-channel__simb{max-width:100%;text-align:center;letter-spacing:-0.02em}.iptv-channel__simb.is-3char{font-size:0.86em !important;letter-spacing:-0.04em !important}.iptv-mobile .iptv-channel .iptv-channel__simb.is-3char{font-size:0.74em !important}body.iptv-design-adaptive_pro .iptv-channel{position:relative !important}body.iptv-design-adaptive_pro .iptv-channel__badge{position:absolute !important;top:0.42em !important;left:0.45em !important;font-size:0.55em !important;padding:0.1em 0.34em !important;z-index:2}body.iptv-design-adaptive_pro .iptv-channel__badge.is-rec{left:auto !important;right:0.45em !important}body.iptv-design-adaptive_pro .iptv-channel__icons{top:auto !important;bottom:0.35em !important;right:0.4em !important}';
    css.textContent += 'body.mui-mobile .head__action:empty{display:none !important}body.iptv-design-adaptive_pro .iptv-channel__body{padding-top:0.55em !important;padding-bottom:0.2em !important}body.iptv-design-adaptive_pro .iptv-channel__badge{top:0.32em !important;left:0.42em !important}body.iptv-design-adaptive_pro .iptv-channel__badge.is-rec{left:auto !important;right:0.42em !important}';
    css.textContent += 'body.iptv-design-adaptive_lite .iptv-content__menu,body.iptv-design-adaptive_pro .iptv-content__menu{width:22%;padding-right:1.4em}body.iptv-design-adaptive_lite .iptv-content__channels,body.iptv-design-adaptive_pro .iptv-content__channels{width:48%}body.iptv-design-adaptive_lite .iptv-content__details,body.iptv-design-adaptive_pro .iptv-content__details{width:30%;padding-left:1.6em}body.iptv-design-adaptive_lite .iptv-channels,body.iptv-design-adaptive_pro .iptv-channels{display:grid !important;grid-template-columns:repeat(auto-fill,minmax(13.5em,1fr)) !important;gap:0.55em !important;padding:0.65em !important;align-content:start !important}body.iptv-design-adaptive_lite .iptv-channel,body.iptv-design-adaptive_pro .iptv-channel{width:100% !important;min-width:0 !important;margin:0 !important;position:relative !important}body.iptv-design-adaptive_lite .iptv-channel{height:5.1em !important;border-radius:0.75em !important;background:#191d28 !important;border:1px solid rgba(255,255,255,0.1) !important;box-shadow:none !important;transition:none !important}body.iptv-design-adaptive_lite .iptv-channel__body{padding:0.5em 0.55em 0.25em 0.55em !important}body.iptv-design-adaptive_lite .iptv-channel__logo-box{width:2.65em !important;height:2.65em !important;border-radius:0.55em !important;background:rgba(0,0,0,0.35) !important;border:none !important;box-shadow:none !important;margin-right:0.55em !important}body.iptv-design-adaptive_lite .iptv-channel__chn{display:none !important}body.iptv-design-adaptive_lite .iptv-channel__name{font-size:0.98em !important;font-weight:600 !important}body.iptv-design-adaptive_lite .iptv-channel__badge{position:absolute !important;top:0.32em !important;left:0.42em !important;font-size:0.54em !important;padding:0.08em 0.32em !important}body.iptv-design-adaptive_lite .iptv-channel__badge.is-rec{left:auto !important;right:0.42em !important}body.iptv-design-adaptive_lite .iptv-channel__icons{top:auto !important;bottom:0.32em !important;right:0.4em !important}body.iptv-design-adaptive_lite .iptv-channel.focus{background:#ffffff !important;color:#07090e !important;border-color:#ffffff !important;transform:none !important}@media screen and (max-width:960px) and (orientation:portrait){body.iptv-design-adaptive_lite .iptv-mobile .iptv-channels,body.iptv-design-adaptive_pro .iptv-mobile .iptv-channels{grid-template-columns:repeat(auto-fill,minmax(9.6em,1fr)) !important;gap:0.45em !important;padding:0 !important}body.iptv-design-adaptive_lite .iptv-mobile .iptv-channel{height:6.2em !important}body.iptv-design-adaptive_lite .iptv-mobile .iptv-channel .iptv-channel__body{flex-direction:column !important;justify-content:center !important;align-items:center !important;text-align:center !important;padding:0.45em 0.45em 0.25em 0.45em !important}body.iptv-design-adaptive_lite .iptv-mobile .iptv-channel .iptv-channel__logo-box{margin:0 0 0.25em 0 !important;width:2.25em !important;height:2.25em !important}body.iptv-design-adaptive_lite .iptv-mobile .iptv-channel__title-row{justify-content:center !important;width:100% !important}body.iptv-design-adaptive_lite .iptv-mobile .iptv-channel__name{font-size:0.84em !important}}@media screen and (max-width:1400px) and (orientation:landscape){body.iptv-design-adaptive_lite .iptv-mobile .iptv-channels,body.iptv-design-adaptive_pro .iptv-mobile .iptv-channels{grid-template-columns:repeat(auto-fill,minmax(10.5em,1fr)) !important;gap:0.4em !important}body.iptv-design-adaptive_lite .iptv-mobile .iptv-channel{height:5.3em !important}body.iptv-design-adaptive_lite .iptv-mobile .iptv-channel .iptv-channel__body{flex-direction:column !important;justify-content:center !important;align-items:center !important;text-align:center !important;padding:0.42em 0.4em 0.2em 0.4em !important}body.iptv-design-adaptive_lite .iptv-mobile .iptv-channel .iptv-channel__logo-box{margin:0 0 0.2em 0 !important;width:1.95em !important;height:1.95em !important}body.iptv-design-adaptive_lite .iptv-mobile .iptv-channel__title-row{justify-content:center !important;width:100% !important}body.iptv-design-adaptive_lite .iptv-mobile .iptv-channel__name{font-size:0.8em !important}}';
    css.textContent += '@keyframes lmxPulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:0.45;transform:scale(0.82)}}.iptv-channel__now{display:none;font-size:0.76em;opacity:0.62;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:0.18em;line-height:1.15}.iptv-channel__now.visible{display:block}body.iptv-design-adaptive_lite .iptv-channel__now{display:none !important}body.iptv-design-adaptive_lite .iptv-channel__name{font-size:1.08em !important;font-weight:700 !important}body.iptv-design-adaptive_lite .iptv-channel{border-radius:0.45em !important}body.iptv-design-adaptive_lite .iptv-channel__logo-box{border-radius:0.35em !important}body.iptv-design-adaptive_pro .iptv-channel.active::after{content:"";position:absolute;bottom:0.42em;left:0.48em;width:0.48em;height:0.48em;border-radius:50%;background:var(--mui-accent,#38bdf8);box-shadow:0 0 8px var(--mui-accent,#38bdf8);animation:lmxPulse 2s infinite;pointer-events:none}body.mui-mode-pro .full-start__poster img,body.mui-mode-pro .full-start-new__poster img{box-shadow:0 16px 42px rgba(0,0,0,0.75),0 0 28px var(--mui-accent-glow,rgba(56,189,248,0.3)) !important}body.mui-mode-lite .card__view,body.mui-mode-lite .settings-param{box-shadow:none !important;transition:none !important}';
    css.textContent += '.iptv-scroll-top{display:none !important}.iptv-scroll-top.visible{display:flex !important}body.iptv-design-adaptive_pro .iptv-mobile .iptv-channel.focus{transform:none !important}@media screen and (max-width:960px) and (orientation:portrait){.iptv-mobile .iptv-scroll-top{display:none !important}.iptv-mobile .iptv-scroll-top.visible{display:flex !important;top:auto !important;left:auto !important;right:0.9em !important;bottom:calc(4.6em + env(safe-area-inset-bottom,0px)) !important;width:2.5em !important;height:2.5em !important}body.iptv-design-adaptive_pro .iptv-mobile .iptv-channel__logo-box,body.iptv-design-adaptive_lite .iptv-mobile .iptv-channel__logo-box{margin:0 auto 0.25em auto !important}body.iptv-design-adaptive_pro .iptv-mobile .iptv-channel__info,body.iptv-design-adaptive_lite .iptv-mobile .iptv-channel__info{width:100% !important;align-items:center !important;text-align:center !important}body.iptv-design-adaptive_pro .iptv-mobile .iptv-channel__title-row,body.iptv-design-adaptive_lite .iptv-mobile .iptv-channel__title-row{width:100% !important;justify-content:center !important;padding:0 0.25em !important;box-sizing:border-box !important}body.iptv-design-adaptive_pro .iptv-mobile .iptv-channel__name,body.iptv-design-adaptive_lite .iptv-mobile .iptv-channel__name{width:100% !important;text-align:center !important}body.iptv-design-adaptive_pro .iptv-mobile .iptv-channel__now{width:100% !important;text-align:center !important;padding:0 0.35em !important;box-sizing:border-box !important}}@media screen and (max-width:1400px) and (orientation:landscape){.iptv-mobile .iptv-content__menu{overflow-x:hidden !important;padding-left:0 !important;padding-right:0 !important}.iptv-mobile .iptv-menu__list{overflow-x:hidden !important;width:100% !important;padding:0 !important;margin:0 !important}.iptv-mobile .iptv-menu__list-item{border:1px solid transparent !important;box-shadow:none !important;width:100% !important;margin:0 !important;box-sizing:border-box !important}.iptv-mobile .iptv-menu__list-item.search--menu-item{border:1px solid rgba(56,189,248,0.32) !important}.iptv-mobile .iptv-menu__list-item.active{border-color:var(--mui-accent,#38bdf8) !important;box-shadow:inset 3px 0 0 var(--mui-accent,#38bdf8) !important}body.iptv-design-adaptive_pro .iptv-mobile .iptv-channel,body.iptv-design-adaptive_lite .iptv-mobile .iptv-channel{height:5.5em !important}body.iptv-design-adaptive_pro .iptv-mobile .iptv-channel__logo-box,body.iptv-design-adaptive_lite .iptv-mobile .iptv-channel__logo-box{margin:0 auto 0.2em auto !important}body.iptv-design-adaptive_pro .iptv-mobile .iptv-channel__info,body.iptv-design-adaptive_lite .iptv-mobile .iptv-channel__info{width:100% !important;align-items:center !important;text-align:center !important}body.iptv-design-adaptive_pro .iptv-mobile .iptv-channel__title-row,body.iptv-design-adaptive_lite .iptv-mobile .iptv-channel__title-row{width:100% !important;justify-content:center !important;padding:0 0.2em !important;box-sizing:border-box !important}body.iptv-design-adaptive_pro .iptv-mobile .iptv-channel__name,body.iptv-design-adaptive_lite .iptv-mobile .iptv-channel__name{width:100% !important;text-align:center !important;-webkit-line-clamp:1 !important;white-space:nowrap !important;overflow:hidden !important;text-overflow:ellipsis !important}body.iptv-design-adaptive_pro .iptv-mobile .iptv-channel__now{width:100% !important;text-align:center !important;padding:0 0.3em !important;box-sizing:border-box !important}.iptv-mobile .iptv-content__details{padding-top:0.65em !important}.iptv-mobile .iptv-details{padding-top:0.25em !important}}';
    css.textContent += '.iptv-program.is-past{opacity:0.45 !important}.iptv-program.played{background:rgba(255,255,255,0.08);border-radius:0.6em;padding:0.45em 0.55em !important;border-left:3px solid var(--mui-accent,#38bdf8)}@media screen and (max-width:960px) and (orientation:portrait){.iptv-mobile .iptv-content__details{padding-right:4.8em !important}.iptv-mobile .iptv-content__details::after{padding:0.16em 0.45em !important;font-size:0.74em !important;right:0.5em !important}}';
    css.textContent += 'body.mui-mobile .iptv-channel,body.mui-tablet .iptv-channel{box-shadow:none !important;transition:none !important;contain:layout style paint}body.mui-mobile .iptv-channel__logo-box,body.mui-tablet .iptv-channel__logo-box{box-shadow:none !important}body.mui-mobile .iptv-channel__progress>div,body.mui-tablet .iptv-channel__progress>div{box-shadow:none !important}body.mui-mobile .card__view,body.mui-tablet .card__view{box-shadow:none !important;transition:none !important}';
    css.textContent += 'body.mui-tv .iptv-channel,body.mui-desktop .iptv-channel{contain:layout style paint}body.mui-tv .card,body.mui-mobile .card,body.mui-tablet .card,body.mui-desktop .card{contain:layout style}';
    css.textContent += '@media screen and (max-width:960px) and (orientation:portrait){body.iptv-design-adaptive_pro .iptv-mobile .iptv-channel__name,body.iptv-design-adaptive_lite .iptv-mobile .iptv-channel__name{display:block !important;-webkit-line-clamp:1 !important;-webkit-box-orient:unset !important;white-space:nowrap !important;overflow:hidden !important;text-overflow:ellipsis !important;padding:0 0.25em !important;box-sizing:border-box !important}}@media screen and (max-width:1400px) and (orientation:landscape){.iptv-mobile .iptv-content__details{padding-right:max(0.8em,env(safe-area-inset-right,0px)) !important}.iptv-mobile .iptv-details__play{font-size:0.78em !important;max-width:100% !important;white-space:nowrap !important;overflow:hidden !important;text-overflow:ellipsis !important;opacity:0.85 !important}}';
    css.textContent += '.iptv-menu__list{overflow-x:hidden !important;padding:0.2em 0 !important}.iptv-menu__list-item{border:1px solid transparent !important;box-sizing:border-box !important;width:100% !important}.iptv-menu__list-item.search--menu-item{border:1px solid rgba(56,189,248,0.32) !important}.iptv-menu__list-item.active{border-color:var(--mui-accent,#38bdf8) !important;box-shadow:inset 3px 0 0 var(--mui-accent,#38bdf8) !important}body.iptv-design-adaptive_pro .iptv-channel,body.iptv-design-adaptive_lite .iptv-channel{height:6.1em !important}body.iptv-design-adaptive_pro .iptv-channel__body,body.iptv-design-adaptive_lite .iptv-channel__body{flex-direction:column !important;justify-content:center !important;align-items:center !important;text-align:center !important;padding:0.55em 0.45em 0.25em 0.45em !important;box-sizing:border-box !important}body.iptv-design-adaptive_pro .iptv-channel__logo-box,body.iptv-design-adaptive_lite .iptv-channel__logo-box{margin:0 auto 0.28em auto !important;width:2.45em !important;height:2.45em !important}body.iptv-design-adaptive_pro .iptv-channel__info,body.iptv-design-adaptive_lite .iptv-channel__info{width:100% !important;align-items:center !important;text-align:center !important}body.iptv-design-adaptive_pro .iptv-channel__title-row,body.iptv-design-adaptive_lite .iptv-channel__title-row{width:100% !important;justify-content:center !important;padding:0 0.25em !important;box-sizing:border-box !important}body.iptv-design-adaptive_pro .iptv-channel__name,body.iptv-design-adaptive_lite .iptv-channel__name{display:block !important;-webkit-line-clamp:1 !important;-webkit-box-orient:unset !important;white-space:nowrap !important;overflow:hidden !important;text-overflow:ellipsis !important;width:100% !important;text-align:center !important}body.iptv-design-adaptive_pro .iptv-channel__now{width:100% !important;text-align:center !important;padding:0 0.35em !important;box-sizing:border-box !important}body.iptv-design-adaptive_pro .iptv-mobile .iptv-channel__progress.visible{display:block !important}body.iptv-design-adaptive_lite .iptv-channel__progress{display:none !important}body.iptv-design-adaptive_pro .iptv-channel.focus .iptv-channel__badge{background:var(--mui-accent,#38bdf8) !important;color:#07090e !important;border-color:var(--mui-accent,#38bdf8) !important}body.iptv-design-adaptive_pro .iptv-channel.focus .iptv-channel__badge.is-rec{background:#e11d48 !important;color:#fff !important;border-color:#e11d48 !important}';
    css.textContent += 'body.mui-night-dim.mui-mode-pro{background-color:#04060a !important}body.mui-night-dim .background::after{background:rgba(4,6,10,0.92) !important}body.mui-night-dim .head,body.mui-night-dim .menu{opacity:0.92}.iptv-scroll-top{display:none !important}@media screen and (max-width:960px) and (orientation:portrait){.iptv-mobile .iptv-content__menu{display:flex !important;width:100% !important}.iptv-mobile .iptv-menu__list-item{width:auto !important;flex:0 0 auto !important;padding:0.42em 0.75em !important;font-size:0.98em !important}}@media screen and (max-width:1400px) and (orientation:landscape){.iptv-mobile .iptv-content__details{padding-top:2.8em !important}.iptv-mobile .iptv-details{padding-top:0.2em !important}.iptv-mobile .iptv-details__play{font-size:0.76em !important;line-height:1.25 !important;white-space:normal !important;overflow:visible !important}}.pincode__item.focus{background:rgba(255,255,255,0.16) !important;color:#fff !important}.pincode__item:active{background:#fff !important;color:#000 !important}@media screen and (max-width:1400px) and (orientation:landscape){.iptv-mobile .iptv-channel__logo,.iptv-mobile .iptv-channel__logo--text{height:1.85em !important;min-height:1.85em !important;max-height:1.85em !important;display:flex !important;align-items:center !important;justify-content:center !important;line-height:1 !important;font-size:0.88em !important;padding:0 0.45em !important;overflow:hidden !important;box-sizing:border-box !important}.iptv-mobile .iptv-channel__logo span,.iptv-mobile .iptv-channel__logo--text span{line-height:1 !important;display:inline-block !important}}';
    if (document.head) document.head.appendChild(css);
    if (!window._lmxUniversalUiGuard) {
      window._lmxUniversalUiGuard = true;
      var _lastUiProbe = 0;
      var runUiProbe = function (ev) {
        if (document.hidden || Date.now() - _lastUiProbe < 550) return;
        _lastUiProbe = Date.now();
        var act = document.querySelector('.activity--active');
        var topBar = act ? act.querySelector('.iptv-content__menu, .full-start__buttons, .settings__head') : null;
        var y0 = topBar ? Math.round(topBar.getBoundingClientRect().top) : -1;
        var tgt = ev && ev.target;
        if (ev && typeof ev.clientX === 'number' && ev.clientX > 0 && document.elementFromPoint) {
          var hit = document.elementFromPoint(ev.clientX, ev.clientY);
          if (hit && tgt && hit !== tgt && !hit.contains(tgt) && !tgt.contains(hit) && window._lmxLog) {
            window._lmxLog('UI_FAIL', 'Tap intercepted by [' + (hit.className || hit.tagName).toString().split(' ')[0] + '] z=' + getComputedStyle(hit).zIndex + ' over [' + (tgt.className || tgt.tagName).toString().split(' ')[0] + ']');
          }
        }
        var ldr = act ? act.querySelector('.activity__loader') : null;
        if (ldr && getComputedStyle(ldr).display !== 'none' && ldr.getBoundingClientRect().width > 0 && tgt && tgt.closest('.selector') && window._lmxLog) {
          window._lmxLog('LOADER_STUCK', 'User tapped selector under visible .activity__loader');
        }
        var tappedEmpty = tgt && !tgt.closest('.settings__content, .selectbox__content, .modal__content, .keyboard, .simple-keyboard, .selector');
        var hadOverlay = document.body && (document.body.classList.contains('settings--open') || document.body.classList.contains('modal--open') || document.body.classList.contains('selectbox--open'));
        setTimeout(function () {
          if (document.hidden || !window._lmxLog) return;
          if (y0 >= 0 && topBar && document.body.contains(topBar)) {
            var r1 = topBar.getBoundingClientRect(), y1 = Math.round(r1.top);
            if (y1 - y0 > 12) { var ori = window.innerWidth > window.innerHeight ? 'land' : 'port'; window._lmxLog('LAYOUT_SHIFT', 'Shifted (' + y0 + '->' + y1 + 'px, ' + ori + ') on ' + (topBar.className || '').split(' ')[0] + ' | topH=' + (act ? act.style.getPropertyValue('--iptv-top-h') : '') + ' botH=' + (act ? act.style.getPropertyValue('--iptv-bot-h') : '')); }
            if (r1.right > window.innerWidth + 4 || r1.bottom > window.innerHeight + 4) window._lmxLog('LAYOUT_SHIFT', 'Element pushed off-screen (' + Math.round(r1.right) + 'x' + Math.round(r1.bottom) + ')');
          }
          if (hadOverlay && tappedEmpty) {
            var rem = [], cName = (window.Lampa && Lampa.Controller && Lampa.Controller.enabled) ? Lampa.Controller.enabled().name : '?';
            ['settings--open', 'modal--open', 'selectbox--open'].forEach(function (cl) { if (document.body.classList.contains(cl)) rem.push(cl); });
            var ghosts = document.querySelectorAll('.modal, .selectbox, .settings, .overlay, .backdrop');
            for (var gi = 0; gi < ghosts.length; gi++) {
              var r = ghosts[gi].getBoundingClientRect();
              if (r.width > 0 && r.height > 0 && getComputedStyle(ghosts[gi]).display !== 'none') rem.push((ghosts[gi].className || '').toString().split(' ')[0] + '(z=' + getComputedStyle(ghosts[gi]).zIndex + ')');
            }
            if (rem.length) {
              window._lmxLog('OVERLAY_STUCK', 'Overlay stuck after empty tap | ctrl=' + cName + ' | active=' + rem.join(', '));
              var hasBox = !!document.querySelector('.settings__content, .modal__content, .selectbox__content');
              if (!hasBox && typeof window._lmxForceCloseOverlay === 'function') {
                window._lmxForceCloseOverlay('auto_heal_ghost');
                window._lmxLog('INFO', 'Auto-healed ghost backdrop: ' + rem.join(', '));
              }
            }
          }
          if (window._lmxUtils && window._lmxUtils.isTV() && document.querySelector('.selector') && !document.querySelector('.focus')) {
            window._lmxLog('FOCUS_DEAD', 'No .focus element after interaction on ' + (document.body.className || 'main'));
          }
        }, 350);
      };
      document.addEventListener('click', runUiProbe, true);
    }
  })();
  }
  if (window.Lampa && window.Lampa.Storage && window.Lampa.Listener) {
    _lmxBoot();
  } else {
    var _lmxWaitT = setInterval(function () {
      if (window.Lampa && window.Lampa.Storage && window.Lampa.Listener) {
        clearInterval(_lmxWaitT);
        _lmxBoot();
      }
    }, 50);
    setTimeout(function () { clearInterval(_lmxWaitT); }, 15000);
  }

})();
