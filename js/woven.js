// SWRV Kingdom Bible — "Woven readings"
// Places the Book of Enoch, the Septuagint/Apocrypha additions and a
// "Before the Beginning" prologue inline, at the exact verse where each one
// belongs in the story — collapsed by default and always labeled with its
// status, so a reader never confuses a companion text with the canon.
(function(){
  'use strict';
  function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

  var STATUS = {
    enoch: '1 Enoch · Not in Jewish, Protestant or Catholic Bibles; Scripture in the Ethiopian Orthodox Church. Quoted in Jude 14–15; Aramaic copies were found among the Dead Sea Scrolls (Cave 4).',
    lxx:   'Septuagint / Apocrypha · In the Greek Old Testament used by the apostles; Scripture for Catholic and Orthodox Christians; printed between the Testaments in the 1611 King James Bible; not in the Hebrew Bible.',
    manasseh: 'Prayer of Manasseh · Found with the Odes in some Septuagint manuscripts; in the Orthodox Bible and the 1611 KJV Apocrypha; an appendix in Catholic Bibles; not in the Hebrew Bible.',
    prologue: 'Scripture overview · Gathered from passages across the Bible that look back before creation.'
  };

  // Each entry: where it goes, what it is, why it belongs there, and where its text lives.
  var WOVEN = [
    { at:'Genesis 1:1', before:true, kind:'prologue', title:'Before the Beginning',
      why:'Genesis 1 opens with creation, but other passages lift the curtain on what came before: the Word with God (John 1:1-3), Wisdom beside him (Proverbs 8:22-31), angels singing as the earth\'s foundations were laid (Job 38:4-7), and a plan of redemption "before the foundation of the world" (Ephesians 1:4; Revelation 13:8).',
      refs:['John 1:1','Proverbs 8:22','Job 38:4','Psalm 90:2','Ephesians 1:4','Revelation 13:8'], modal:'prehistory' },
    { at:'Genesis 5:24', kind:'enoch', title:'1 Enoch 1 — the book that carries Enoch\'s name',
      why:'Genesis gives Enoch three sentences: he "walked with God, and he was not, for God took him." The Book of Enoch opens with his vision of judgment — and verse 9 is the passage Jude quotes word-for-word (Jude 14-15).',
      src:{ g:'ENOCH', file:'data/enoch.js', path:['Watchers','1'] }, label:'1 Enoch 1:1-9' },
    { at:'Genesis 6:4', kind:'enoch', title:'1 Enoch 6–8 — the Watchers descend',
      why:'Genesis 6:1-4 is four verses long. The earliest Jewish expansion of it is 1 Enoch 6–16: two hundred angels ("Watchers") descend on Mount Hermon, take wives, father the giants, and teach forbidden arts — the violence that brings the Flood. 2 Peter 2:4 and Jude 6 assume readers know this story.',
      src:{ g:'ENOCH', file:'data/enoch.js', path:['Watchers','3'] }, label:'1 Enoch 6–8' },
    { at:'Genesis 6:5', kind:'enoch', title:'1 Enoch 9–10 — the archangels intercede; Azazel is bound',
      why:'Before Genesis 6:5 says God saw the wickedness of humanity, Enoch describes Michael, Gabriel, Raphael and Uriel bringing the earth\'s cry before God, and God ordering the rebels bound until judgment — the background to Leviticus 16\'s "goat for Azazel".',
      src:{ g:'ENOCH', file:'data/enoch.js', path:['Watchers','4'] }, label:'1 Enoch 9–10' },
    { at:'2 Kings 17:6', kind:'lxx', title:'Tobit 1 — a faithful family in the Assyrian exile',
      why:'Here the northern tribes are carried off to Assyria. The Book of Tobit is set among exactly these exiles, following a man of the tribe of Naphtali who keeps God\'s law far from home.',
      src:{ g:'TOBIT', file:'data/apocrypha-tobit.js', path:['1'] }, label:'Tobit 1' },
    { at:'2 Chronicles 33:13', kind:'manasseh', title:'The Prayer of Manasseh',
      why:'Chronicles says Manasseh, Judah\'s worst king, humbled himself in captivity and prayed — and that his prayer is recorded elsewhere (33:18-19). This is the prayer tradition preserved under his name.',
      src:{ g:'MANASSEH', file:'data/apocrypha-manasseh.js', path:['1'] }, label:'Prayer of Manasseh' },
    { at:'Jeremiah 45:5', kind:'lxx', title:'Baruch 1 — Jeremiah\'s scribe in exile',
      why:'Jeremiah 45 is God\'s word to Baruch, Jeremiah\'s secretary. The Book of Baruch, attributed to him, is a confession and prayer of the exiles in Babylon.',
      src:{ g:'BARUCH', file:'data/apocrypha-baruch.js', path:['1'] }, label:'Baruch 1' },
    { at:'Daniel 3:23', kind:'lxx', title:'The Prayer of Azariah & Song of the Three — inside the furnace',
      why:'This is not a guess at placement: in the Greek Septuagint these 68 verses stand exactly here, between Daniel 3:23 and 3:24 — the prayer and hymn the three young men sing while walking in the fire.',
      src:{ g:'AZARIAH', file:'data/apocrypha-azariah.js', path:['1'] }, label:'Daniel 3 (Greek additions)' },
    { at:'Malachi 4:6', kind:'lxx', title:'Between the Testaments — 1 Maccabees 1',
      why:'The Old Testament ends here; Matthew opens about 400 years later. 1 Maccabees tells what happened in between: Alexander the Great, the Greek kings, Antiochus IV desecrating the Temple, and the Jewish revolt — the world Jesus is born into.',
      src:{ g:'MACCABEES1', file:'data/apocrypha-1maccabees.js', path:['1'] }, label:'1 Maccabees 1' },
    { at:'John 10:22', kind:'lxx', title:'The Feast of Dedication = Hanukkah (1 Maccabees 4)',
      why:'Jesus walks in the Temple at "the Feast of Dedication". That feast began when Judas Maccabeus cleansed and rededicated the Temple in 164 BC — told in 1 Maccabees 4:36-59.',
      src:{ g:'MACCABEES1', file:'data/apocrypha-1maccabees.js', path:['4'], from:36, to:59 }, label:'1 Maccabees 4:36-59' },
    { at:'Hebrews 11:35', kind:'lxx', title:'"Others were tortured… to gain a better resurrection" (2 Maccabees 7)',
      why:'Hebrews\' hall of faith points to the martyrs of the Maccabean era — most famously a mother and her seven sons who died rather than break God\'s law, confessing hope in the resurrection.',
      src:{ g:'MACCABEES2', file:'data/apocrypha-2maccabees.js', path:['7'] }, label:'2 Maccabees 7' },
    { at:'Jude 1:14', kind:'enoch', title:'The words Jude quotes — 1 Enoch 1:9',
      why:'Jude introduces this quotation as Enoch\'s prophecy. Here is the passage in the Book of Enoch it comes from.',
      src:{ g:'ENOCH', file:'data/enoch.js', path:['Watchers','1'], from:9, to:9 }, label:'1 Enoch 1:9' }
  ];

  function slugOf(name){
    name = String(name||'').replace(/\s+/g,'').toLowerCase(); if(name==='psalm') name='psalms';
    var b = (window.BIBLE_INDEX||[]).find(function(x){ return x.slug.toLowerCase()===name || String(x.display||'').replace(/\s+/g,'').toLowerCase()===name; });
    return b ? b.slug : null;
  }
  function loadScript(src, cb){
    var s = document.createElement('script'); s.src = src; s.async = true;
    s.onload = cb; s.onerror = cb; document.head.appendChild(s);
  }
  function textOf(src, cb){
    function read(){
      var node = window[src.g];
      (src.path||[]).forEach(function(k){ node = node && node[k]; });
      if(!node || typeof node !== 'object') return cb('');
      var keys = Object.keys(node).map(Number).filter(function(n){ return !isNaN(n); }).sort(function(a,b){ return a-b; });
      if(src.from) keys = keys.filter(function(n){ return n >= src.from && n <= (src.to||n); });
      cb(keys.map(function(n){ return '<sup>'+n+'</sup> '+esc(node[n]); }).join(' '));
    }
    if(window[src.g]) read(); else loadScript(src.file, read);
  }

  function render(item){
    var box = document.createElement('div');
    box.className = 'woven woven-' + item.kind;
    var badge = item.kind==='enoch' ? '📜 1 Enoch' : (item.kind==='prologue' ? '✨ Prologue' : '📜 Septuagint');
    box.innerHTML =
      '<button class="woven-head" aria-expanded="false"><span class="woven-badge">'+badge+'</span><span class="woven-title">'+esc(item.title)+'</span><span class="woven-caret" aria-hidden="true">▾</span></button>'
      + '<div class="woven-body" hidden><p class="woven-why">'+esc(item.why)+'</p>'
      + (item.refs ? '<p class="woven-refs">'+item.refs.map(function(r){ return '<button class="woven-ref" data-ref="'+esc(r)+'">'+esc(r)+'</button>'; }).join(' ')+'</p>' : '')
      + (item.src ? '<div class="woven-text"><div class="woven-label">'+esc(item.label||'')+'</div><div class="woven-verses">Loading…</div></div>' : '')
      + (item.modal ? '<button class="woven-open">Read “Before Genesis” in full →</button>' : '')
      + '<p class="woven-status">'+esc(STATUS[item.kind]||'')+'</p></div>';
    var head = box.querySelector('.woven-head'), body = box.querySelector('.woven-body'), loaded = false;
    head.onclick = function(){
      var open = body.hasAttribute('hidden');
      if(open) body.removeAttribute('hidden'); else body.setAttribute('hidden','');
      head.setAttribute('aria-expanded', open ? 'true' : 'false');
      box.classList.toggle('open', open);
      if(open && item.src && !loaded){ loaded = true; textOf(item.src, function(html){ var v = box.querySelector('.woven-verses'); if(v) v.innerHTML = html || 'This passage is available in the Library (More → Library).'; }); }
    };
    box.querySelectorAll('.woven-ref').forEach(function(b){ b.onclick = function(){ if(window.navigateToRef) window.navigateToRef(b.getAttribute('data-ref')); }; });
    var mo = box.querySelector('.woven-open'); if(mo) mo.onclick = function(){ if(window.showModal) window.showModal(item.modal); };
    return box;
  }

  function decorate(){
    var slug = window.currentBook, ch = +window.currentChapter;
    WOVEN.forEach(function(item){
      var m = item.at.match(/^(.+?)\s+(\d+):(\d+)$/); if(!m) return;
      if(slugOf(m[1]) !== slug || +m[2] !== ch) return;
      var el = document.querySelector('.verse[id$="_' + ch + '_' + m[3] + '"]');
      if(!el || document.querySelector('[data-woven="' + item.at + '"]')) return;
      var node = render(item); node.setAttribute('data-woven', item.at);
      el.parentNode.insertBefore(node, item.before ? el : el.nextSibling);
    });
  }
  window.SWRV_wovenDecorate = decorate;
  window.SWRV_WOVEN = WOVEN;
})();
