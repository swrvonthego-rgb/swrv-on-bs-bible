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
    prologue: 'Scripture overview · Gathered from passages across the Bible that look back before creation.',
    jubilees: 'Book of Jubilees · A Jewish retelling of Genesis–Exodus from about 160 BC. Scripture in the Ethiopian Orthodox Church; about 15 copies were found among the Dead Sea Scrolls; not in Jewish, Protestant or Catholic Bibles. Translation: R. H. Charles (1913).',
    dss: 'Dead Sea Scrolls · Written or copied at Qumran (c. 150 BC – AD 68). This is an ancient Jewish retelling or commentary, not a book of the Bible. [Brackets] mark the scroll column and lines; gaps are where the scroll is damaged.'
  };

  // Each entry: where it goes, what it is, why it belongs there, and where its text lives.
  var WOVEN = [
    { at:'Genesis 1:1', before:true, kind:'prologue', title:'Before the Beginning',
      why:'Genesis 1 opens with creation, but other passages lift the curtain on what came before: the Word with God (John 1:1-3), Wisdom beside him (Proverbs 8:22-31), angels singing as the earth\'s foundations were laid (Job 38:4-7), and a plan of redemption "before the foundation of the world" (Ephesians 1:4; Revelation 13:8).',
      refs:['John 1:1','Proverbs 8:22','Job 38:4','Psalm 90:2','Ephesians 1:4','Revelation 13:8'], modal:'prehistory',
      passages:[['John',1,1,3],['Proverbs',8,22,31],['Job',38,4,7],['Psalms',90,2,2],['Ephesians',1,4,4],['Revelation',13,8,8]] },
    { at:'Genesis 1:1', before:true, kind:'enoch', title:'1 Enoch 48:1–7 — named before the sun and stars were made',
      why:'The Book of Enoch\'s "Parables" also look back before creation: the Son of Man was named before the Lord of Spirits "before the sun and the signs were created, before the stars of the heaven were made," chosen and hidden "before the creation of the world." Compare John 1:1-3 and John 17:5, where Jesus speaks of the glory he had "before the world existed."',
      src:{ g:'ENOCH', file:'data/enoch.js', path:['Parables','2'], from:21, to:27 }, label:'1 Enoch 48:1–7', numOffset:-20, numPrefix:'48:' },
    { at:'Genesis 5:21', kind:'jubilees', title:'Jubilees 4:16–25 — Enoch the first scribe',
      why:'Yes — Jubilees knows and expands the Enoch tradition. Here it says Enoch was the first person to learn writing, recorded the signs of heaven and the calendar, saw visions of all history, testified against the Watchers, and was taken to Eden where he writes down the judgment of the world.',
      src:{ g:'JUBILEES', file:'data/jubilees.js', path:['4'], from:16, to:25 }, label:'Jubilees 4:16–25', numPrefix:'4:' },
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


  // ---- Dead Sea Scrolls texts, at the verse they retell or comment on ----
  var GA = ['Genesis Apocryphon','sections'], PH = ['Pesher Habakkuk','sections'];
  [
    ['Genesis 5:29', GA.concat('II'), 'Genesis Apocryphon col. II — Lamech fears Noah is a Watcher\'s child', 'Genesis gives one verse to Noah\'s birth. This Aramaic scroll from Cave 1 imagines Lamech\'s fear that the glowing newborn was fathered by a Watcher, and Enoch\'s reassurance.'],
    ['Genesis 9:1', GA.concat('VI-XVII'), 'Genesis Apocryphon cols. VI–XVII — Noah after the Flood', 'The scroll continues Noah\'s story: his righteousness, the flood, and the dividing of the earth among his sons.'],
    ['Genesis 12:10', GA.concat('XIX'), 'Genesis Apocryphon col. XIX — Abram\'s dream before Egypt', 'Genesis says Abram went down to Egypt because of famine. The scroll adds a dream of a cedar and a palm that explains why Abram asked Sarai to say she was his sister.'],
    ['Genesis 12:15', GA.concat('XX'), 'Genesis Apocryphon col. XX — Sarai\'s beauty and Pharaoh\'s affliction', 'The best-preserved part of the scroll: a poem on Sarai\'s beauty, Abram\'s prayer, and the plague on Pharaoh\'s house.'],
    ['Genesis 13:14', GA.concat('XXI'), 'Genesis Apocryphon col. XXI — Abram walks the promised land', 'After Lot leaves, God tells Abram to walk the land; the scroll narrates his journey across it.'],
    ['Habakkuk 1:2', PH.concat('I-II'), 'Pesher Habakkuk cols. I–II — "How long, O Lord?"', 'The Qumran community wrote a verse-by-verse commentary (pesher) on Habakkuk, reading it as being about their own day.'],
    ['Habakkuk 1:12', PH.concat('V-VI'), 'Pesher Habakkuk cols. V–VI — the Kittim', 'The scroll identifies the invading Chaldeans with the "Kittim" — most scholars think the Romans.'],
    ['Habakkuk 2:2', PH.concat('VII'), 'Pesher Habakkuk col. VII — "Write the vision"', 'Here the scroll says God revealed the mysteries of the prophets\' words to the community\'s Teacher of Righteousness.'],
    ['Habakkuk 2:5', PH.concat('VIII-IX'), 'Pesher Habakkuk cols. VIII–IX — the Wicked Priest', 'The scroll applies the arrogant man of 2:5 to a "Wicked Priest" who persecuted the community.'],
    ['Habakkuk 2:15', PH.concat('XI'), 'Pesher Habakkuk col. XI — the Day of Atonement confrontation', 'The scroll describes the Wicked Priest pursuing the Teacher on the community\'s Day of Atonement.'],
    ['Habakkuk 2:17', PH.concat('XII-XIII'), 'Pesher Habakkuk cols. XII–XIII — idols and final judgment', 'The commentary ends looking ahead to the day when idolaters are destroyed.']
  ].forEach(function(d){ WOVEN.push({ at:d[0], kind:'dss', title:d[2], why:d[3], src:{ g:'DSS', file:'data/dead-sea-scrolls.js', path:d[1] }, label:d[2].split(' — ')[0] }); });

  // ---- Book of Jubilees, chapter by chapter, beside the story it retells ----
  [
    ['Genesis 1:1',[2],'creation in six days, the angels, and the first Sabbath', 'Jubilees retells creation day by day and adds what Genesis leaves unsaid: on the very first day God created the angels — the angels of the presence, of sanctification, of fire, wind, clouds and seasons (2:2) — and he gives the Sabbath to Israel as the sign the angels already keep (2:17-21).'], ['Genesis 2:4',[3],'Eden, the fall, and leaving the garden'],
    ['Genesis 4:1',[4],'Cain and Abel, Seth, and Enoch the scribe'], ['Genesis 6:1',[5],'the Watchers, the giants, and the Flood decreed'],
    ['Genesis 8:15',[6],'the covenant with Noah and the calendar'], ['Genesis 9:20',[7],'Noah\'s vineyard and his last words'],
    ['Genesis 10:1',[8,9],'the nations and Noah dividing the earth'], ['Genesis 11:1',[10],'Babel, and Noah\'s prayer against evil spirits'],
    ['Genesis 11:27',[11,12],'young Abram rejects his father\'s idols'], ['Genesis 12:1',[13],'Abram goes to Canaan and Egypt'],
    ['Genesis 15:1',[14],'the covenant between the pieces'], ['Genesis 17:1',[15],'circumcision and the covenant'],
    ['Genesis 18:1',[16],'the visitors, Sodom, and Isaac\'s birth'], ['Genesis 22:1',[17,18],'Mastema\'s challenge and the binding of Isaac'],
    ['Genesis 23:1',[19],'Sarah\'s death and Jacob\'s blessing'], ['Genesis 25:7',[20,21,22,23],'Abraham\'s final words and death'],
    ['Genesis 25:29',[24],'the birthright and Isaac in Gerar'], ['Genesis 27:1',[25,26],'Rebekah\'s counsel and the stolen blessing'],
    ['Genesis 28:10',[27],'Jacob\'s flight and the ladder'], ['Genesis 29:1',[28],'Leah, Rachel and the children of Jacob'],
    ['Genesis 31:1',[29],'Jacob leaves Laban'], ['Genesis 34:1',[30],'Dinah and Shechem'],
    ['Genesis 35:1',[31,32],'Bethel, Levi\'s priesthood and Judah\'s kingship'], ['Genesis 35:22',[33],'Reuben and Bilhah'],
    ['Genesis 36:1',[35,36,37,38],'the deaths of Rebekah and Isaac; Esau\'s war'], ['Genesis 37:1',[34],'Joseph sold; the Day of Atonement\'s origin'],
    ['Genesis 38:1',[41],'Judah and Tamar'], ['Genesis 39:1',[39],'Joseph in Potiphar\'s house'],
    ['Genesis 41:1',[40],'Joseph made ruler of Egypt'], ['Genesis 42:1',[42,43],'the brothers come to Egypt'],
    ['Genesis 46:1',[44,45],'Jacob goes down to Egypt'], ['Exodus 1:1',[46],'Israel enslaved'],
    ['Exodus 2:1',[47],'the birth of Moses'], ['Exodus 7:14',[48],'the plagues and Mastema'],
    ['Exodus 12:1',[49],'the Passover'], ['Exodus 20:8',[50],'the Sabbath'], ['Exodus 24:18',[1],'Moses on the mountain — how Jubilees says it was revealed']
  ].forEach(function(d){
    var nums = d[1], label = 'Jubilees ' + (nums.length > 1 ? nums[0] + '–' + nums[nums.length-1] : nums[0]);
    WOVEN.push({ at:d[0], before:true, kind:'jubilees', title:label + ' — ' + d[2],
      why: d[3] || 'Jubilees ("the Little Genesis") retells this part of the story, adding dates, angelic narration and details the Bible leaves out. Read it here alongside the chapter.',
      src:{ g:'JUBILEES', file:'data/jubilees.js', chapters:nums }, label:label });
  });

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
      if(src.chapters){
        var J = window[src.g]; if(!J) return cb('');
        return cb(src.chapters.map(function(n){
          var ch = J[n] || J[String(n)] || {};
          var ks = Object.keys(ch).map(Number).filter(function(k){ return !isNaN(k); }).sort(function(a,b){ return a-b; });
          return (src.chapters.length > 1 ? '<div class="woven-label">Chapter '+n+'</div>' : '') + ks.map(function(k){ return '<sup>'+n+':'+k+'</sup> '+esc(ch[k]); }).join(' ');
        }).join('<br><br>'));
      }
      var node = window[src.g];
      (src.path||[]).forEach(function(k){ node = node && node[k]; });
      if(!node || typeof node !== 'object') return cb('');
      var keys = Object.keys(node).map(Number).filter(function(n){ return !isNaN(n); }).sort(function(a,b){ return a-b; });
      if(src.from) keys = keys.filter(function(n){ return n >= src.from && n <= (src.to||n); });
      cb(keys.map(function(n){ return '<sup>'+(src.numPrefix||'')+(n+(src.numOffset||0))+'</sup> '+esc(node[n]); }).join(' '));
    }
    if(window[src.g]) read(); else loadScript(src.file, read);
  }

  // Load Bible passages ([book, chapter, fromVerse, toVerse]) and show the verse text.
  function loadPassages(list, cb){
    var out = new Array(list.length), left = list.length;
    list.forEach(function(p, i){
      function read(){
        var bk = (window.BIBLE && window.BIBLE[p[0]]) || (p[0]==='Genesis' && window.GENESIS);
        var ch = bk && bk[p[1]] && bk[p[1]].verses, parts = [];
        for(var v = p[2]; v <= p[3]; v++){
          var x = ch && ch[v]; if(!x) continue;
          parts.push('<sup>'+v+'</sup> '+esc((x.sources && x.sources.BSB && x.sources.BSB.text) || x.synthesized || x.text || ''));
        }
        var name = (window.BIBLE_INDEX||[]).find(function(b){ return b.slug===p[0]; });
        var ref = (name ? name.display : p[0]) + ' ' + p[1] + ':' + p[2] + (p[3] > p[2] ? '–' + p[3] : '');
        out[i] = '<p class="woven-passage"><button class="woven-ref" data-ref="'+esc((name?name.display:p[0])+' '+p[1]+':'+p[2])+'">'+esc(ref)+'</button> '+parts.join(' ')+'</p>';
        if(--left === 0){ cb(out.join('')); }
      }
      if((window.BIBLE && window.BIBLE[p[0]]) || (p[0]==='Genesis' && window.GENESIS)) read();
      else if(typeof window._loadBookScript === 'function') window._loadBookScript(p[0], read);
      else read();
    });
  }

  function render(item){
    if(item.src && item.numOffset != null){ item.src.numOffset = item.numOffset; item.src.numPrefix = item.numPrefix; }
    if(item.src && item.numPrefix && item.numOffset == null){ item.src.numPrefix = item.numPrefix; }
    var box = document.createElement('div');
    box.className = 'woven woven-' + item.kind;
    var badge = { enoch:'📜 1 Enoch', prologue:'✨ Prologue', jubilees:'📜 Jubilees', dss:'📜 Dead Sea Scroll' }[item.kind] || '📜 Septuagint';
    box.innerHTML =
      '<button class="woven-head" aria-expanded="false"><span class="woven-badge">'+badge+'</span><span class="woven-title">'+esc(item.title)+'</span><span class="woven-caret" aria-hidden="true">▾</span></button>'
      + '<div class="woven-body" hidden><p class="woven-why">'+esc(item.why)+'</p>'
      + (item.refs ? '<p class="woven-refs">'+item.refs.map(function(r){ return '<button class="woven-ref" data-ref="'+esc(r)+'">'+esc(r)+'</button>'; }).join(' ')+'</p>' : '')
      + (item.passages ? '<div class="woven-text woven-scripture"><div class="woven-label">From Scripture</div><div class="woven-passages">Loading…</div></div>' : '')
      + (item.src ? '<div class="woven-text"><div class="woven-label">'+esc(item.label||'')+'</div><div class="woven-verses">Loading…</div></div>' : '')
      + (item.modal ? '<button class="woven-open">Read “Before Genesis” in full →</button>' : '')
      + '<p class="woven-status">'+esc(STATUS[item.kind]||'')+'</p></div>';
    var head = box.querySelector('.woven-head'), body = box.querySelector('.woven-body'), loaded = false;
    head.onclick = function(){
      var open = body.hasAttribute('hidden');
      if(open) body.removeAttribute('hidden'); else body.setAttribute('hidden','');
      head.setAttribute('aria-expanded', open ? 'true' : 'false');
      box.classList.toggle('open', open);
      if(open && item.passages && !box._pl){ box._pl = true; loadPassages(item.passages, function(html){ var pv = box.querySelector('.woven-passages'); if(pv) pv.innerHTML = html; }); }
      if(open && item.src && !loaded){ loaded = true; textOf(item.src, function(html){ var v = box.querySelector('.woven-verses'); if(v) v.innerHTML = html || 'This passage is available in the Library (More → Library).'; }); }
    };
    box.addEventListener('click', function(e){ var b = e.target.closest && e.target.closest('.woven-ref'); if(b && window.navigateToRef) window.navigateToRef(b.getAttribute('data-ref')); });
    var mo = box.querySelector('.woven-open'); if(mo) mo.onclick = function(){ if(window.showModal) window.showModal(item.modal); };
    return box;
  }

  function wovenOpen(){ try{ return localStorage.getItem('swrv_woven_open') === '1'; }catch(e){ return false; } }
  function decorate(){
    var slug = window.currentBook, ch = +window.currentChapter;
    WOVEN.forEach(function(item, i){
      var m = item.at.match(/^(.+?)\s+(\d+):(\d+)$/); if(!m) return;
      if(slugOf(m[1]) !== slug || +m[2] !== ch) return;
      var el = document.querySelector('.verse[id$="_' + ch + '_' + m[3] + '"]');
      if(!el || document.querySelector('[data-woven-id="w' + i + '"]')) return;
      var node = render(item); node.setAttribute('data-woven', item.at); node.setAttribute('data-woven-id', 'w' + i);
      if(wovenOpen() && item.kind !== 'prologue') setTimeout(function(){ var h = node.querySelector('.woven-head'); if(h && !node.classList.contains('open')) h.click(); }, 0);
      el.parentNode.insertBefore(node, item.before ? el : el.nextSibling);
    });
  }
  // "Interweave" switch: when on, every companion text opens inline as you read.
  window.toggleWovenOpen = function(){
    var on = !wovenOpen();
    try{ localStorage.setItem('swrv_woven_open', on ? '1' : '0'); }catch(e){}
    document.querySelectorAll('.woven').forEach(function(w){
      var h = w.querySelector('.woven-head');
      if(h && w.classList.contains('open') !== on && !w.classList.contains('woven-prologue')) h.click();
    });
    var b = document.getElementById('wovenToggleBtn'); if(b) b.setAttribute('aria-pressed', on ? 'true' : 'false');
    if(window._swrvToast) window._swrvToast(on ? '📜 Companion texts now open inline as you read' : 'Companion texts collapsed — tap any 📜 card to read it');
    var n = document.querySelectorAll('.woven').length;
    if(on && !n && window._swrvToast) setTimeout(function(){ window._swrvToast('No companion texts in this chapter — try Genesis 1, 6 or 12'); }, 1900);
  };
  document.addEventListener('DOMContentLoaded', function(){ var b = document.getElementById('wovenToggleBtn'); if(b) b.setAttribute('aria-pressed', wovenOpen() ? 'true' : 'false'); });

  // Dead Sea Scrolls cards that mention a scroll we can show: add "Read it here".
  function linkDssCards(){
    document.querySelectorAll('.dss-card').forEach(function(card){
      if(card.querySelector('.dss-read-here')) return;
      var name = (card.querySelector('.dss-card-name') || {}).textContent || '';
      var body = card.querySelector('.dss-card-body') || card;
      var text = name + ' ' + body.textContent;
      var key = /Apocryphon/i.test(text) ? 'Genesis Apocryphon' : (/Habakkuk/i.test(text) ? 'Pesher Habakkuk' : null);
      if(!key) return;
      var targets = WOVEN.map(function(w, i){ return { w:w, i:i }; }).filter(function(o){ return o.w.kind==='dss' && o.w.src.path[0]===key; });
      var here = targets.filter(function(o){ return document.querySelector('[data-woven-id="w'+o.i+'"]'); });
      var btn = document.createElement('button'); btn.className = 'dss-read-here';
      btn.textContent = here.length ? '📖 Read the ' + key + ' right here in the chapter ↓' : '📖 Read the ' + key + ' where it belongs (' + targets[0].w.at + ')';
      btn.onclick = function(e){
        e.preventDefault();
        var t = here[0];
        if(t){ var node = document.querySelector('[data-woven-id="w'+t.i+'"]'); node.scrollIntoView({behavior:'smooth', block:'center'}); if(!node.classList.contains('open')) node.querySelector('.woven-head').click(); if(window.swrvFeedback) setTimeout(function(){ window.swrvFeedback.land(node); }, 400); }
        else if(window.navigateToRef){ window.navigateToRef(targets[0].w.at); }
      };
      body.appendChild(btn);
    });
  }
  window.SWRV_wovenDecorate = function(){ decorate(); linkDssCards(); };
  window.SWRV_WOVEN = WOVEN;
})();
