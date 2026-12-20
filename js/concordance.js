// SWRV Kingdom Bible — "Every verse with this word" (original-language concordance)
// Adds a button under the Strong's number in the Study sheet's Define tab, and
// window.showConcordance('G26'). Data (data/concordance.js) loads on first use.
(function(){
  'use strict';
  var FILE = 'data/concordance.js?v=20261220cc1';
  function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
  function load(cb){
    if(window.SWRV_CONCORDANCE) return cb();
    var s = document.createElement('script'); s.src = FILE; s.async = true;
    s.onload = function(){ cb(); }; s.onerror = function(){ cb(new Error('load')); }; document.head.appendChild(s);
  }
  function norm(id){ var m = String(id||'').toUpperCase().match(/^([HG])0*(\d+)/); return m ? m[1] + m[2] : null; }
  function decode(b36){ var n = parseInt(b36, 36); return { b: Math.floor(n / 1e6), c: Math.floor((n % 1e6) / 1000), v: n % 1000 }; }
  function display(slug){ var b = (window.BIBLE_INDEX||[]).find(function(x){ return x.slug === slug; }); return b ? b.display : slug; }
  function lexInfo(id){
    var heb = id[0] === 'H', L = heb ? (window.STRONGS_HEB && window.STRONGS_HEB[id]) : (window.STRONGS_GRK && window.STRONGS_GRK[id.slice(1)]);
    if(!L) return '';
    var lemma = L.lemma || L.grk || '', xl = L.xlit || L.translit || '', def = (L.strongs_def || L.def || '').trim();
    return '<p class="cc-lemma"><span class="cc-orig">' + esc(lemma) + '</span> ' + (xl ? '<i>' + esc(xl) + '</i>' : '') + (def ? ' — ' + esc(def.slice(0, 160)) : '') + '</p>';
  }

  function ensureSheet(){
    var el = document.getElementById('ccPanel'); if(el) return el;
    el = document.createElement('div');
    el.id = 'ccPanel'; el.className = 'today-panel'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); el.setAttribute('aria-label','Every verse with this word');
    el.innerHTML = '<div class="today-backdrop" data-close="1"></div><div class="today-card"><div class="today-head"><h2 id="ccTitle">Concordance</h2><button class="today-x" data-close="1" aria-label="Close">✕</button></div><div id="ccBody"></div></div>';
    el.addEventListener('click', function(e){
      if(e.target.getAttribute('data-close')) el.classList.remove('show');
      var r = e.target.closest && e.target.closest('[data-cc-ref]');
      if(r){ el.classList.remove('show'); var st = document.getElementById('studySheet'); if(st && st.classList.contains('open') && window.closeStudySheet) window.closeStudySheet(); if(window.navigateToRef) window.navigateToRef(r.getAttribute('data-cc-ref')); }
      var bk = e.target.closest && e.target.closest('[data-cc-book]');
      if(bk){ var sec = document.getElementById('cc-' + bk.getAttribute('data-cc-book')); if(sec) sec.scrollIntoView({behavior:'smooth', block:'start'}); }
    });
    document.addEventListener('keydown', function(e){ if(e.key === 'Escape' && el.classList.contains('show')) el.classList.remove('show'); });
    document.body.appendChild(el);
    return el;
  }

  function show(rawId){
    var id = norm(rawId); if(!id) return;
    var el = ensureSheet();
    document.getElementById('ccTitle').textContent = 'Every verse with ' + id;
    document.getElementById('ccBody').innerHTML = '<p class="mv-p">Loading…</p>';
    el.classList.add('show');
    load(function(err){
      var C = window.SWRV_CONCORDANCE, row = C && C.w[id];
      if(err || !row){ document.getElementById('ccBody').innerHTML = '<p class="mv-p">No occurrences found for ' + esc(id) + '.</p>'; return; }
      var ids = row[0].split(','), byBook = {}, order = [];
      ids.forEach(function(x){ var d = decode(x), slug = C.books[d.b]; if(!byBook[slug]){ byBook[slug] = []; order.push(slug); } byBook[slug].push(d); });
      var renders = (row[1] || '').split('|').filter(Boolean).map(function(p){ var i = p.lastIndexOf(':'); return { en:p.slice(0,i), n:+p.slice(i+1) }; });
      var h = [];
      h.push(lexInfo(id));
      h.push('<p class="cc-sum"><b>' + ids.length + '</b> verse' + (ids.length === 1 ? '' : 's') + ' in <b>' + order.length + '</b> book' + (order.length === 1 ? '' : 's') + '</p>');
      if(renders.length) h.push('<div class="today-sec"><div class="today-label">How it is translated</div><p class="mv-p">' + renders.map(function(r){ return '“' + esc(r.en) + '” ×' + r.n; }).join(' · ') + '</p></div>');
      h.push('<div class="cc-books">' + order.map(function(slug){ return '<button class="woven-chip" data-cc-book="' + esc(slug) + '">' + esc(display(slug)) + ' ' + byBook[slug].length + '</button>'; }).join('') + '</div>');
      order.forEach(function(slug){
        h.push('<div class="today-sec" id="cc-' + esc(slug) + '"><div class="today-label">' + esc(display(slug)) + '</div><div class="cc-refs">' +
          byBook[slug].map(function(d){ var ref = display(slug) + ' ' + d.c + ':' + d.v; return '<button class="cc-ref" data-cc-ref="' + esc(ref) + '">' + d.c + ':' + d.v + '</button>'; }).join('') + '</div></div>');
      });
      h.push('<p class="mv-key">Counts come from the STEPBible word-by-word alignment (Tyndale House, Cambridge, CC BY 4.0). Tap a verse to open it.</p>');
      document.getElementById('ccBody').innerHTML = h.join('');
      var card = el.querySelector('.today-card'); if(card) card.scrollTop = 0;
    });
  }
  window.showConcordance = show;

  // Add the button under the Strong's number whenever the Define tab renders.
  function addButtons(root){
    (root || document).querySelectorAll('.sheet-used .lex-pill').forEach(function(pill){
      var row = pill.closest('.used-row'); if(!row || row.querySelector('.cc-btn')) return;
      var id = norm(pill.textContent); if(!id) return;
      var b = document.createElement('button');
      b.className = 'lex-pill cc-btn'; b.type = 'button';
      b.textContent = '📚 Every verse with this word';
      b.onclick = function(){ show(id); };
      row.appendChild(document.createTextNode(' ')); row.appendChild(b);
    });
  }
  function watch(){
    var body = document.getElementById('studySheetBody');
    if(!body){ return setTimeout(watch, 500); }
    new MutationObserver(function(){ addButtons(body); }).observe(body, { childList:true, subtree:true });
    addButtons(body);
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch); else watch();
})();
