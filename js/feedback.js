// SWRV Kingdom Bible — "where did it go?" feedback
// Whenever a reader saves something, show it travelling to the place it is
// kept, make that place pulse, and offer a one-tap way to go there (or undo).
//   Bookmark / Note / Highlight  →  ⋯ More → Memory
//   Reading plan                 →  ☀️ Today
(function(){
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var LS = window.localStorage;

  function visible(el){ if(!el) return null; var r = el.getBoundingClientRect(); return (r.width > 0 && r.height > 0) ? el : null; }
  // Where saved study items live: the Memory entry is inside the More menu.
  function memoryTarget(){ return visible(document.getElementById('moreMenuBtn')); }
  function todayTarget(){
    return visible(document.getElementById('dockTodayTab')) || visible(document.getElementById('sideDockToggleBtn')) || visible(document.getElementById('moreMenuBtn'));
  }

  function land(target){
    if(!target) return;
    target.classList.remove('swrv-land'); void target.offsetWidth; target.classList.add('swrv-land');
    setTimeout(function(){ target.classList.remove('swrv-land'); }, 900);
  }

  // Fly an emoji from one element to another along a gentle arc.
  function fly(fromEl, target, emoji, done){
    if(!target){ if(done) done(); return; }
    if(reduce || !fromEl || !fromEl.getBoundingClientRect || !document.body.animate){ land(target); if(done) done(); return; }
    var a = fromEl.getBoundingClientRect(), b = target.getBoundingClientRect();
    var x0 = a.left + a.width/2, y0 = a.top + a.height/2, x1 = b.left + b.width/2, y1 = b.top + b.height/2;
    var token = document.createElement('div');
    token.className = 'swrv-fly'; token.textContent = emoji; token.setAttribute('aria-hidden','true');
    token.style.left = x0 + 'px'; token.style.top = y0 + 'px';
    document.body.appendChild(token);
    var dx = x1 - x0, dy = y1 - y0, lift = Math.min(160, Math.abs(dx)*0.35 + 60);
    var anim = token.animate([
      { transform:'translate(-50%,-50%) scale(1)', opacity:1 },
      { transform:'translate(calc(-50% + '+(dx*0.45)+'px), calc(-50% + '+(dy*0.45 - lift)+'px)) scale(1.35)', opacity:1, offset:0.45 },
      { transform:'translate(calc(-50% + '+dx+'px), calc(-50% + '+dy+'px)) scale(0.45)', opacity:0.2 }
    ], { duration:720, easing:'cubic-bezier(.35,.0,.25,1)' });
    anim.onfinish = function(){ token.remove(); land(target); if(done) done(); };
  }

  // Toast with an optional action button ("View", "Undo").
  var tTimer = null;
  function toast(msg, actionLabel, action, ms){
    var t = document.getElementById('swrvActionToast');
    if(!t){
      t = document.createElement('div'); t.id = 'swrvActionToast'; t.className = 'swrv-atoast';
      t.setAttribute('role','status'); t.setAttribute('aria-live','polite');
      document.body.appendChild(t);
    }
    t.innerHTML = '<span class="swrv-atoast-msg"></span>';
    t.firstChild.textContent = msg;
    if(actionLabel){
      var btn = document.createElement('button'); btn.className = 'swrv-atoast-btn'; btn.textContent = actionLabel;
      btn.onclick = function(){ hide(); try{ action(); }catch(e){} };
      t.appendChild(btn);
    }
    t.classList.add('show');
    clearTimeout(tTimer); tTimer = setTimeout(hide, ms || 4200);
    function hide(){ t.classList.remove('show'); }
  }

  // "New in Memory" badge on the More button, cleared when Memory is opened.
  var BADGE_KEY = 'swrv_memory_new';
  function bumpBadge(){ var n = (+LS.getItem(BADGE_KEY) || 0) + 1; try{ LS.setItem(BADGE_KEY, n); }catch(e){} paintBadge(); }
  function paintBadge(){
    var btn = document.getElementById('moreMenuBtn'); if(!btn) return;
    var n = +LS.getItem(BADGE_KEY) || 0, b = btn.querySelector('.swrv-badge');
    if(!n){ if(b) b.remove(); return; }
    if(!b){ b = document.createElement('span'); b.className = 'swrv-badge'; btn.appendChild(b); }
    b.textContent = n > 9 ? '9+' : String(n);
    b.setAttribute('aria-label', n + ' new in Memory');
    var item = document.getElementById('memoryBtn'); if(item) item.classList.toggle('swrv-has-new', n > 0);
  }
  function openMemory(){ if(typeof window.showModal === 'function') window.showModal('memory'); }
  function firstTime(key){ if(LS.getItem(key)) return false; try{ LS.setItem(key,'1'); }catch(e){} return true; }

  function verseBtn(prefix, ref){ return document.getElementById(prefix + String(ref).replace(/[^a-z0-9]/gi,'_')); }

  // ---- Bookmarks ----
  function hookBookmarks(){
    var orig = window.toggleBookmark; if(typeof orig !== 'function' || orig.__fb) return;
    window.toggleBookmark = function(ref, text){
      var had = (window._getBookmarks ? window._getBookmarks() : []).some(function(b){ return b.ref === ref; });
      var r = orig.apply(this, arguments);
      var btn = verseBtn('bm_', ref);
      if(!had){
        bumpBadge();
        fly(btn, memoryTarget(), '🔖');
        toast(firstTime('swrv_fb_bm') ? '🔖 Bookmarked ' + ref + '. Find all your bookmarks in ⋯ More → Memory.' : '🔖 ' + ref + ' saved to Memory', 'View', openMemory, 5200);
      } else {
        var n = +LS.getItem(BADGE_KEY) || 0; if(n > 0){ try{ LS.setItem(BADGE_KEY, n - 1); }catch(e){} paintBadge(); }
        toast('Bookmark removed from ' + ref, 'Undo', function(){ window.toggleBookmark(ref, text); });
      }
      return r;
    };
    window.toggleBookmark.__fb = true;
  }

  // ---- Notes ----
  function hookNotes(){
    var orig = window.saveNote; if(typeof orig !== 'function' || orig.__fb) return;
    window.saveNote = function(ref, text){
      var r = orig.apply(this, arguments);
      if(text && String(text).trim()){
        bumpBadge();
        setTimeout(function(){
          fly(verseBtn('note_', ref), memoryTarget(), '📝');
          toast(firstTime('swrv_fb_note') ? '📝 Note saved on ' + ref + '. All your notes live in ⋯ More → Memory.' : '📝 Note saved to Memory', 'View', openMemory, 5200);
        }, 120);   // let the note dialog close first
      }
      return r;
    };
    window.saveNote.__fb = true;
  }

  // ---- Highlights ----
  function hookHighlights(){
    var orig = window._commitHL; if(typeof orig !== 'function' || orig.__fb) return;
    window._commitHL = function(color){
      var before = document.querySelectorAll('mark.text-hl').length;
      var r = orig.apply(this, arguments);
      var marks = document.querySelectorAll('mark.text-hl');
      if(marks.length > before){
        var m = marks[marks.length - 1];
        m.classList.add('swrv-hl-pop'); setTimeout(function(){ m.classList.remove('swrv-hl-pop'); }, 700);
        bumpBadge();
        fly(m, memoryTarget(), '🖍️');
        toast(firstTime('swrv_fb_hl') ? '🖍️ Highlighted. Your highlights are collected in ⋯ More → Memory.' : '🖍️ Highlight saved to Memory', 'View', openMemory, 5200);
      }
      return r;
    };
    window._commitHL.__fb = true;
  }

  // ---- Memory opened: clear the "new" badge ----
  function hookMemory(){
    var orig = window.showModal; if(typeof orig !== 'function' || orig.__fb) return;
    window.showModal = function(kind){
      if(kind === 'memory'){ try{ LS.removeItem(BADGE_KEY); }catch(e){} paintBadge(); }
      return orig.apply(this, arguments);
    };
    window.showModal.__fb = true;
  }

  // Public helpers for other modules (Today panel, etc.)
  window.swrvFeedback = {
    fly: fly, land: land, toast: toast,
    planStarted: function(fromEl, name){
      var target = todayTarget();
      fly(fromEl, target, '📅');
      toast('📅 ' + name + ' started. Today’s chapters are in ☀️ Today.', 'Open', function(){ window.openToday && window.openToday(); }, 5200);
    }
  };

  function boot(){
    var tries = 0;
    (function wait(){
      hookBookmarks(); hookNotes(); hookHighlights(); hookMemory(); paintBadge();
      if((!window.toggleBookmark || !window._commitHL || !window.showModal) && tries++ < 40) setTimeout(wait, 250);
    })();
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
