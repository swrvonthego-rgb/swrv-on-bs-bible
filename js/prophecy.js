// SWRV Kingdom Bible — Prophecy & Fulfillment screen
// Browses data/prophecy-fulfillment.js (Old Testament promise → New Testament
// fulfillment) by theme, with both passages' text side by side on demand.
(function(){
  'use strict';
  var THEMES = { all:'All', messiah:'Messiah', kingship:'King & throne', resurrection:'Resurrection', second_coming:'Second coming',
    holy_spirit:'Holy Spirit', covenant:'Covenant', kingdom_of_god:'Kingdom of God', sacrifice:'Sacrifice', suffering:'Suffering',
    temple:'Temple', exodus_pattern:'Exodus pattern', kingdom_priesthood:'Kingdom of priests', prayer:'Prayer' };
  var current = 'all';
  function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
  function data(){ return window.PROPHECY_FULFILLMENT || []; }
  function slugOf(name){
    var n = String(name||'').replace(/\s+/g,'').toLowerCase(); if(n === 'psalm') n = 'psalms';
    var b = (window.BIBLE_INDEX||[]).find(function(x){ return x.slug.toLowerCase()===n || String(x.display||'').replace(/\s+/g,'').toLowerCase()===n; });
    return b ? b.slug : null;
  }
  // "Isaiah 53:4-6" / "Psalm 22:16" / "Joel 2:28-32" → text of those verses
  function passageText(ref, cb){
    var m = String(ref).match(/^(.+?)\s+(\d+):(\d+)(?:\s*[-–]\s*(\d+))?/);
    if(!m){ var cm = String(ref).match(/^(.+?)\s+(\d+)(?:\s*[-–]\s*\d+)?$/); if(!cm) return cb(''); m = [ref, cm[1], cm[2], '1', '3']; }   // whole chapter(s): show its opening
    var slug = slugOf(m[1]); if(!slug) return cb('');
    var ch = +m[2], a = +m[3], z = m[4] ? +m[4] : a;
    function read(){
      var bk = (window.BIBLE && window.BIBLE[slug]) || (slug === 'Genesis' && window.GENESIS);
      var vs = bk && bk[ch] && bk[ch].verses, out = [];
      for(var v = a; v <= Math.min(z, a + 8); v++){
        var x = vs && vs[v]; if(!x) continue;
        out.push('<sup>' + v + '</sup> ' + esc((x.sources && x.sources.BSB && x.sources.BSB.text) || x.synthesized || x.text || ''));
      }
      cb(out.join(' ') + (z > a + 8 ? ' …' : ''));
    }
    if((window.BIBLE && window.BIBLE[slug]) || (slug === 'Genesis' && window.GENESIS)) read();
    else if(typeof window._loadBookScript === 'function') window._loadBookScript(slug, read); else read();
  }

  function ensure(){
    var el = document.getElementById('pfPanel'); if(el) return el;
    el = document.createElement('div');
    el.id = 'pfPanel'; el.className = 'today-panel'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); el.setAttribute('aria-label','Prophecy and fulfillment');
    el.innerHTML = '<div class="today-backdrop" data-close="1"></div><div class="today-card"><div class="today-head"><h2>Prophecy &amp; Fulfillment</h2><button class="today-x" data-close="1" aria-label="Close">✕</button></div><div id="pfBody"></div></div>';
    el.addEventListener('click', function(e){
      if(e.target.getAttribute('data-close')) el.classList.remove('show');
      var t = e.target.closest && e.target.closest('[data-pf-theme]'); if(t){ current = t.getAttribute('data-pf-theme'); render(); }
      var o = e.target.closest && e.target.closest('[data-pf-open]'); if(o) toggle(o.getAttribute('data-pf-open'));
      var g = e.target.closest && e.target.closest('[data-pf-go]'); if(g){ el.classList.remove('show'); var r = g.getAttribute('data-pf-go').replace(/\s*[-–]\s*\d+$/, ''); if(!/:\d+$/.test(r)) r += ':1'; if(window.navigateToRef) window.navigateToRef(r); }
    });
    document.addEventListener('keydown', function(e){ if(e.key === 'Escape' && el.classList.contains('show')) el.classList.remove('show'); });
    document.body.appendChild(el);
    return el;
  }
  function render(){
    var list = data(), counts = {};
    list.forEach(function(p){ counts[p.theme] = (counts[p.theme]||0) + 1; });
    var h = ['<p class="mv-p">Old Testament promises and the New Testament passages that point back to them. Tap a pair to read both side by side.</p>'];
    h.push('<div class="cc-books">' + Object.keys(THEMES).filter(function(k){ return k === 'all' || counts[k]; }).map(function(k){
      return '<button class="woven-chip' + (k === current ? ' on' : '') + '" data-pf-theme="' + k + '">' + esc(THEMES[k]) + ' ' + (k === 'all' ? list.length : counts[k]) + '</button>'; }).join('') + '</div>');
    list.filter(function(p){ return current === 'all' || p.theme === current; }).forEach(function(p){
      h.push('<div class="pf-pair" id="pf-' + esc(p.id) + '"><button class="pf-head" data-pf-open="' + esc(p.id) + '" aria-expanded="false">' +
        '<span class="pf-topic">' + esc(p.topic) + '</span><span class="pf-refs">' + esc(p.prophecy) + ' → ' + esc(p.fulfillment) + '</span></button>' +
        '<div class="pf-body" hidden><div class="mv-grid">' +
          '<div class="mv-col"><div class="mv-col-label">Promise</div><div class="mv-col-sub"><button class="woven-ref" data-pf-go="' + esc(p.prophecy) + '">' + esc(p.prophecy) + '</button></div><div class="mv-col-text" data-pf-text="a">Loading…</div></div>' +
          '<div class="mv-col"><div class="mv-col-label">Fulfillment</div><div class="mv-col-sub"><button class="woven-ref" data-pf-go="' + esc(p.fulfillment) + '">' + esc(p.fulfillment) + '</button></div><div class="mv-col-text" data-pf-text="b">Loading…</div></div>' +
        '</div>' + (p.note ? '<p class="mv-p">' + esc(p.note) + '</p>' : '') + '</div></div>');
    });
    document.getElementById('pfBody').innerHTML = h.join('');
  }
  function toggle(id){
    var box = document.getElementById('pf-' + id); if(!box) return;
    var body = box.querySelector('.pf-body'), head = box.querySelector('.pf-head'), open = body.hasAttribute('hidden');
    if(open) body.removeAttribute('hidden'); else body.setAttribute('hidden','');
    head.setAttribute('aria-expanded', open ? 'true' : 'false');
    if(open && !box._loaded){
      box._loaded = true;
      var p = data().find(function(x){ return x.id === id; });
      passageText(p.prophecy, function(t){ box.querySelector('[data-pf-text="a"]').innerHTML = t || 'Open the passage to read it.'; });
      passageText(p.fulfillment, function(t){ box.querySelector('[data-pf-text="b"]').innerHTML = t || 'Open the passage to read it.'; });
    }
  }
  window.openProphecyFulfillment = function(theme){
    current = THEMES[theme] ? theme : 'all';
    var el = ensure(); render(); el.classList.add('show');
    try{ window.closeMoreMenu && window.closeMoreMenu(); }catch(e){}
  };
})();
