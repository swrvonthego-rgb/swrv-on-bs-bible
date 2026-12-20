// SWRV Kingdom Bible — Manuscript differences
// Adds a subtle "≠ Manuscripts" marker under verses where the ancient witnesses
// (standard Hebrew, Dead Sea Scrolls, Septuagint, NT quotations) actually read
// differently, and a side-by-side comparison sheet. Data: data/manuscript-variants.js.
// Purely additive: it never changes the Bible text shown.
(function(){
  'use strict';
  var KEY = 'swrv_show_variants';           // markers on by default; More menu turns them off
  function enabled(){ try{ return localStorage.getItem(KEY) !== '0'; }catch(e){ return true; } }
  function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
  function marked(s){ return esc(s).replace(/\[\[(.*?)\]\]/g, '<mark class="mv-diff">$1</mark>'); }
  function list(){ return window.MANUSCRIPT_VARIANTS || []; }
  function slugOf(name){
    var n = String(name||'').replace(/\s+/g,'').toLowerCase(); if(n === 'psalm') n = 'psalms';
    var b = (window.BIBLE_INDEX||[]).find(function(x){ return x.slug.toLowerCase()===n || String(x.display||'').replace(/\s+/g,'').toLowerCase()===n; });
    return b ? b.slug : null;
  }
  function parse(ref){ var m = String(ref).match(/^(.+?)\s+(\d+):(\d+)$/); return m ? { slug:slugOf(m[1]), ch:+m[2], v:+m[3] } : null; }

  var STATUS = {
    mt:   { label:'Standard Hebrew kept', cls:'mv-st-mt' },
    dss:  { label:'Modern Bibles often adopt the older reading', cls:'mv-st-dss' },
    mixed:{ label:'Bibles are divided', cls:'mv-st-mixed' }
  };

  // ---------- sheet ----------
  function ensureSheet(){
    var el = document.getElementById('mvPanel'); if(el) return el;
    el = document.createElement('div');
    el.id = 'mvPanel'; el.className = 'today-panel'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); el.setAttribute('aria-label','Manuscript differences');
    el.innerHTML = '<div class="today-backdrop" data-close="1"></div><div class="today-card mv-card"><div class="today-head"><h2 id="mvTitle">Manuscripts</h2><button class="today-x" data-close="1" aria-label="Close">✕</button></div><div id="mvBody"></div></div>';
    el.addEventListener('click', function(e){
      if(e.target.getAttribute('data-close')) close();
      var go = e.target.closest && e.target.closest('[data-mv-go]');
      if(go){ close(); if(window.navigateToRef) window.navigateToRef(go.getAttribute('data-mv-go')); }
      var open = e.target.closest && e.target.closest('[data-mv-open]');
      if(open) showOne(open.getAttribute('data-mv-open'));
    });
    document.addEventListener('keydown', function(e){ if(e.key === 'Escape' && el.classList.contains('show')) close(); });
    document.body.appendChild(el);
    return el;
  }
  function close(){ var el = document.getElementById('mvPanel'); if(el) el.classList.remove('show'); }
  function col(label, sub, text, kind){
    return '<div class="mv-col mv-' + kind + '"><div class="mv-col-label">' + esc(label) + '</div>' + (sub ? '<div class="mv-col-sub">' + esc(sub) + '</div>' : '') + '<div class="mv-col-text">' + marked(text) + '</div></div>';
  }
  function showOne(id){
    var v = list().find(function(x){ return x.id === id; }); if(!v) return;
    var el = ensureSheet(), st = STATUS[v.status] || STATUS.mt, h = [];
    document.getElementById('mvTitle').textContent = v.ref;
    h.push('<p class="mv-q">' + esc(v.title) + ' <span class="mv-status ' + st.cls + '">' + esc(st.label) + '</span></p>');
    h.push('<div class="mv-grid">');
    h.push(col('Standard Hebrew', 'Masoretic Text — what most English Old Testaments translate', v.mt, 'mt'));
    if(v.dss) h.push(col('Dead Sea Scroll', v.dss.ms, v.dss.text, 'dss'));
    if(v.lxx) h.push(col('Septuagint', 'Greek Old Testament, 3rd–1st century BC', v.lxx, 'lxx'));
    if(v.other) h.push(col(v.other.label, '', v.other.text, 'other'));
    h.push('</div>');
    h.push('<div class="today-sec"><div class="today-label">Which Bibles follow which</div><p class="mv-p">' + esc(v.follows) + '</p></div>');
    h.push('<div class="today-sec"><div class="today-label">Why it matters</div><p class="mv-p">' + esc(v.why) + '</p></div>');
    h.push('<p class="mv-key"><mark class="mv-diff">Highlighted words</mark> are where the witnesses differ. Readings are short English renderings of each ancient text.</p>');
    h.push('<div class="today-row"><button class="today-btn ghost" data-mv-list="1">All manuscript differences</button></div>');
    document.getElementById('mvBody').innerHTML = h.join('');
    document.querySelector('[data-mv-list]').onclick = showList;
    el.classList.add('show');
    var c = el.querySelector('.today-card'); if(c) c.scrollTop = 0;
  }
  function showList(){
    var el = ensureSheet();
    document.getElementById('mvTitle').textContent = 'Manuscript differences';
    var h = ['<p class="mv-p">Places where the oldest copies of the Old Testament read differently. The Dead Sea Scrolls (c. 250 BC – AD 68) are about 1,000 years older than the complete Hebrew manuscripts most Bibles are translated from.</p>'];
    list().forEach(function(v){
      var st = STATUS[v.status] || STATUS.mt;
      h.push('<button class="today-plan mv-item" data-mv-open="' + esc(v.id) + '"><b>' + esc(v.ref) + ' — ' + esc(v.title) + '</b><small>' + esc(st.label) + (v.dss ? ' · Dead Sea Scroll: ' + esc(v.dss.ms) : '') + '</small></button>');
    });
    document.getElementById('mvBody').innerHTML = h.join('');
    el.classList.add('show');
    try{ window.closeMoreMenu && window.closeMoreMenu(); }catch(e){}
  }

  // ---------- markers on verses ----------
  function decorate(){
    document.querySelectorAll('.mv-chip').forEach(function(c){ c.remove(); });
    if(!enabled()) return;
    var slug = window.currentBook, ch = +window.currentChapter;
    list().forEach(function(v){
      var r = parse(v.ref); if(!r || r.slug !== slug || r.ch !== ch) return;
      var verse = document.querySelector('.verse[id$="_' + ch + '_' + r.v + '"]'); if(!verse) return;
      var b = document.createElement('button');
      b.className = 'verse-study-chip mv-chip'; b.type = 'button';
      b.title = 'The ancient manuscripts read differently here: ' + v.title;
      b.setAttribute('aria-label', 'Manuscript differences for ' + v.ref);
      b.innerHTML = '≠ Manuscripts';
      b.onclick = function(){ showOne(v.id); };
      var anchor = verse.querySelector('.verse-share-chip') || verse.querySelector('.verse-note-chip');
      if(anchor && anchor.parentNode) anchor.parentNode.insertBefore(b, anchor.nextSibling); else verse.appendChild(b);
    });
  }
  function hook(){
    if(typeof window._loadChapterCore !== 'function' || window._loadChapterCore.__mv) return false;
    var orig = window._loadChapterCore;
    window._loadChapterCore = function(){ var r = orig.apply(this, arguments); setTimeout(decorate, 0); setTimeout(decorate, 900); return r; };
    window._loadChapterCore.__mv = true; Object.keys(orig).forEach(function(k){ if(!(k in window._loadChapterCore)) window._loadChapterCore[k] = orig[k]; });
    return true;
  }

  window.showManuscriptDifferences = showList;
  window.showManuscriptVariant = showOne;
  window.toggleVariantMarkers = function(){
    var on = !enabled();
    try{ localStorage.setItem(KEY, on ? '1' : '0'); }catch(e){}
    var b = document.getElementById('mvToggleBtn'); if(b) b.setAttribute('aria-pressed', on ? 'true' : 'false');
    decorate();
    if(window._swrvToast) window._swrvToast(on ? '≠ Manuscript markers shown on verses' : 'Manuscript markers hidden');
  };

  function boot(){
    var tries = 0;
    (function wait(){ if(!hook() && !(window._loadChapterCore && window._loadChapterCore.__mv) && tries++ < 50) setTimeout(wait, 200); else decorate(); })();
    var b = document.getElementById('mvToggleBtn'); if(b) b.setAttribute('aria-pressed', enabled() ? 'true' : 'false');
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
