// SWRV Kingdom Bible — daily engagement + sync
// Reading streak · Reading plans · Verse of the Day · "Today" panel ·
// swipe between chapters · cross-device sync of notes/highlights/plans.
(function(){
  'use strict';
  var LS = window.localStorage;
  function get(k, d){ try{ var v = LS.getItem(k); return v ? JSON.parse(v) : d; }catch(e){ return d; } }
  function put(k, v){ try{ LS.setItem(k, JSON.stringify(v)); }catch(e){} }
  function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function dayKey(d){ d = d || new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
  function addDays(d, n){ var x = new Date(d); x.setDate(x.getDate()+n); return x; }
  function idx(){ return window.BIBLE_INDEX || []; }
  function display(slug){ var b = idx().find(function(x){ return x.slug===slug; }); return b ? b.display : slug; }
  function toast(m){ if(window._swrvToast) window._swrvToast(m); }

  // ------------------------------------------------------------------
  // 1. Reading streak — a day counts once a chapter stays open 20s.
  // ------------------------------------------------------------------
  var STREAK_KEY = 'swrv_streak';
  function streakDays(){ return get(STREAK_KEY, {days:[]}).days || []; }
  function markReadToday(){
    var s = get(STREAK_KEY, {days:[]}); s.days = s.days || [];
    var t = dayKey();
    if(s.days.indexOf(t) === -1){
      s.days.push(t); s.days = s.days.slice(-400); put(STREAK_KEY, s);
      var n = streakInfo().current;
      if(n > 1) toast('🔥 ' + n + '-day reading streak!');
    }
  }
  function streakInfo(){
    var set = {}; streakDays().forEach(function(d){ set[d] = 1; });
    var cur = 0, d = new Date();
    if(!set[dayKey(d)]) d = addDays(d, -1);          // today not read yet: streak still alive from yesterday
    while(set[dayKey(d)]){ cur++; d = addDays(d, -1); }
    var best = 0, run = 0, sorted = Object.keys(set).sort(), prev = null;
    sorted.forEach(function(k){
      run = (prev && dayKey(addDays(new Date(prev+'T12:00:00'), 1)) === k) ? run+1 : 1;
      best = Math.max(best, run); prev = k;
    });
    return { current: cur, best: Math.max(best, cur), readToday: !!set[dayKey()], set: set };
  }

  // ------------------------------------------------------------------
  // 2. Reading plans — generated from the canon, sequential chapters.
  // ------------------------------------------------------------------
  function chaptersOf(filter){
    var out = [];
    idx().forEach(function(b){ if(filter(b)) for(var c=1;c<=b.chapters;c++) out.push([b.slug, c]); });
    return out;
  }
  function split(list, days){
    var res = [], per = list.length / days;
    for(var i=0;i<days;i++) res.push(list.slice(Math.round(i*per), Math.round((i+1)*per)));
    return res;
  }
  var GOSPELS = {Matthew:1, Mark:1, Luke:1, John:1};
  var PLANS = {
    year:     { name:'Whole Bible in a Year', blurb:'Genesis to Revelation, about 3–4 chapters a day.', days:365, build:function(){ return split(chaptersOf(function(){return true;}), 365); } },
    nt90:     { name:'New Testament in 90 Days', blurb:'Matthew to Revelation, about 3 chapters a day.', days:90, build:function(){ return split(chaptersOf(function(b){return b.testament==='NT';}), 90); } },
    gospels30:{ name:'The Gospels in 30 Days', blurb:'Walk with Jesus through all four Gospels.', days:30, build:function(){ return split(chaptersOf(function(b){return GOSPELS[b.slug];}), 30); } },
    psalms30: { name:'Psalms in 30 Days', blurb:'Five psalms a day — prayer, praise, lament.', days:30, build:function(){ return split(chaptersOf(function(b){return b.slug==='Psalms';}), 30); } },
    prov31:   { name:'Proverbs in 31 Days', blurb:'One chapter of wisdom a day, every month.', days:31, build:function(){ return split(chaptersOf(function(b){return b.slug==='Proverbs';}), 31); } }
  };
  var PLAN_KEY = 'swrv_plan';
  function plan(){ return get(PLAN_KEY, null); }
  function planSchedule(p){ return p && PLANS[p.id] ? PLANS[p.id].build() : []; }
  function chKey(slug, c){ return slug + ' ' + c; }
  // Current day = first day that still has an unread chapter.
  function planToday(p){
    var sched = planSchedule(p), done = p.done || {};
    for(var i=0;i<sched.length;i++){
      if(sched[i].some(function(x){ return !done[chKey(x[0], x[1])]; })) return { day:i, items:sched[i], total:sched.length };
    }
    return { day:sched.length, items:[], total:sched.length, finished:true };
  }
  function startPlan(id){
    put(PLAN_KEY, { id:id, started:dayKey(), done:{} });
    renderToday();
    // Show where the plan now lives: its section in Today, scrolled into view and pulsing.
    var sec = document.querySelector('#todayBody .today-chips');
    sec = sec && sec.closest('.today-sec');
    if(sec){ sec.scrollIntoView({behavior:'smooth', block:'center'}); if(window.swrvFeedback) setTimeout(function(){ window.swrvFeedback.land(sec); }, 250); }
    toast('📅 ' + PLANS[id].name + ' started — today\'s chapters are below. Tap one to read.');
  }
  function stopPlan(){ if(confirm('Stop this reading plan? Your progress in it will be cleared.')){ LS.removeItem(PLAN_KEY); renderToday(); } }
  function markPlanChapter(slug, c){
    var p = plan(); if(!p) return;
    var t = planToday(p);
    var hit = t.items.some(function(x){ return x[0]===slug && x[1]===c; });
    if(!hit) return;
    p.done = p.done || {};
    if(p.done[chKey(slug,c)]) return;
    p.done[chKey(slug,c)] = dayKey(); put(PLAN_KEY, p);
    var after = planToday(p);
    if(after.day > t.day) toast(after.finished ? '🎉 Plan complete — well done!' : '✅ Day ' + (t.day+1) + ' complete');
  }

  // ------------------------------------------------------------------
  // 3. Verse of the Day — same verse for everyone on a given date.
  // ------------------------------------------------------------------
  var VOTD = [
    ['John',3,16],['Jeremiah',29,11],['Philippians',4,13],['Romans',8,28],['Proverbs',3,5],['Isaiah',41,10],
    ['Psalms',23,1],['Matthew',6,33],['Joshua',1,9],['2Corinthians',5,17],['Galatians',5,22],['Ephesians',2,8],
    ['Psalms',46,10],['Romans',12,2],['Matthew',11,28],['Hebrews',11,1],['1Corinthians',13,4],['Isaiah',40,31],
    ['Psalms',119,105],['Philippians',4,6],['John',14,6],['Romans',5,8],['1John',4,19],['Lamentations',3,22],
    ['Micah',6,8],['Matthew',5,16],['James',1,5],['Psalms',37,4],['John',15,5],['Colossians',3,23],
    ['2Timothy',1,7],['Hebrews',12,1],['Psalms',27,1],['1Peter',5,7],['Romans',15,13],['Zephaniah',3,17],
    ['John',8,32],['Matthew',22,37],['Deuteronomy',31,6],['Psalms',34,8],['Isaiah',26,3],['Ephesians',3,20],
    ['John',1,5],['Romans',10,9],['Galatians',2,20],['Psalms',139,14],['Proverbs',18,10],['Matthew',28,20],
    ['1John',1,9],['Hebrews',13,8],['Psalms',51,10],['John',11,25],['Revelation',21,4],['Isaiah',53,5],
    ['Romans',8,38],['Psalms',121,1],['Ephesians',6,10],['John',10,10],['Philippians',1,6],['James',1,22]
  ];
  function votdRef(){
    var d = new Date(), start = new Date(d.getFullYear(), 0, 0);
    var n = Math.floor((d - start) / 864e5) + d.getFullYear();
    return VOTD[n % VOTD.length];
  }
  function verseText(slug, c, v, cb){
    function read(){
      var bk = (window.BIBLE && window.BIBLE[slug]) || (slug==='Genesis' && window.GENESIS);
      var vv = bk && bk[c] && bk[c].verses && bk[c].verses[v];
      cb(vv ? (vv.text || vv.synthesized || '') : '');
    }
    if(window.BIBLE && window.BIBLE[slug]) return read();
    if(typeof window._loadBookScript === 'function') window._loadBookScript(slug, read); else read();
  }

  // ------------------------------------------------------------------
  // 4. "Today" panel
  // ------------------------------------------------------------------
  function ensurePanel(){
    var el = document.getElementById('todayPanel');
    if(el) return el;
    el = document.createElement('div');
    el.id = 'todayPanel'; el.className = 'today-panel'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); el.setAttribute('aria-label','Today');
    el.innerHTML = '<div class="today-backdrop" data-close="1"></div><div class="today-card"><div class="today-head"><h2>Today</h2><button class="today-x" data-close="1" aria-label="Close">✕</button></div><div class="today-body" id="todayBody"></div></div>';
    el.addEventListener('click', function(e){ if(e.target.getAttribute('data-close')) closeToday(); });
    document.addEventListener('keydown', function(e){ if(e.key==='Escape' && el.classList.contains('show')) closeToday(); });
    document.body.appendChild(el);
    return el;
  }
  function openToday(){ var el = ensurePanel(); renderToday(); el.classList.add('show'); if(window.closeMoreMenu) try{ closeMoreMenu(); }catch(e){} }
  function closeToday(){ var el = document.getElementById('todayPanel'); if(el) el.classList.remove('show'); }
  function go(slug, c, v){ closeToday(); if(typeof window.openVerseReference === 'function') window.openVerseReference(slug, c, v||1); }

  function renderToday(){
    var body = document.getElementById('todayBody'); if(!body) return;
    var s = streakInfo(), h = [];
    // Streak + last 7 days
    var dots = '';
    for(var i=6;i>=0;i--){ var d = addDays(new Date(), -i); var on = s.set[dayKey(d)];
      dots += '<span class="today-dot'+(on?' on':'')+'" title="'+dayKey(d)+'">'+'SMTWTFS'[d.getDay()]+'</span>'; }
    h.push('<section class="today-sec"><div class="today-streak"><span class="today-flame">🔥</span><div><b>'+s.current+'-day streak</b><small>'+(s.readToday?'You\'ve read today.':'Read any chapter to keep it going.')+' Best: '+s.best+'</small></div></div><div class="today-dots">'+dots+'</div></section>');
    // VOTD
    var r = votdRef();
    h.push('<section class="today-sec"><div class="today-label">✨ Verse of the Day</div><blockquote class="today-votd" id="todayVotd">…</blockquote><div class="today-ref">'+esc(display(r[0])+' '+r[1]+':'+r[2])+'</div><div class="today-row"><button class="today-btn" data-go="'+r.join('|')+'">Read in context</button><button class="today-btn ghost" id="todayVotdShare">Share</button></div></section>');
    // Plan
    var p = plan();
    if(p && PLANS[p.id]){
      var t = planToday(p), pct = Math.round(100 * t.day / t.total);
      var chips = t.items.map(function(x){ var dn = p.done && p.done[chKey(x[0],x[1])];
        return '<button class="today-chip'+(dn?' done':'')+'" data-go="'+x[0]+'|'+x[1]+'|1">'+(dn?'✓ ':'')+esc(display(x[0])+' '+x[1])+'</button>'; }).join('');
      h.push('<section class="today-sec"><div class="today-label">📅 '+esc(PLANS[p.id].name)+'</div>'
        + (t.finished ? '<p>🎉 You finished this plan. Pick another below.</p>'
          : '<div class="today-sub">Day '+(t.day+1)+' of '+t.total+' · '+pct+'%</div><div class="today-bar"><i style="width:'+pct+'%"></i></div><div class="today-chips">'+chips+'</div><small class="today-hint">Chapters tick off automatically as you read them.</small>')
        + '<div class="today-row"><button class="today-btn ghost" id="todayStopPlan">'+(t.finished?'Clear plan':'Stop plan')+'</button></div></section>');
    }
    if(!p || !PLANS[p.id] || planToday(p).finished){
      h.push('<section class="today-sec"><div class="today-label">📅 Start a reading plan</div>'+Object.keys(PLANS).map(function(id){
        return '<button class="today-plan" data-plan="'+id+'"><b>'+esc(PLANS[id].name)+'</b><small>'+esc(PLANS[id].blurb)+'</small></button>'; }).join('')+'</section>');
    }
    // Sync status
    var signedIn = window.authGetUser && window.authGetUser();
    h.push('<section class="today-sec today-sync">'+(signedIn
      ? '☁️ Notes, highlights, bookmarks and plans sync to your account.'
      : '☁️ <button class="today-link" id="todaySignIn">Sign in</button> to keep notes, highlights and plans on all your devices.')+'</section>');
    body.innerHTML = h.join('');
    verseText(r[0], r[1], r[2], function(txt){ var q = document.getElementById('todayVotd'); if(q) q.textContent = txt || 'Tap “Read in context” to open today’s verse.'; });
    body.querySelectorAll('[data-go]').forEach(function(b){ b.onclick = function(){ var a = b.getAttribute('data-go').split('|'); go(a[0], +a[1], +a[2]); }; });
    body.querySelectorAll('[data-plan]').forEach(function(b){ b.onclick = function(){ startPlan(b.getAttribute('data-plan')); }; });
    var sp = document.getElementById('todayStopPlan'); if(sp) sp.onclick = stopPlan;
    var si = document.getElementById('todaySignIn'); if(si) si.onclick = function(){ closeToday(); window.openAuthModal && window.openAuthModal(); };
    var sh = document.getElementById('todayVotdShare'); if(sh) sh.onclick = function(){
      var q = document.getElementById('todayVotd'), ref = display(r[0])+' '+r[1]+':'+r[2];
      var url = location.origin + location.pathname + '?b=' + encodeURIComponent(r[0]) + '&c=' + r[1] + '&v=' + r[2];
      var text = '“' + (q ? q.textContent : '') + '” — ' + ref;
      if(navigator.share) navigator.share({title:ref, text:text, url:url}).catch(function(){});
      else if(navigator.clipboard) navigator.clipboard.writeText(text + '\n' + url).then(function(){ toast('Copied ' + ref); });
    };
  }
  window.openToday = openToday;
  window.closeToday = closeToday;

  // Once per day, a small nudge that opens Today (never on top of other dialogs).
  function dailyNudge(){
    if(LS.getItem('swrv_today_nudge') === dayKey()) return;
    if(document.body.classList.contains('splash-active') || document.querySelector('.modal.show, .study-sheet.open, #todayPanel.show, .tour-overlay.show')) return;
    LS.setItem('swrv_today_nudge', dayKey());
    var s = streakInfo(), r = votdRef();
    var pill = document.createElement('button');
    pill.className = 'today-pill';
    pill.innerHTML = (s.current ? '🔥 ' + s.current + ' · ' : '') + '✨ Verse of the Day: ' + esc(display(r[0])+' '+r[1]+':'+r[2]) + ' ›';
    pill.onclick = function(){ pill.remove(); openToday(); };
    document.body.appendChild(pill);
    setTimeout(function(){ pill.classList.add('show'); }, 30);
    setTimeout(function(){ pill.classList.remove('show'); setTimeout(function(){ pill.remove(); }, 400); }, 9000);
  }


  // ------------------------------------------------------------------
  // Cultural context, right at the verse it belongs to
  // ------------------------------------------------------------------
  function bookSlugFromName(name){
    var n = String(name||'').replace(/\s+/g,'').toLowerCase();
    if(n === 'psalm') n = 'psalms';
    var b = idx().find(function(x){ return x.slug.toLowerCase() === n || String(x.display||'').replace(/\s+/g,'').toLowerCase() === n; });
    return b ? b.slug : null;
  }
  function decorateCulture(){
    var cards = window.CULTURAL_CARDS; if(!cards) return;
    var slug = window.currentBook, ch = +window.currentChapter;
    Object.keys(cards).forEach(function(key){
      var m = String(key).match(/^(.+?)\s+(\d+)(?::(\d+))?/); if(!m) return;
      if(bookSlugFromName(m[1]) !== slug) return;
      var c1 = +m[2], v1 = m[3] ? +m[3] : 1;
      var range = String(key).match(/^(.+?)\s+(\d+)-(\d+)$/);   // "Ruth 3-4" = chapters
      var inCh = range ? (ch >= +range[2] && ch <= +range[3]) : (ch === c1);
      if(!inCh) return;
      if(range && ch !== c1) v1 = 1;
      var verseEl = document.getElementById((slug + '_' + ch + '_' + v1).replace(/[^a-z0-9_]/gi,'_'));
      if(!verseEl) verseEl = document.querySelector('.verse[id$="_' + ch + '_' + v1 + '"]');
      if(!verseEl || verseEl.querySelector('.culture-pill[data-key="' + key.replace(/"/g,'') + '"]')) return;
      var b = document.createElement('button');
      b.className = 'verse-study-chip culture-pill'; b.setAttribute('data-key', key);
      b.title = 'Cultural context: ' + (cards[key].title || key);
      b.innerHTML = '🏺 ' + esc(cards[key].title || 'Cultural context');
      b.onclick = function(){ if(window.showCulturalCard) window.showCulturalCard(key); };
      var anchor = verseEl.querySelector('.verse-share-chip') || verseEl.querySelector('.verse-note-chip');
      if(anchor && anchor.parentNode) anchor.parentNode.insertBefore(b, anchor.nextSibling); else verseEl.appendChild(b);
    });
  }

  // ------------------------------------------------------------------
  // Hook chapter loads: streak timer + plan auto-tick
  // ------------------------------------------------------------------
  var readTimer = null;
  function onChapter(){
    var slug = window.currentBook, c = +window.currentChapter;
    if(!slug || !c) return;
    markPlanChapter(slug, c);
    setTimeout(decorateCulture, 0); setTimeout(decorateCulture, 900);
    [0, 900].forEach(function(t){ setTimeout(function(){ if(window.SWRV_wovenDecorate) window.SWRV_wovenDecorate(); }, t); });
    // Prefetch this book's word-for-word interlinear once the reader settles in.
    var conn = navigator.connection || {};
    if(!conn.saveData && window.SWRV_loadInterlinear) setTimeout(function(){ if(window.currentBook === slug) window.SWRV_loadInterlinear(slug); }, 3000);
    clearTimeout(readTimer);
    readTimer = setTimeout(function(){
      if(window.currentBook === slug && +window.currentChapter === c && document.visibilityState === 'visible') markReadToday();
    }, 20000);
  }
  function hookChapters(){
    if(typeof window._loadChapterCore !== 'function' || window._loadChapterCore.__engaged) return false;
    var orig = window._loadChapterCore;
    window._loadChapterCore = function(){ var r = orig.apply(this, arguments); try{ onChapter(); }catch(e){} return r; };
    window._loadChapterCore.__engaged = true;
    return true;
  }

  // ------------------------------------------------------------------
  // 5. Swipe left/right between chapters (horizontal-only, guarded)
  // ------------------------------------------------------------------
  function hScrollable(el){
    while(el && el !== document.body){
      if(el.scrollWidth > el.clientWidth + 4){ var ox = getComputedStyle(el).overflowX; if(ox === 'auto' || ox === 'scroll') return true; }
      el = el.parentElement;
    }
    return false;
  }
  function installSwipe(){
    var main = document.getElementById('mainContent'); if(!main) return;
    var sx=0, sy=0, st=0, ok=false;
    main.addEventListener('touchstart', function(e){
      if(e.touches.length !== 1){ ok=false; return; }
      var t = e.touches[0];
      // Leave the screen edges to the iPhone's own back/forward swipe.
      ok = t.clientX > 28 && t.clientX < window.innerWidth - 28 && !hScrollable(e.target);
      sx = t.clientX; sy = t.clientY; st = Date.now();
    }, {passive:true});
    main.addEventListener('touchend', function(e){
      if(!ok) return; ok = false;
      var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if(Date.now() - st > 650 || Math.abs(dx) < 90 || Math.abs(dx) < Math.abs(dy) * 2.5) return;
      var sel = window.getSelection && window.getSelection();
      if(sel && !sel.isCollapsed) return;                       // selecting text, not swiping
      if(document.querySelector('.modal.show, .study-sheet.open, #todayPanel.show, .search-drawer.show')) return;
      if(dx < 0 && typeof window.nextChapter === 'function') window.nextChapter();
      if(dx > 0 && typeof window.prevChapter === 'function') window.prevChapter();
      // Say where the swipe took you.
      setTimeout(function(){ toast((dx < 0 ? '→ ' : '← ') + display(window.currentBook) + ' ' + window.currentChapter); }, 450);
    }, {passive:true});
  }

  // ------------------------------------------------------------------
  // 6. Cross-device sync (signed-in readers)
  //    First sync on a device merges both sides; after that, the newest
  //    copy wins and local changes are pushed a couple of seconds later.
  // ------------------------------------------------------------------
  var SYNC_KEYS = ['swrv_bookmarks','swrv_notes','swrv_highlights','swrv_text_hl','swrv_plan','swrv_streak'];
  var SYNC_AT = 'swrv_sync_at', applying = false, pushTimer = null;
  function token(){ try{ return LS.getItem('swrv_session_token'); }catch(e){ return null; } }
  function api(method, body){
    return fetch((window.SWRV_API_BASE||'') + '/api/sync', { method:method, headers:{'Authorization':'Bearer '+token(),'Content-Type':'application/json'}, body: body ? JSON.stringify(body) : undefined })
      .then(function(r){ return r.ok ? r.json() : null; }).catch(function(){ return null; });
  }
  function snapshot(){ var o = {}; SYNC_KEYS.forEach(function(k){ var v = LS.getItem(k); if(v != null) o[k] = v; }); return o; }
  function itemKey(x){ return typeof x === 'object' && x ? (x.ref||'') + '|' + (x.text||'') + '|' + (x.off==null?'':x.off) : String(x); }
  function mergeVal(k, a, b){              // a = local, b = remote (raw strings)
    var A, B; try{ A = JSON.parse(a); B = JSON.parse(b); }catch(e){ return a || b; }
    if(k === 'swrv_streak'){ var d = {}; ((A&&A.days)||[]).concat((B&&B.days)||[]).forEach(function(x){ d[x]=1; }); return JSON.stringify({days:Object.keys(d).sort().slice(-400)}); }
    if(k === 'swrv_plan'){ if(!A) return b; if(!B || A.id !== B.id) return a; A.done = Object.assign({}, B.done||{}, A.done||{}); return JSON.stringify(A); }
    if(Array.isArray(A) && Array.isArray(B)){ var seen = {}, out = []; A.concat(B).forEach(function(x){ var kk = itemKey(x); if(!seen[kk]){ seen[kk]=1; out.push(x); } }); return JSON.stringify(out); }
    if(A && B && typeof A === 'object' && typeof B === 'object') return JSON.stringify(Object.assign({}, B, A));
    return a || b;
  }
  function applyRemote(data, merge){
    var changed = false; applying = true;
    SYNC_KEYS.forEach(function(k){
      var loc = LS.getItem(k), rem = data[k];
      if(rem == null) return;
      var next = (merge && loc != null) ? mergeVal(k, loc, rem) : rem;
      if(next !== loc){ LS.setItem(k, next); changed = true; }
    });
    applying = false;
    return changed;
  }
  function push(){
    if(!token()) return;
    api('POST', { data: snapshot() }).then(function(r){ if(r && r.updated_at) LS.setItem(SYNC_AT, r.updated_at); });
  }
  function schedulePush(){ clearTimeout(pushTimer); pushTimer = setTimeout(push, 2000); }
  function pull(){
    if(!token()) return;
    api('GET').then(function(r){
      if(!r) return;
      var last = LS.getItem(SYNC_AT);
      if(!r.data){ push(); return; }                          // nothing on the server yet
      var firstTime = !last;
      if(firstTime || (r.updated_at && r.updated_at > last)){
        var changed = applyRemote(r.data, firstTime);
        LS.setItem(SYNC_AT, r.updated_at || '');
        if(firstTime) push();
        if(changed){ try{ if(typeof window.reloadCurrentChapter === 'function') window.reloadCurrentChapter(); }catch(e){} renderToday(); }
      }
    });
  }
  // Notice local changes to synced keys without touching every save site.
  var origSet = Storage.prototype.setItem;
  Storage.prototype.setItem = function(k, v){
    origSet.call(this, k, v);
    if(this === LS && !applying && SYNC_KEYS.indexOf(k) !== -1) schedulePush();
  };
  window.swrvSyncNow = function(){ pull(); };
  document.addEventListener('visibilitychange', function(){
    if(document.visibilityState === 'hidden' && pushTimer){ clearTimeout(pushTimer); pushTimer = null; push(); }
    if(document.visibilityState === 'visible') pull();
  });
  // Sign-in / sign-out: a token appearing means a fresh account on this device.
  var lastTok = token();
  setInterval(function(){ var t = token(); if(t !== lastTok){ lastTok = t; LS.removeItem(SYNC_AT); if(t) pull(); } }, 3000);

  // ------------------------------------------------------------------
  // Boot
  // ------------------------------------------------------------------
  function boot(){
    var tries = 0;
    (function waitHook(){ if(!hookChapters() && !(window._loadChapterCore && window._loadChapterCore.__engaged) && tries++ < 50) setTimeout(waitHook, 200); else if(window.currentChapter) onChapter(); })();
    installSwipe();
    pull();
    setTimeout(dailyNudge, 4000);
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
