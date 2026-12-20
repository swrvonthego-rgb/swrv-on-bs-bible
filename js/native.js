// SWRV Kingdom Bible — native iPhone touches (Capacitor). No effect on the website.
//  • Haptics: a light tap whenever something is saved (bookmark, note,
//    highlight) or a reading-plan day / chapter swipe completes.
//  • Daily reading reminder: local notification at a time the reader picks
//    (Today panel). Nothing leaves the device.
//  • Status bar follows the theme (light text on dark themes, dark on light).
// Plugins: @capacitor/haptics, @capacitor/local-notifications, @capacitor/status-bar.
(function(){
  'use strict';
  var C = window.Capacitor;
  var native = !!(C && C.isNativePlatform && C.isNativePlatform());
  if(!native) return;
  var P = C.Plugins || {};
  var LS = window.localStorage;

  // ---------- Haptics ----------
  function tap(style){ try{ if(P.Haptics) P.Haptics.impact({ style: style || 'LIGHT' }); }catch(e){} }
  function success(){ try{ if(P.Haptics && P.Haptics.notification) P.Haptics.notification({ type:'SUCCESS' }); else tap('MEDIUM'); }catch(e){} }
  function wrap(name, fn){
    var orig = window[name]; if(typeof orig !== 'function' || orig.__haptic) return false;
    window[name] = function(){ var r = orig.apply(this, arguments); try{ fn.apply(this, arguments); }catch(e){} return r; };
    Object.keys(orig).forEach(function(k){ window[name][k] = orig[k]; });
    window[name].__haptic = true; return true;
  }
  function hookHaptics(){
    wrap('toggleBookmark', function(){ tap('LIGHT'); });
    wrap('saveNote', function(ref, text){ if(text && String(text).trim()) tap('LIGHT'); });
    wrap('_commitHL', function(){ tap('LIGHT'); });
    wrap('nextChapter', function(){ tap('LIGHT'); });
    wrap('prevChapter', function(){ tap('LIGHT'); });
    // Plan day finished / streak toasts already go through _swrvToast — celebrate those.
    wrap('_swrvToast', function(msg){ if(/complete|streak|🎉|✅/.test(String(msg))) success(); });
  }

  // ---------- Daily reminder ----------
  var REM_KEY = 'swrv_reminder';     // "HH:MM" or "" for off
  var REM_ID = 1001;
  function reminder(){ try{ return LS.getItem(REM_KEY) || ''; }catch(e){ return ''; } }
  async function schedule(hhmm){
    var LN = P.LocalNotifications; if(!LN) return false;
    try{ await LN.cancel({ notifications:[{ id: REM_ID }] }); }catch(e){}
    if(!hhmm) return true;
    var perm = await LN.checkPermissions();
    if(perm.display !== 'granted') perm = await LN.requestPermissions();
    if(perm.display !== 'granted') return false;
    var t = hhmm.split(':');
    var plan = null; try{ plan = JSON.parse(LS.getItem('swrv_plan') || 'null'); }catch(e){}
    await LN.schedule({ notifications:[{
      id: REM_ID,
      title: 'Time to read',
      body: plan ? 'Today\u2019s reading plan chapters are waiting for you.' : 'Your Verse of the Day and today\u2019s reading are ready.',
      schedule: { on: { hour: +t[0], minute: +t[1] }, repeats: true, allowWhileIdle: true }
    }]});
    return true;
  }
  function reminderSection(){
    var body = document.getElementById('todayBody'); if(!body || body.querySelector('.nt-reminder')) return;
    var cur = reminder();
    var sec = document.createElement('section'); sec.className = 'today-sec nt-reminder';
    sec.innerHTML = '<div class="today-label">🔔 Daily reminder</div>' +
      '<div class="today-row" style="align-items:center;margin-top:0">' +
      '<input type="time" class="nt-time" value="' + (cur || '07:00') + '" aria-label="Reminder time" style="min-height:44px;padding:6px 10px;border-radius:10px;border:1px solid var(--line);background:transparent;color:var(--fg);font-size:16px">' +
      '<button class="today-btn' + (cur ? ' ghost' : '') + ' nt-set">' + (cur ? 'Update' : 'Turn on') + '</button>' +
      (cur ? '<button class="today-btn ghost nt-off">Turn off</button>' : '') + '</div>' +
      '<small class="today-hint">' + (cur ? 'Reminding you every day at ' + cur + '.' : 'A gentle nudge each day to keep your streak going.') + '</small>';
    var sync = body.querySelector('.today-sync');
    body.insertBefore(sec, sync || null);
    sec.querySelector('.nt-set').onclick = async function(){
      var v = sec.querySelector('.nt-time').value || '07:00';
      var ok = await schedule(v);
      if(ok){ try{ LS.setItem(REM_KEY, v); }catch(e){} success(); if(window._swrvToast) window._swrvToast('🔔 Reminder set for ' + v + ' every day'); }
      else if(window._swrvToast) window._swrvToast('Allow notifications for SWRV Bible in iPhone Settings to get reminders');
      sec.remove(); reminderSection();
    };
    var off = sec.querySelector('.nt-off');
    if(off) off.onclick = async function(){ await schedule(''); try{ LS.setItem(REM_KEY, ''); }catch(e){} tap(); sec.remove(); reminderSection(); };
  }
  function watchToday(){
    var body = document.getElementById('todayBody');
    if(!body){
      // The Today panel is created the first time it opens — attach as soon as it exists.
      var mo = new MutationObserver(function(){ if(document.getElementById('todayBody')){ mo.disconnect(); watchToday(); } });
      mo.observe(document.body, { childList:true });
      return;
    }
    new MutationObserver(function(){ if(!body.querySelector('.nt-reminder')) reminderSection(); }).observe(body, { childList:true });
    reminderSection();
  }

  // ---------- Status bar follows theme ----------
  var DARK = { luxe:1, sonic:1, cyberpunk:1 };
  function statusBar(){
    try{
      if(!P.StatusBar) return;
      var theme = document.body.getAttribute('data-theme') || 'vintage';
      P.StatusBar.setStyle({ style: DARK[theme] ? 'DARK' : 'LIGHT' });   // DARK = light text for dark backgrounds
    }catch(e){}
  }

  function boot(){
    var tries = 0;
    (function wait(){ hookHaptics(); if((!window.toggleBookmark || !window._commitHL || !window._swrvToast) && tries++ < 40) setTimeout(wait, 250); })();
    watchToday();
    statusBar();
    new MutationObserver(statusBar).observe(document.body, { attributes:true, attributeFilter:['data-theme'] });
    // Re-arm the reminder on launch (keeps it alive after app updates).
    if(reminder()) schedule(reminder());
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
