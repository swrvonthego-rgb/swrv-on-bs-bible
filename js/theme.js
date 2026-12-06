// SWRV Kingdom Bible — theme picker
// Named themes with live previews, plus "Match my phone" (follows the
// device's light/dark setting and switches automatically at sunset if the
// phone does). Saved as swrv_theme = theme name or "auto".
(function(){
  'use strict';
  var THEMES = [
    { id:'vintage',   name:'Parchment',       mode:'light', blurb:'Warm tan paper, easy on the eyes by day.' },
    { id:'earth',     name:'Stone',           mode:'light', blurb:'Soft grey-tan, calm and low-glare.' },
    { id:'luxe',      name:'Royal Night',     mode:'dark',  blurb:'Black and gold for evening reading.' },
    { id:'sonic',     name:'Midnight Violet', mode:'dark',  blurb:'Deep violet with amber accents.' },
    { id:'cyberpunk', name:'Neon',            mode:'dark',  blurb:'High-contrast cyan on black.' }
  ];
  var AUTO_LIGHT = 'vintage', AUTO_DARK = 'luxe';
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function saved(){ try{ return localStorage.getItem('swrv_theme') || 'vintage'; }catch(e){ return 'vintage'; } }
  function resolve(pref){ return pref === 'auto' ? (mq && mq.matches ? AUTO_DARK : AUTO_LIGHT) : pref; }
  function byId(id){ for(var i=0;i<THEMES.length;i++) if(THEMES[i].id===id) return THEMES[i]; return null; }

  function syncStatusBar(){
    var bg = getComputedStyle(document.body).getPropertyValue('--bg').trim();
    var m = document.querySelector('meta[name="theme-color"]');
    if(m && bg) m.setAttribute('content', bg);
  }
  function apply(pref, announce){
    var id = resolve(pref);
    if(!byId(id)) id = 'vintage';
    document.body.dataset.theme = id;
    try{ localStorage.setItem('swrv_theme', pref); }catch(e){}
    syncStatusBar();
    if(announce && window._swrvToast) window._swrvToast(pref === 'auto' ? 'Matching your phone — ' + byId(id).name : byId(id).name + ' theme');
    render();
  }
  if(mq){
    var onChange = function(){ if(saved() === 'auto') apply('auto'); };
    if(mq.addEventListener) mq.addEventListener('change', onChange); else if(mq.addListener) mq.addListener(onChange);
  }

  // Swatch colours are read from the real theme CSS so previews never drift.
  function swatch(id){
    var probe = document.createElement('div');
    probe.setAttribute('data-theme', id);
    probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none';
    document.body.appendChild(probe);
    var cs = getComputedStyle(probe);
    var out = { bg:cs.getPropertyValue('--bg').trim(), bg2:cs.getPropertyValue('--bg-2').trim(), fg:cs.getPropertyValue('--fg').trim(), gold:cs.getPropertyValue('--gold').trim(), red:cs.getPropertyValue('--red-letter').trim() };
    probe.remove();
    return out;
  }
  function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;'); }

  function ensure(){
    var el = document.getElementById('themePanel');
    if(el) return el;
    el = document.createElement('div');
    el.id = 'themePanel'; el.className = 'today-panel'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); el.setAttribute('aria-label','Choose a theme');
    el.innerHTML = '<div class="today-backdrop" data-close="1"></div><div class="today-card"><div class="today-head"><h2>Theme</h2><button class="today-x" data-close="1" aria-label="Close">✕</button></div><div id="themeBody"></div></div>';
    el.addEventListener('click', function(e){
      if(e.target.getAttribute('data-close')) close();
      var b = e.target.closest && e.target.closest('[data-theme-pick]');
      if(b) apply(b.getAttribute('data-theme-pick'), true);
    });
    document.addEventListener('keydown', function(e){ if(e.key==='Escape' && el.classList.contains('show')) close(); });
    document.body.appendChild(el);
    return el;
  }
  function card(id, title, blurb, sel, sw){
    return '<button class="theme-opt'+(sel?' sel':'')+'" data-theme-pick="'+id+'" aria-pressed="'+sel+'">'
      + '<span class="theme-prev" style="background:'+sw.bg+';color:'+sw.fg+';border-color:'+sw.gold+'">'
      +   '<span class="theme-prev-h" style="color:'+sw.gold+'">John 1</span>'
      +   '<span class="theme-prev-t">In the beginning was the <span style="color:'+sw.red+'">Word</span></span>'
      +   '<span class="theme-prev-bar" style="background:'+sw.bg2+'"><i style="background:'+sw.gold+'"></i></span>'
      + '</span>'
      + '<span class="theme-meta"><b>'+esc(title)+'</b><small>'+esc(blurb)+'</small></span>'
      + '<span class="theme-check" aria-hidden="true">'+(sel?'✓':'')+'</span></button>';
  }
  function render(){
    var body = document.getElementById('themeBody'); if(!body) return;
    var pref = saved(), cur = resolve(pref), h = [];
    var autoSw = swatch(cur);
    h.push('<div class="today-label">Automatic</div>');
    h.push(card('auto', 'Match my phone', 'Parchment by day, Royal Night when your phone is in dark mode' + (pref==='auto' ? ' — now ' + (byId(cur)||{}).name : '') + '.', pref==='auto', autoSw));
    ['light','dark'].forEach(function(mode){
      h.push('<div class="today-label" style="margin-top:14px">'+(mode==='light'?'Light':'Dark')+'</div>');
      THEMES.filter(function(t){ return t.mode===mode; }).forEach(function(t){ h.push(card(t.id, t.name, t.blurb, pref===t.id, swatch(t.id))); });
    });
    h.push('<p class="today-hint" style="margin:12px 2px 4px">Tip: “Match my phone” switches to the dark theme automatically when your phone goes dark at night.</p>');
    body.innerHTML = h.join('');
  }
  function open(){ var el = ensure(); render(); el.classList.add('show'); try{ window.closeMoreMenu && window.closeMoreMenu(); }catch(e){} }
  function close(){ var el = document.getElementById('themePanel'); if(el) el.classList.remove('show'); }

  window.openThemePicker = open;
  window.setTheme = function(pref){ apply(pref); };
  // Old one-tap cycle still works (keyboard users / existing links).
  window.cycleTheme = function(){
    var ids = THEMES.map(function(t){ return t.id; }), cur = resolve(saved());
    apply(ids[(ids.indexOf(cur)+1) % ids.length], true);
  };

  apply(saved());
})();
