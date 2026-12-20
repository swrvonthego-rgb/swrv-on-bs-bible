// SWRV Kingdom Bible — Credits & Licenses (More → About → Credits & Licenses)
// Lists every text, dataset, font and original work in the app with its licence.
// Required for STEPBible (CC BY 4.0) and the SIL Open Font License fonts.
(function(){
  'use strict';
  function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
  var GROUPS = [
    ['Bible text', [
      ['Berean Standard Bible (BSB)', 'Berean Bible Translation Project — dedicated to the public domain (2023).', 'Public domain'],
      ['King James Version (KJV, 1769 text)', 'Public domain in the United States. (In the United Kingdom the KJV text is administered under Crown letters patent.)', 'Public domain (US)'],
      ['Tanakh — JPS 1917', 'The Holy Scriptures according to the Masoretic Text, Jewish Publication Society, 1917.', 'Public domain'],
      ['Hebrew Bible (Masoretic Text)', 'Westminster Leningrad Codex tradition.', 'Public domain'],
      ['Greek New Testament (Textus Receptus)', 'Traditional Greek text underlying the KJV New Testament.', 'Public domain'],
      ['Septuagint, Greek & English', 'Sir Lancelot C. L. Brenton, The Septuagint with Apocrypha (1851).', 'Public domain']
    ]],
    ['Original-language study', [
      ['STEPBible Translators Amalgamated Hebrew OT (TAHOT) & Greek NT (TAGNT)', 'Word-by-word alignment, Strong\'s numbers, grammar and glosses, by STEPBible.org / Tyndale House, Cambridge. Used for "Exact word used here," the concordance and search. Data reformatted for this app.', 'CC BY 4.0', 'https://www.stepbible.org', 'https://creativecommons.org/licenses/by/4.0/'],
      ['Strong\'s Exhaustive Concordance — Hebrew & Greek dictionaries', 'James Strong (1890).', 'Public domain'],
      ['Brown–Driver–Briggs Hebrew Lexicon', 'Francis Brown, S. R. Driver, Charles A. Briggs (1906).', 'Public domain'],
      ['Thayer\'s Greek–English Lexicon', 'Joseph Henry Thayer (1889).', 'Public domain']
    ]],
    ['Companion texts', [
      ['1 Enoch', 'Translated by R. H. Charles.', 'Public domain'],
      ['Book of Jubilees', 'Translated by R. H. Charles (1913).', 'Public domain'],
      ['Apocrypha / Deuterocanon (Tobit, Judith, Wisdom, Sirach, Baruch, 1–2 Maccabees, Prayer of Azariah, Prayer of Manasseh)', 'King James 1611 Apocrypha and Brenton\'s Septuagint (1851).', 'Public domain'],
      ['Damascus Document', 'R. H. Charles, "Fragments of a Zadokite Work," The Apocrypha and Pseudepigrapha of the Old Testament, vol. 2 (Oxford, 1913), from the University of Toronto scan on archive.org.', 'Public domain'],
      ['Other Dead Sea Scrolls (Community Rule, War Scroll, Thanksgiving Hymns, Pesher Habakkuk, Genesis Apocryphon, Temple Scroll)', 'Original summaries written for this app — not translations.', '© SWRV On The Go'],
      ['Flavius Josephus', 'Translated by William Whiston (1737).', 'Public domain'],
      ['Alfred Edersheim — The Temple; Sketches of Jewish Social Life', '(1874, 1876).', 'Public domain']
    ]],
    ['Written for this app', [
      ['Cultural context notes, chapter context, word-study notes, reading plans, woven-reading introductions, manuscript-difference notes, Today panel and tour', 'Original material. Scholarly works named in a note are cited as background, not reproduced.', '© SWRV On The Go'],
      ['SWRV crest, parchment artwork and app icons', 'Provided by SWRV On The Go.', '© SWRV On The Go']
    ]],
    ['Audio', [
      ['Berean Standard Bible audio recordings', 'Chapter recordings of the BSB, streamed with per-verse timing.', 'See the publisher\'s terms']
    ]],
    ['Fonts (bundled in the app)', [
      ['Crimson Pro, Cormorant Garamond, Playfair Display, Lora, Cinzel, Rajdhani, Orbitron, Cardo, EB Garamond', 'Each font\'s copyright notice and licence text is included in the app (assets/fonts/LICENSES).', 'SIL Open Font License 1.1', '', 'https://openfontlicense.org']
    ]]
  ];
  function ensure(){
    var el = document.getElementById('creditsPanel'); if(el) return el;
    el = document.createElement('div');
    el.id = 'creditsPanel'; el.className = 'today-panel'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); el.setAttribute('aria-label','Credits and licenses');
    var h = ['<div class="today-backdrop" data-close="1"></div><div class="today-card"><div class="today-head"><h2>Credits &amp; Licenses</h2><button class="today-x" data-close="1" aria-label="Close">✕</button></div>'];
    h.push('<p class="mv-p">SWRV Kingdom Bible is built only from public-domain texts, openly licensed data, and material written for this app. Thank you to everyone whose work makes it possible.</p>');
    GROUPS.forEach(function(g){
      h.push('<div class="today-sec"><div class="today-label">' + esc(g[0]) + '</div>');
      g[1].forEach(function(it){
        h.push('<div class="cr-item"><b>' + esc(it[0]) + '</b><span class="cr-lic">' + (it[4] ? '<a href="' + esc(it[4]) + '" target="_blank" rel="noopener">' + esc(it[2]) + '</a>' : esc(it[2])) + '</span>' +
          '<small>' + esc(it[1]) + (it[3] ? ' <a href="' + esc(it[3]) + '" target="_blank" rel="noopener">' + esc(it[3].replace(/^https?:\/\//,'')) + '</a>' : '') + '</small></div>');
      });
      h.push('</div>');
    });
    h.push('<p class="mv-key">Privacy policy: <a href="privacy.html" target="_blank" rel="noopener">privacy.html</a></p></div>');
    el.innerHTML = h.join('');
    el.addEventListener('click', function(e){ if(e.target.getAttribute && e.target.getAttribute('data-close')) el.classList.remove('show'); });
    document.addEventListener('keydown', function(e){ if(e.key === 'Escape' && el.classList.contains('show')) el.classList.remove('show'); });
    document.body.appendChild(el);
    return el;
  }
  window.showCredits = function(){ ensure().classList.add('show'); try{ window.closeMoreMenu && window.closeMoreMenu(); }catch(e){} };
})();
