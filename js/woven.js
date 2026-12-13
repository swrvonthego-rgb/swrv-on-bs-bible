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
    jubilees: 'Book of Jubilees · Not in Jewish, Protestant or Catholic Bibles; Scripture in the Ethiopian Orthodox Church. Copies were found among the Dead Sea Scrolls. A retelling, so weigh it against the Bible text.',
    dss: 'Dead Sea Scrolls · Not Scripture. A Qumran community writing, shown here as a scholarly paraphrase, not a word for word translation.',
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
      src:{ g:'ENOCH', file:'data/enoch.js', path:['Watchers','1'], from:9, to:9 }, label:'1 Enoch 1:9' },
    { at:'Genesis 2:3', kind:'jubilees', title:'Jubilees 2: the Sabbath',
      why:'Jubilees expands on the day God rested and ties it to Israel.',
      src:{ g:'JUBILEES', file:'data/jubilees.js', path:['2'], from:17, to:33 }, label:'Jubilees 2:17-33' },
    { at:'Genesis 3:24', kind:'jubilees', title:'Jubilees 3: leaving the Garden',
      why:'A longer telling of the serpent, the judgment and the exit from Eden.',
      src:{ g:'JUBILEES', file:'data/jubilees.js', path:['3'], from:17, to:35 }, label:'Jubilees 3:17-35' },
    { at:'Genesis 4:16', kind:'jubilees', title:'Jubilees 4: Cain and Abel',
      why:'Adds family details around the first murder.',
      src:{ g:'JUBILEES', file:'data/jubilees.js', path:['4'], from:1, to:12 }, label:'Jubilees 4:1-12' },
    { at:'Genesis 5:24', kind:'jubilees', title:'Jubilees 4: what Enoch did',
      why:'Fills in the life of the man who walked with God.',
      src:{ g:'JUBILEES', file:'data/jubilees.js', path:['4'], from:16, to:26 }, label:'Jubilees 4:16-26' },
    { at:'Genesis 5:29', kind:'dss', title:'Genesis Apocryphon: Noah\'s birth',
      why:'Lamech is alarmed by his newborn son and questions his wife.',
      src:{ g:'DSS', file:'data/dead-sea-scrolls.js', path:['Genesis Apocryphon','sections','II'] }, label:'Genesis Apocryphon, col. II' },
    { at:'Genesis 6:8', kind:'jubilees', title:'Jubilees 5: why the Flood came',
      why:'Retells the corruption of the earth and the judgment.',
      src:{ g:'JUBILEES', file:'data/jubilees.js', path:['5'], from:1, to:19 }, label:'Jubilees 5:1-19' },
    { at:'Genesis 6:9', kind:'dss', title:'Genesis Apocryphon: Noah speaks',
      why:'Noah tells the Flood story in his own voice.',
      src:{ g:'DSS', file:'data/dead-sea-scrolls.js', path:['Genesis Apocryphon','sections','VI-XVII'] }, label:'Genesis Apocryphon, col. VI-XVII' },
    { at:'Genesis 9:17', kind:'jubilees', title:'Jubilees 6: Noah\'s covenant',
      why:'Noah builds an altar and God makes covenant.',
      src:{ g:'JUBILEES', file:'data/jubilees.js', path:['6'], from:1, to:16 }, label:'Jubilees 6:1-16' },
    { at:'Genesis 9:27', kind:'jubilees', title:'Jubilees 7: Noah\'s vineyard',
      why:'A longer telling of the vineyard and what followed.',
      src:{ g:'JUBILEES', file:'data/jubilees.js', path:['7'], from:1, to:13 }, label:'Jubilees 7:1-13' },
    { at:'Genesis 11:9', kind:'jubilees', title:'Jubilees 10: the tower of Babel',
      why:'Adds how long they built and what became of the tower.',
      src:{ g:'JUBILEES', file:'data/jubilees.js', path:['10'], from:18, to:27 }, label:'Jubilees 10:18-27' },
    { at:'Genesis 11:28', kind:'jubilees', title:'Jubilees 12: Abram and the idols',
      why:'Abram challenges idol worship and Haran dies in the fire.',
      src:{ g:'JUBILEES', file:'data/jubilees.js', path:['12'], from:1, to:15 }, label:'Jubilees 12:1-15' },
    { at:'Genesis 12:3', kind:'jubilees', title:'Jubilees 12: Abram\'s prayer',
      why:'What Abram prayed around the time God called him.',
      src:{ g:'JUBILEES', file:'data/jubilees.js', path:['12'], from:16, to:27 }, label:'Jubilees 12:16-27' },
    { at:'Genesis 12:13', kind:'dss', title:'Genesis Apocryphon: Abram\'s dream',
      why:'Explains why Abram asked Sarai to call him her brother.',
      src:{ g:'DSS', file:'data/dead-sea-scrolls.js', path:['Genesis Apocryphon','sections','XIX'] }, label:'Genesis Apocryphon, col. XIX' },
    { at:'Genesis 12:20', kind:'dss', title:'Genesis Apocryphon: Sarai and Pharaoh',
      why:'Abram prays and Sarai is released.',
      src:{ g:'DSS', file:'data/dead-sea-scrolls.js', path:['Genesis Apocryphon','sections','XX'] }, label:'Genesis Apocryphon, col. XX' },
    { at:'Genesis 13:17', kind:'dss', title:'Genesis Apocryphon: walking the land',
      why:'Abram surveys the land God promised him.',
      src:{ g:'DSS', file:'data/dead-sea-scrolls.js', path:['Genesis Apocryphon','sections','XXI'] }, label:'Genesis Apocryphon, col. XXI' },
    { at:'Genesis 15:21', kind:'jubilees', title:'Jubilees 14: covenant night',
      why:'Retells the night God cut covenant with Abram.',
      src:{ g:'JUBILEES', file:'data/jubilees.js', path:['14'], from:1, to:20 }, label:'Jubilees 14:1-20' },
    { at:'Genesis 22:19', kind:'jubilees', title:'Jubilees 18: the binding of Isaac',
      why:'Shows the unseen side of the test.',
      src:{ g:'JUBILEES', file:'data/jubilees.js', path:['18'], from:1, to:18 }, label:'Jubilees 18:1-18' },
    { at:'Genesis 28:22', kind:'jubilees', title:'Jubilees 27: Jacob\'s ladder',
      why:'The dream at Bethel, retold.',
      src:{ g:'JUBILEES', file:'data/jubilees.js', path:['27'], from:19, to:27 }, label:'Jubilees 27:19-27' },
    { at:'Genesis 35:15', kind:'jubilees', title:'Jubilees 32: Jacob\'s second vision',
      why:'Adds a night vision at Bethel.',
      src:{ g:'JUBILEES', file:'data/jubilees.js', path:['32'], from:16, to:29 }, label:'Jubilees 32:16-29' },
    { at:'Genesis 37:35', kind:'jubilees', title:'Jubilees 34: Jacob mourns Joseph',
      why:'Links this grief to the Day of Atonement.',
      src:{ g:'JUBILEES', file:'data/jubilees.js', path:['34'], from:10, to:19 }, label:'Jubilees 34:10-19' },
    { at:'Exodus 25:9', kind:'dss', title:'Temple Scroll: God\'s dwelling',
      why:'A Qumran vision of how the sanctuary should be laid out.',
      src:{ g:'DSS', file:'data/dead-sea-scrolls.js', path:['Temple Scroll','sections','II-XIII'] }, label:'Temple Scroll, col. II-XIII' },
    { at:'Exodus 1:14', kind:'jubilees', title:'Jubilees 46: after Joseph',
      why:'Fills the gap between Joseph and the slavery.',
      src:{ g:'JUBILEES', file:'data/jubilees.js', path:['46'], from:1, to:16 }, label:'Jubilees 46:1-16' },
    { at:'Exodus 2:10', kind:'jubilees', title:'Jubilees 47: baby Moses',
      why:'Retells the river rescue.',
      src:{ g:'JUBILEES', file:'data/jubilees.js', path:['47'], from:1, to:9 }, label:'Jubilees 47:1-9' },
    { at:'Exodus 12:28', kind:'jubilees', title:'Jubilees 49: the Passover',
      why:'Rules and meaning of the Passover.',
      src:{ g:'JUBILEES', file:'data/jubilees.js', path:['49'], from:1, to:15 }, label:'Jubilees 49:1-15' },
    { at:'Exodus 14:31', kind:'jubilees', title:'Jubilees 48: behind the deliverance',
      why:'Tells the unseen fight over Israel.',
      src:{ g:'JUBILEES', file:'data/jubilees.js', path:['48'], from:1, to:14 }, label:'Jubilees 48:1-14' },
    { at:'Leviticus 23:44', kind:'dss', title:'Temple Scroll: the feast calendar',
      why:'Qumran added feasts for new grain, wine and oil.',
      src:{ g:'DSS', file:'data/dead-sea-scrolls.js', path:['Temple Scroll','sections','XVIII-XXIX'] }, label:'Temple Scroll, col. XVIII-XXIX' },
    { at:'Numbers 24:17', kind:'dss', title:'Damascus Document: the Star',
      why:'How Qumran read the star out of Jacob.',
      src:{ g:'DSS', file:'data/dead-sea-scrolls.js', path:['Damascus Document','sections','VII'] }, label:'Damascus Document, col. VII' },
    { at:'Deuteronomy 16:20', kind:'dss', title:'Temple Scroll: judges and justice',
      why:'Qumran expands the rules for judges.',
      src:{ g:'DSS', file:'data/dead-sea-scrolls.js', path:['Temple Scroll','sections','LI-LIII'] }, label:'Temple Scroll, col. LI-LIII' },
    { at:'Deuteronomy 17:20', kind:'dss', title:'Temple Scroll: the law of the king',
      why:'A much longer rulebook for the king.',
      src:{ g:'DSS', file:'data/dead-sea-scrolls.js', path:['Temple Scroll','sections','LVI-LIX'] }, label:'Temple Scroll, col. LVI-LIX' },
    { at:'Habakkuk 1:4', kind:'dss', title:'Qumran commentary: how long, Lord?',
      why:'The community read this cry as about their own day.',
      src:{ g:'DSS', file:'data/dead-sea-scrolls.js', path:['Pesher Habakkuk','sections','I-II'] }, label:'Pesher Habakkuk, col. I-II' },
    { at:'Habakkuk 1:11', kind:'dss', title:'Qumran commentary: the invaders',
      why:'They identify the invaders as the Kittim.',
      src:{ g:'DSS', file:'data/dead-sea-scrolls.js', path:['Pesher Habakkuk','sections','V-VI'] }, label:'Pesher Habakkuk, col. V-VI' },
    { at:'Habakkuk 2:3', kind:'dss', title:'Qumran commentary: write the vision',
      why:'Their take on the appointed time.',
      src:{ g:'DSS', file:'data/dead-sea-scrolls.js', path:['Pesher Habakkuk','sections','VII'] }, label:'Pesher Habakkuk, col. VII' },
    { at:'Habakkuk 2:11', kind:'dss', title:'Qumran commentary: ill gotten gain',
      why:'Applied to a figure they call the Wicked Priest.',
      src:{ g:'DSS', file:'data/dead-sea-scrolls.js', path:['Pesher Habakkuk','sections','VIII-IX'] }, label:'Pesher Habakkuk, col. VIII-IX' },
    { at:'Habakkuk 2:17', kind:'dss', title:'Qumran commentary: the violence repaid',
      why:'Judgment on the Wicked Priest.',
      src:{ g:'DSS', file:'data/dead-sea-scrolls.js', path:['Pesher Habakkuk','sections','XI'] }, label:'Pesher Habakkuk, col. XI' },
    { at:'Habakkuk 2:20', kind:'dss', title:'Qumran commentary: final judgment',
      why:'How they read the end of the chapter.',
      src:{ g:'DSS', file:'data/dead-sea-scrolls.js', path:['Pesher Habakkuk','sections','XII-XIII'] }, label:'Pesher Habakkuk, col. XII-XIII' }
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
    var badge = { enoch:'📜 1 Enoch', prologue:'✨ Prologue', jubilees:'📜 Jubilees', dss:'📜 Scrolls' }[item.kind] || '📜 Septuagint';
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
      var key = item.at + '|' + item.title;
      if(!el || Array.prototype.some.call(document.querySelectorAll('[data-woven]'), function(n){ return n.getAttribute('data-woven') === key; })) return;
      var node = render(item); node.setAttribute('data-woven', key);
      var ref = item.before ? el : el.nextSibling;
      while(!item.before && ref && ref.nodeType === 1 && ref.hasAttribute('data-woven')) ref = ref.nextSibling;
      el.parentNode.insertBefore(node, ref);
    });
  }
  window.SWRV_wovenDecorate = decorate;
  window.SWRV_WOVEN = WOVEN;
})();
