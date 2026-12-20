// ============================================================================
// SWRV Kingdom Bible — Global Search Engine
// ----------------------------------------------------------------------------
// Indexes verses, dictionary entries, lexicon (Strong's H/G), people, places,
// themes, chronological events, companion sources (Enoch/Josephus), cultural
// context, translation-loss notes, and Strong's-tagged original-language words.
// ============================================================================

(function(){

  // Common words that appear in almost every verse ("in", "the", "and"...).
  // Counting these the same as a rare, meaningful word ("rooted", "love")
  // let near-meaningless matches ("Genesis 1:1" matching only "in") outscore
  // verses that actually match what the person is looking for. These still
  // count toward exact-phrase and proximity matching, just not toward the
  // per-token relevance score on their own.
  const SEARCH_STOPWORDS = new Set(['a','an','the','and','or','but','in','on','at','to','of',
    'is','it','its','that','this','these','those','be','was','were','are','am','as','by','for',
    'with','he','she','they','we','you','your','his','her','their','our','my','me','him','them',
    'i','so','if','not','no','do','did','does','will','shall','would','should','can','could',
    'from','into','unto','upon','there','here','who','whom','which','what','when']);

  // --------------------------- Book name normalization ---------------------------
  // Maps abbreviations and common spellings to our canonical book slugs
  const BOOK_ALIASES = {
    // Pentateuch
    'gen':'Genesis','genesis':'Genesis',
    'ex':'Exodus','exo':'Exodus','exod':'Exodus','exodus':'Exodus',
    'lev':'Leviticus','leviticus':'Leviticus',
    'num':'Numbers','numbers':'Numbers',
    'deut':'Deuteronomy','deuteronomy':'Deuteronomy','dt':'Deuteronomy',
    // History
    'josh':'Joshua','joshua':'Joshua','jos':'Joshua',
    'judg':'Judges','judges':'Judges','jdg':'Judges',
    'ruth':'Ruth',
    '1sam':'1Samuel','1 sam':'1Samuel','1 samuel':'1Samuel','i sam':'1Samuel','first samuel':'1Samuel',
    '2sam':'2Samuel','2 sam':'2Samuel','2 samuel':'2Samuel','ii sam':'2Samuel','second samuel':'2Samuel',
    '1kgs':'1Kings','1kings':'1Kings','1 kings':'1Kings','1 kgs':'1Kings','i kings':'1Kings','first kings':'1Kings',
    '2kgs':'2Kings','2kings':'2Kings','2 kings':'2Kings','2 kgs':'2Kings','ii kings':'2Kings','second kings':'2Kings',
    '1chr':'1Chronicles','1chron':'1Chronicles','1 chr':'1Chronicles','1 chronicles':'1Chronicles','first chronicles':'1Chronicles',
    '2chr':'2Chronicles','2chron':'2Chronicles','2 chr':'2Chronicles','2 chronicles':'2Chronicles','second chronicles':'2Chronicles',
    'ezra':'Ezra','neh':'Nehemiah','nehemiah':'Nehemiah','est':'Esther','esth':'Esther','esther':'Esther',
    // Wisdom
    'job':'Job','ps':'Psalms','psa':'Psalms','psalm':'Psalms','psalms':'Psalms','psm':'Psalms',
    'prov':'Proverbs','proverbs':'Proverbs','pr':'Proverbs',
    'eccl':'Ecclesiastes','ecc':'Ecclesiastes','ecclesiastes':'Ecclesiastes',
    'song':'SongofSolomon','sos':'SongofSolomon','song of solomon':'SongofSolomon','song of songs':'SongofSolomon','songofsolomon':'SongofSolomon',
    // Major Prophets
    'isa':'Isaiah','isaiah':'Isaiah','is':'Isaiah',
    'jer':'Jeremiah','jeremiah':'Jeremiah',
    'lam':'Lamentations','lamentations':'Lamentations',
    'ezek':'Ezekiel','ezekiel':'Ezekiel','eze':'Ezekiel',
    'dan':'Daniel','daniel':'Daniel',
    // Minor Prophets
    'hos':'Hosea','hosea':'Hosea',
    'joel':'Joel',
    'amos':'Amos',
    'obad':'Obadiah','obadiah':'Obadiah','ob':'Obadiah',
    'jonah':'Jonah','jon':'Jonah',
    'mic':'Micah','micah':'Micah',
    'nah':'Nahum','nahum':'Nahum',
    'hab':'Habakkuk','habakkuk':'Habakkuk',
    'zeph':'Zephaniah','zephaniah':'Zephaniah','zep':'Zephaniah',
    'hag':'Haggai','haggai':'Haggai',
    'zech':'Zechariah','zechariah':'Zechariah','zec':'Zechariah',
    'mal':'Malachi','malachi':'Malachi',
    // Gospels & Acts
    'matt':'Matthew','mt':'Matthew','matthew':'Matthew',
    'mark':'Mark','mk':'Mark','mar':'Mark',
    'luke':'Luke','lk':'Luke','luk':'Luke',
    'john':'John','jn':'John','jhn':'John',
    'acts':'Acts','act':'Acts',
    // Pauline
    'rom':'Romans','romans':'Romans','ro':'Romans',
    '1cor':'1Corinthians','1corinthians':'1Corinthians','1 cor':'1Corinthians','1 corinthians':'1Corinthians','i cor':'1Corinthians',
    '2cor':'2Corinthians','2corinthians':'2Corinthians','2 cor':'2Corinthians','2 corinthians':'2Corinthians','ii cor':'2Corinthians',
    'gal':'Galatians','galatians':'Galatians',
    'eph':'Ephesians','ephesians':'Ephesians',
    'phil':'Philippians','philippians':'Philippians','php':'Philippians',
    'col':'Colossians','colossians':'Colossians',
    '1thess':'1Thessalonians','1thes':'1Thessalonians','1 thess':'1Thessalonians','1 thessalonians':'1Thessalonians',
    '2thess':'2Thessalonians','2thes':'2Thessalonians','2 thess':'2Thessalonians','2 thessalonians':'2Thessalonians',
    '1tim':'1Timothy','1timothy':'1Timothy','1 tim':'1Timothy','1 timothy':'1Timothy',
    '2tim':'2Timothy','2timothy':'2Timothy','2 tim':'2Timothy','2 timothy':'2Timothy',
    'tit':'Titus','titus':'Titus',
    'phlm':'Philemon','philemon':'Philemon','phm':'Philemon',
    // General Epistles + Rev
    'heb':'Hebrews','hebrews':'Hebrews',
    'jas':'James','james':'James','jm':'James',
    '1pet':'1Peter','1peter':'1Peter','1 pet':'1Peter','1 peter':'1Peter',
    '2pet':'2Peter','2peter':'2Peter','2 pet':'2Peter','2 peter':'2Peter',
    '1john':'1John','1 john':'1John','1jn':'1John','1 jn':'1John',
    '2john':'2John','2 john':'2John','2jn':'2John','2 jn':'2John',
    '3john':'3John','3 john':'3John','3jn':'3John','3 jn':'3John',
    'jude':'Jude',
    'rev':'Revelation','revelation':'Revelation','re':'Revelation','apoc':'Revelation','apocalypse':'Revelation'
  };

  // --------------------------- Reference Parser ---------------------------
  // Parse "Gen 3:9", "Genesis 3:9", "Psalm 23", "1 Cor 13:13", "John 3"
  // Returns {book, chapter, verse} or null
  function parseReference(q){
    if(!q) return null;
    const trimmed = q.trim().toLowerCase();

    // Try matching: "book ch:v" or "book ch" — optionally with leading number for books like "1 sam"
    // Pattern 1: "1 sam 3:9", "i samuel 3:9", "first samuel 3:9"
    // Pattern 2: "gen 3:9", "genesis 3:9"
    // Pattern 3: "psalm 23"
    // Pattern 4: just "Genesis" (no chapter — return chapter 1)

    // Greedy approach: try every known alias as a prefix
    for(const alias of Object.keys(BOOK_ALIASES).sort((a,b)=>b.length-a.length)){
      // Match: alias [optional space] [chapter [:verse]]
      const rx = new RegExp('^'+alias.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\s*(\\d+)?\\s*[:.]?\\s*(\\d+)?$');
      const m = trimmed.match(rx);
      if(m){
        const book = BOOK_ALIASES[alias];
        const chapter = m[1]?parseInt(m[1]):null;
        const verse = m[2]?parseInt(m[2]):null;
        if(!chapter) return {book, chapter:1, verse:null, partial:true};
        return {book, chapter, verse};
      }
    }
    return null;
  }

  // --------------------------- Search Index Builder ---------------------------
  // Builds a flat array of searchable records from existing window data.
  // Built lazily — first search invocation triggers it, then cached.
  let SEARCH_INDEX = null;
  let INDEX_BUILD_LOG = null;

  function buildIndex(){
    if(SEARCH_INDEX) return SEARCH_INDEX;
    const idx = [];
    const log = {verses:0, definitions:0, peoples:0, events:0, companion:0, strongs_heb:0, strongs_grk:0, kingdom_lens:0, cultural:0, bdb:0};

    // === 1. Verses (every verse, BSB primary text searchable) ===
    const addVerse = (book, ch, vn, v) => {
      const text = v.synthesized || v.text || '';
      const sourceText = v.sources ? Object.keys(v.sources).map(k => (v.sources[k] && v.sources[k].text) || '').join(' ') : '';
      const tagged = (v.definableWords||[]).join(' ') + ' ' + (v.peopleInVerse||[]).join(' ') + ' ' + (v.placesInVerse||[]).join(' ') + ' ' + (v.themesInVerse||[]).join(' ');
      const roots = (v.strongsTags||[]).map(t => {
        const id=t.sId||'';
        const isG=id.startsWith('G');
        const lex=isG ? (window.STRONGS_GRK && window.STRONGS_GRK[id.replace(/^G/,'')]) : (window.STRONGS_HEB && window.STRONGS_HEB[id]);
        return [id, t.w, lex&&(lex.grk||lex.lemma||lex.xlit||lex.def||lex.strongs_def||lex.kjv_def)].filter(Boolean).join(' ');
      }).join(' ');
      const displayedText = (text + ' ' + sourceText).toLowerCase();
      const supportText = (tagged + ' ' + roots).toLowerCase();
      idx.push({
        type: 'verse',
        category: 'Scripture Passages',
        catShort: 'scripture',
        catBadge: '📖',
        title: book + ' ' + ch + ':' + vn,
        searchText: (text + ' ' + sourceText + ' ' + tagged + ' ' + roots).toLowerCase(),
        displayedText: displayedText,
        supportText: supportText,
        preview: text,
        reference: book + ' ' + ch + ':' + vn,
        priority: 100,
        action: { type:'verse', book, chapter:ch, verse:vn }
      });
      log.verses++;
    };
    if(window.GENESIS){
      for(const ch in window.GENESIS){
        for(const vn in window.GENESIS[ch].verses){
          addVerse('Genesis', parseInt(ch), parseInt(vn), window.GENESIS[ch].verses[vn]);
        }
      }
    }
    if(window.BIBLE){
      for(const book in window.BIBLE){
        for(const ch in window.BIBLE[book]){
          for(const vn in window.BIBLE[book][ch].verses){
            addVerse(book, parseInt(ch), parseInt(vn), window.BIBLE[book][ch].verses[vn]);
          }
        }
      }
    }
    // Prebuilt offline index (data/search-verses.js) covers every book that
    // hasn't been loaded yet, so Search reaches the whole Bible without
    // downloading all 66 book files. Loaded books above always take priority.
    if(window.SWRV_SEARCH_VERSES){
      const have = new Set(Object.keys(window.BIBLE || {}));
      if(window.GENESIS) have.add('Genesis');
      for(const book in window.SWRV_SEARCH_VERSES){
        if(have.has(book)) continue;
        for(const r of window.SWRV_SEARCH_VERSES[book]){
          addVerse(book, r[0], r[1], {
            synthesized: r[2],
            sources: r[3] ? { KJV: { text: r[3] } } : null,
            peopleInVerse: r[4] ? r[4].split(' ') : [],
            strongsTags: r[5] ? r[5].split(' ').map(function(id){ return { sId: id, w: '' }; }) : []
          });
        }
      }
    }

    // === 2. Definitions / Dictionary ===
    if(window.DEFINITIONS){
      for(const key in window.DEFINITIONS){
        const d = window.DEFINITIONS[key];
        if(!d || typeof d !== 'object') continue;
        if(d.see) continue; // skip alias-only entries
        const bits = [key, d.hebrew, d.translit, d.greek, d.def, d.visual, d.kingdom, d.theology,
                       d.ane, d.warning, d.strongs, (d.senses||[]).join(' ')].filter(Boolean).join(' ');
        idx.push({
          type:'definition',
          category:'Dictionary / Glossary',
          catShort:'dictionary',
          catBadge:'📔',
          title: key,
          searchText: bits.toLowerCase(),
          preview: (d.def || d.visual || (d.senses && d.senses[0]) || d.kingdom || '').slice(0,160),
          reference: d.strongs || (d.hebrew?'Hebrew: '+d.hebrew:''),
          priority: 80,
          action: { type:'definition', key }
        });
        log.definitions++;
      }
    }

    // === 2b. Supplemental Definition Bible + regular English words ===
    if(window.SWRV_TERM_SUPPLEMENTS){
      for(const key in window.SWRV_TERM_SUPPLEMENTS){
        const d=window.SWRV_TERM_SUPPLEMENTS[key]; if(!d) continue;
        const bits=[key,d.def,d.hebrew,d.greek,d.warning].filter(Boolean).join(' ');
        idx.push({type:'definition',category:'Dictionary / Glossary',catShort:'dictionary',catBadge:'📔',title:key,searchText:bits.toLowerCase(),preview:(d.def||'').slice(0,180),reference:d.greek||d.hebrew||'',priority:86,action:{type:'definition',key}});
        log.definitions++;
      }
    }
    if(window.SWRV_REGULAR_WORDS){
      for(const key in window.SWRV_REGULAR_WORDS){
        const body=window.SWRV_REGULAR_WORDS[key];
        idx.push({type:'regular_word',category:'Dictionary / Glossary',catShort:'dictionary',catBadge:'📔',title:key,searchText:(key+' '+body).toLowerCase(),preview:String(body).slice(0,180),reference:'Regular English / older Bible word',priority:70,action:{type:'definition',key}});
        log.definitions++;
      }
    }

    // === 3. People ===
    if(window.PEOPLES){
      for(const key in window.PEOPLES){
        const p = window.PEOPLES[key];
        if(!p) continue;
        const display = key.replace('_NT','').replace('_Magdalene','');
        const bits = [key, display, p.altName, p.biblical, p.notable, p.region, p.appearance].filter(Boolean).join(' ');
        idx.push({
          type:'person',
          category:'People',
          catShort:'people',
          catBadge:'👤',
          title: display + (key.endsWith('_NT')?' (NT)':'') + (key.endsWith('_Magdalene')?' Magdalene':''),
          searchText: bits.toLowerCase(),
          preview: (p.biblical || p.notable || '').slice(0,180),
          reference: p.sources ? p.sources.split(';')[0] : '',
          priority: 75,
          action: { type:'person', key }
        });
        log.peoples++;
      }
    }

    // === 4. Chronological Events ===
    if(window.CHRONOLOGICAL_EVENTS){
      for(const ev of window.CHRONOLOGICAL_EVENTS){
        const bits = [ev.title, ev.date, ev.notes, (ev.passages||[]).join(' '),
                       (ev.themes||[]).join(' '), (ev.people||[]).join(' '),
                       (ev.places||[]).join(' ')].filter(Boolean).join(' ');
        idx.push({
          type:'event',
          category:'Chronological Events',
          catShort:'event',
          catBadge:'🕰️',
          title: ev.title,
          searchText: bits.toLowerCase(),
          preview: ev.notes || ev.date,
          reference: ev.date,
          priority: 70,
          action: { type:'event', id:ev.id }
        });
        log.events++;
      }
    }

    // === 5. Companion sources (Enoch, Josephus, peoples links) ===
    if(window.CROSS_SOURCE_MAP){
      for(const book in window.CROSS_SOURCE_MAP){
        for(const ch in window.CROSS_SOURCE_MAP[book]){
          for(const ref of window.CROSS_SOURCE_MAP[book][ch]){
            let cat = 'Companion Sources', badge = '📚', short = 'companion';
            if(ref.type === 'enoch'){ cat = 'Enoch'; badge = '🕯️'; short = 'enoch'; }
            else if(ref.type === 'josephus'){ cat = 'Josephus'; badge = '🏛️'; short = 'josephus'; }
            else if(ref.type === 'peoples'){ cat = 'People'; badge = '👤'; short = 'people'; }
            const bits = [ref.type, ref.ref, ref.note, ref.summary, ref.peopleKey, book, ch].filter(Boolean).join(' ');
            idx.push({
              type: ref.type || 'companion',
              category: cat,
              catShort: short,
              catBadge: badge,
              title: (ref.ref || ref.peopleKey || 'Companion source') + ' — ' + book + ' ' + ch,
              searchText: bits.toLowerCase(),
              preview: (ref.note || ref.summary || '').slice(0,180),
              reference: book + ' ' + ch,
              priority: 60,
              action: { type:'verse', book, chapter:parseInt(ch), verse:1 }
            });
            log.companion++;
          }
        }
      }
    }

    // === 6. Strong's Hebrew (Hebrew/Greek root searches) ===
    if(window.STRONGS_HEB){
      for(const sid in window.STRONGS_HEB){
        const e = window.STRONGS_HEB[sid];
        // Fold in the curated Sense Map entry for this ID, when one exists —
        // this is the deep, teen-readable cultural/contextual writeup (e.g.
        // Elohim's "plural of majesty," the Dead Sea Scrolls background on
        // ruach), not just the raw 1894 lexicon line. Without this, searching
        // for concepts actually explained in that curated content ("plural
        // of majesty", "atonement", "Day of Atonement") found nothing, even
        // though the app has real written answers for them.
        const ssm = window.STRONGS_SENSE_MAP && window.STRONGS_SENSE_MAP[sid];
        const ssmBits = ssm ? [ssm.primarySense, ssm.etymology, (ssm.senses||[]).join(' '), ssm.contextNote, ssm.notMeantWhen].filter(Boolean).join(' ') : '';
        const bits = [sid, e.lemma, e.xlit, e.pron, e.strongs_def, e.kjv_def, e.derivation, ssmBits].filter(Boolean).join(' ');
        idx.push({
          type:'strongs_heb',
          category:'Hebrew Words',
          catShort:'hebrew',
          catBadge:'📜',
          title: sid + (e.lemma?' — '+e.lemma:'') + (e.xlit?' ('+e.xlit+')':''),
          searchText: bits.toLowerCase(),
          preview: ((ssm && ssm.primarySense) || e.strongs_def || e.kjv_def || '').slice(0,160),
          reference: 'Strong\'s '+sid,
          priority: 65,
          action: { type:'strongs', id:sid }
        });
        log.strongs_heb++;
      }
    }

    // === 6b. Places ===
    log.places = 0;
    if(window.PLACES){
      for(const key in window.PLACES){
        const p = window.PLACES[key];
        if(!p) continue;
        const bits = [key, p.biblical, p.region, p.notable, p.appearance,
                       (p.modern||''), (p.passages||[]).join(' ')].filter(Boolean).join(' ');
        idx.push({
          type:'place',
          category:'Places',
          catShort:'place',
          catBadge:'🗺️',
          title: key,
          searchText: bits.toLowerCase(),
          preview: (p.biblical || p.notable || p.region || '').slice(0,180),
          reference: p.region || (p.passages && p.passages[0]) || '',
          priority: 72,
          action: { type:'place', key }
        });
        log.places++;
      }
    }

    // === 6c. Themes ===
    log.themes = 0;
    if(window.THEMES){
      for(const key in window.THEMES){
        const t = window.THEMES[key];
        if(!t) continue;
        const bits = [key, t.label, t.description,
                       (t.key_passages||[]).join(' '),
                       (t.related_themes||[]).join(' ')].filter(Boolean).join(' ');
        idx.push({
          type:'theme',
          category:'Themes',
          catShort:'theme',
          catBadge:'🔗',
          title: t.label || key,
          searchText: bits.toLowerCase(),
          preview: (t.description || '').slice(0,200),
          reference: t.key_passages ? (t.key_passages[0]||'') : '',
          priority: 72,
          action: { type:'theme', key }
        });
        log.themes++;
      }
    }

    // === 6d. Parallel passages (Companion Sources) ===
    log.parallels = 0;
    if(window.PARALLEL_PASSAGES){
      for(const p of window.PARALLEL_PASSAGES){
        const bits = [p.title, p.note, (p.passages||[]).join(' ')].filter(Boolean).join(' ');
        idx.push({
          type:'parallel',
          category:'Companion Sources',
          catShort:'parallel',
          catBadge:'🔁',
          title: p.title,
          searchText: bits.toLowerCase(),
          preview: p.note || (p.passages||[]).join(', '),
          reference: (p.passages||[]).join(' / '),
          priority: 62,
          action: { type:'parallel', id:p.id }
        });
        log.parallels++;
      }
    }

    // === 6e. Prophecy/Fulfillment (Companion Sources) ===
    log.prophecies = 0;
    if(window.PROPHECY_FULFILLMENT){
      for(const p of window.PROPHECY_FULFILLMENT){
        const bits = [p.topic, p.note, p.prophecy, p.fulfillment, p.theme].filter(Boolean).join(' ');
        idx.push({
          type:'prophecy',
          category:'Companion Sources',
          catShort:'prophecy',
          catBadge:'✨',
          title: 'Prophecy: ' + (p.topic || p.id),
          searchText: bits.toLowerCase(),
          preview: (p.note || (p.prophecy + ' → ' + p.fulfillment)).slice(0,200),
          reference: p.prophecy + ' → ' + p.fulfillment,
          priority: 62,
          action: { type:'prophecy', id:p.id }
        });
        log.prophecies++;
      }
    }

    // === 6f. Translation-Loss Notes (from definitions with .warning) ===
    log.translation_loss = 0;
    if(window.DEFINITIONS){
      for(const key in window.DEFINITIONS){
        const d = window.DEFINITIONS[key];
        if(!d || typeof d !== 'object' || !d.warning) continue;
        idx.push({
          type:'translation_loss',
          category:'Translation Loss Notes',
          catShort:'translation',
          catBadge:'⚠️',
          title: 'Translation loss: ' + key,
          searchText: (key + ' ' + d.warning + ' ' + (d.def||'')).toLowerCase(),
          preview: d.warning.slice(0, 220),
          reference: d.hebrew || d.greek || d.strongs || '',
          priority: 72,
          action: { type:'definition', key }
        });
        log.translation_loss++;
      }
    }
    if(window.STRONGS_GRK){
      for(const num in window.STRONGS_GRK){
        const e = window.STRONGS_GRK[num];
        const sid = 'G'+num;
        const ssm = window.STRONGS_SENSE_MAP && window.STRONGS_SENSE_MAP[sid];
        const ssmBits = ssm ? [ssm.primarySense, ssm.etymology, (ssm.senses||[]).join(' '), ssm.contextNote, ssm.notMeantWhen].filter(Boolean).join(' ') : '';
        const bits = [sid, e.grk, e.translit, e.def, e.kjv_def, e.derivation, ssmBits].filter(Boolean).join(' ');
        idx.push({
          type:'strongs_grk',
          category:'Greek Words',
          catShort:'greek',
          catBadge:'📜',
          title: sid + (e.grk?' — '+e.grk:''),
          searchText: bits.toLowerCase(),
          preview: ((ssm && ssm.primarySense) || e.def || e.kjv_def || '').slice(0,160),
          reference: 'Strong\'s '+sid,
          priority: 65,
          action: { type:'strongs', id:sid }
        });
        log.strongs_grk++;
      }
    }

    // === 7. BDB Hebrew Lexicon (only top-level lemmas to avoid noise) ===
    const _BDB_SRC = window.BDB_HEB || window.BDB_HEBREW;
    if(_BDB_SRC){
      for(const key in _BDB_SRC){
        const e = _BDB_SRC[key];
        if(!e || !e.lemma) continue;
        // Only first BDB entry per Strong's number is most relevant
        if(key.match(/\.\d+$/)) continue;
        const bits = [key, e.lemma, e.gloss, e.def, e.xlit, e.morph].filter(Boolean).join(' ');
        idx.push({
          type:'bdb',
          category:'Hebrew Words',
          catShort:'hebrew',
          catBadge:'📔',
          title: 'BDB ' + key + (e.lemma?' — '+e.lemma:''),
          searchText: bits.toLowerCase(),
          preview: (e.gloss || '').replace(/<[^>]*>/g,'').slice(0,140),
          reference: 'BDB ' + key,
          priority: 55,
          action: { type:'strongs', id:key }
        });
        log.bdb++;
      }
    }

    // === 8. Kingdom Lens + Cultural panels (chapter-level study notes) ===
    const indexChapterPanels = (book, ch, chData) => {
      const v1 = chData.verses && (chData.verses['1'] || chData.verses[1]);
      if(!v1) return;
      if(v1.kingdomLens){
        idx.push({
          type:'kingdom_lens',
          category:'Cultural Context',
          catShort:'lens',
          catBadge:'⚜️',
          title: chData.title || (book + ' ' + ch),
          searchText: ((chData.title||'') + ' ' + v1.kingdomLens).toLowerCase(),
          preview: v1.kingdomLens.slice(0,200),
          reference: book + ' ' + ch,
          priority: 68,
          action: { type:'verse', book, chapter:parseInt(ch), verse:1 }
        });
        log.kingdom_lens++;
      }
      if(v1.cultural && (v1.cultural.detail || v1.cultural.title)){
        const c = v1.cultural;
        idx.push({
          type:'cultural',
          category:'Cultural Context',
          catShort:'cultural',
          catBadge:'🌍',
          title: c.title || (chData.title || book+' '+ch),
          searchText: ((c.title||'') + ' ' + (c.detail||'')).toLowerCase(),
          preview: (c.detail||'').slice(0,200),
          reference: book + ' ' + ch,
          priority: 68,
          action: { type:'verse', book, chapter:parseInt(ch), verse:1 }
        });
        log.cultural++;
      }
    };
    if(window.GENESIS){
      for(const ch in window.GENESIS) indexChapterPanels('Genesis', ch, window.GENESIS[ch]);
    }
    if(window.BIBLE){
      for(const book in window.BIBLE){
        for(const ch in window.BIBLE[book]){
          indexChapterPanels(book, ch, window.BIBLE[book][ch]);
        }
      }
    }

    // === 9. English Bible-Word Dictionary (deep entries) ===
    // NOTE: curated dictionary fields are sometimes authored as a plain string
    // where an array is expected (e.g. rangeOfMeaning). asList() coerces both
    // shapes so one malformed entry can never throw and abort the whole index —
    // a single bad .join() here previously took down all of search.
    const asList = (x) => Array.isArray(x) ? x : (x == null ? [] : [x]);
    if(window.ENGLISH_BIBLE_DICT){
      for(const key in window.ENGLISH_BIBLE_DICT){
        try {
        const e = window.ENGLISH_BIBLE_DICT[key];
        if(!e || typeof e !== 'object') continue;
        const originalsText = asList(e.originals).map(function(o){return [o.lang,o.word,o.translit,o.strongs,o.note].filter(Boolean).join(' ');}).join(' ');
        const bits = [key,e.word,e.plain,e.deep,e.misunderstood,e.matters,e.cultural,e.kingdomSignificance,e.notMean,asList(e.rangeOfMeaning).join(' '),asList(e.relatedWords).join(' '),asList(e.relatedVerses).join(' '),originalsText,e.category].filter(Boolean).join(' ').toLowerCase();
        idx.push({
          type:'english_dict',
          category:'Dictionary / Glossary',
          catShort:'dictionary',
          catBadge:'📘',
          title: e.word || key,
          searchText: bits,
          preview: (e.plain || e.deep || '').slice(0,180),
          reference: e.category || 'English Bible-Word Dictionary',
          priority: 90,
          action: { type:'definition', key: key }
        });
        log.english_dict = (log.english_dict||0) + 1;
        } catch(err){ console.warn('SWRV Search: skipped malformed dict entry "'+key+'":', err && err.message); }
      }
    }

    // === 10. Context-Sense disambiguator (each Strong's variant searchable by gloss) ===
    if(window.CONTEXT_SENSE){
      for(const word in window.CONTEXT_SENSE){
        const root = window.CONTEXT_SENSE[word];
        if(!root || !root.byStrongs) continue;
        for(const sId in root.byStrongs){
          const v = root.byStrongs[sId];
          const bits = [word,sId,v.lang,v.word,v.translit,v.gloss].filter(Boolean).join(' ').toLowerCase();
          idx.push({
            type:'context_sense',
            category: (sId.startsWith('G')?'Greek Words':(sId.startsWith('H')?'Hebrew Words':'Dictionary / Glossary')),
            catShort: (sId.startsWith('G')?'greek':(sId.startsWith('H')?'hebrew':'dictionary')),
            catBadge: '🔁',
            title: word + ' — ' + sId + ' (' + (v.translit||v.word||'') + ')',
            searchText: bits,
            preview: (v.gloss||'').slice(0,180),
            reference: sId,
            priority: 78,
            action: { type:'strongs', id: sId }
          });
          log.context_sense = (log.context_sense||0) + 1;
        }
      }
    }

    // === 11. Cultural Context Cards (passage-keyed) ===
    if(window.CULTURAL_CARDS){
      for(const passage in window.CULTURAL_CARDS){
        const c = window.CULTURAL_CARDS[passage];
        const bits = [passage,c.title,c.cultural,c.misunderstood,c.matters,(c.relatedVerses||[]).join(' '),(c.sources||[]).join(' ')].filter(Boolean).join(' ').toLowerCase();
        idx.push({
          type:'cultural_card',
          category:'Cultural Context',
          catShort:'cultural',
          catBadge:'🌍',
          title: c.title || passage,
          searchText: bits,
          preview: (c.cultural||'').slice(0,200),
          reference: passage,
          priority: 72,
          action: { type:'cultural_card', passage: passage }
        });
        log.cultural_card = (log.cultural_card||0) + 1;
      }
    }

    // === 12a. Group / Nation / Tribe / Sect cards ===
    if(window.GROUP_NATIONS){
      for(const key in window.GROUP_NATIONS){
        const g = window.GROUP_NATIONS[key];
        const bits = [key,g.name,(g.altNames||[]).join(' '),g.origin,g.region,g.language,(g.cities||[]).join(' '),g.political,g.religion,g.customs,g.appearance,g.relationToIsrael,(g.relatedPeople||[]).join(' '),(g.relatedPlaces||[]).join(' '),g.misunderstood,(g.sources||[]).join(' ')].filter(Boolean).join(' ').toLowerCase();
        idx.push({
          type:'group_nation',
          category:'Group / Nation',
          catShort:'group',
          catBadge:'🌐',
          title: g.name || key,
          searchText: bits,
          preview: (g.origin || g.region || '').slice(0,200),
          reference: g.region || '',
          priority: 74,
          action: { type:'group_card', key: key }
        });
        log.group_nation = (log.group_nation||0) + 1;
      }
    }

    // === 12b. Religion / Gods / Belief-system cards ===
    if(window.RELIGION_CARDS){
      for(const key in window.RELIGION_CARDS){
        const r = window.RELIGION_CARDS[key];
        const bits = [key,r.name,(r.altNames||[]).join(' '),r.associated,(r.references||[]).join(' '),r.description,r.practices,r.whyMatters,r.contrastYHWH,r.misunderstood,(r.sources||[]).join(' ')].filter(Boolean).join(' ').toLowerCase();
        idx.push({
          type:'religion',
          category:'Religion / Gods',
          catShort:'religion',
          catBadge:'⛩',
          title: r.name || key,
          searchText: bits,
          preview: (r.description || '').slice(0,200),
          reference: r.associated || '',
          priority: 73,
          action: { type:'religion_card', key: key }
        });
        log.religion = (log.religion||0) + 1;
      }
    }

    // === 12c. Person Context overlay — make the additional schema searchable ===
    if(window.PERSON_CONTEXT){
      for(const key in window.PERSON_CONTEXT){
        const c = window.PERSON_CONTEXT[key];
        const bits = [key,c.tribe,c.family,c.timePeriod,c.language,c.beliefs,c.political,c.covenant,c.whyMatters,c.misunderstood,(c.relatedPeople||[]).join(' '),(c.relatedPlaces||[]).join(' '),(c.relatedThemes||[]).join(' ')].filter(Boolean).join(' ').toLowerCase();
        idx.push({
          type:'person_context',
          category:'People',
          catShort:'people',
          catBadge:'👤',
          title: key + ' — context',
          searchText: bits,
          preview: (c.whyMatters || c.tribe || c.beliefs || '').slice(0,200),
          reference: c.timePeriod || '',
          priority: 76,
          action: { type:'person', key: key }
        });
        log.person_context = (log.person_context||0) + 1;
      }
    }

    // === 12. Instruction Classification Cards (passage-keyed) ===
    if(window.INSTRUCTION_CARDS){
      for(const passage in window.INSTRUCTION_CARDS){
        const i = window.INSTRUCTION_CARDS[passage];
        const bits = [passage,i.title,i.speaker,i.addressed,i.commanded,i.category,i.scope,i.misunderstood,i.text,(i.sources||[]).join(' ')].filter(Boolean).join(' ').toLowerCase();
        idx.push({
          type:'instruction_card',
          category:'Instruction Cards',
          catShort:'instruction',
          catBadge:'📜',
          title: i.title || passage,
          searchText: bits,
          preview: (i.commanded||'').slice(0,200),
          reference: passage,
          priority: 71,
          action: { type:'instruction_card', passage: passage }
        });
        log.instruction_card = (log.instruction_card||0) + 1;
      }
    }

    // === 13. 1 Enoch — full text (Watchers, Parables, Astronomy, Dream
    // Visions, Epistle). Previously only short cross-reference NOTES that
    // point at Enoch were searchable (section 5, CROSS_SOURCE_MAP) — the
    // actual 108 chapters of translated text were invisible to search
    // entirely, so nothing a reader typed from the book itself could ever
    // be found. ===
    log.enoch = 0;
    if(window.ENOCH){
      for(const section in window.ENOCH){
        const sectionData = window.ENOCH[section];
        for(const ch in sectionData){
          for(const vn in sectionData[ch]){
            const text = sectionData[ch][vn] || '';
            if(!text) continue;
            idx.push({
              type:'enoch_text',
              category:'Enoch',
              catShort:'enoch',
              catBadge:'🕯️',
              title: '1 Enoch ' + section + ' ' + ch + ':' + vn,
              searchText: text.toLowerCase(),
              displayedText: text.toLowerCase(),
              preview: text,
              reference: '1 Enoch ' + section + ' ' + ch + ':' + vn,
              priority: 95,
              action: { type:'enoch', section:section, chapter:parseInt(ch) }
            });
            log.enoch++;
          }
        }
      }
    }

    // === 14. Historical Library — the other 10 "texts uploaded to the
    // Bible" (Jubilees, Tobit, Judith, Wisdom, Sirach, 1-2 Maccabees,
    // Baruch, Azariah, Manasseh). Same gap as Enoch: these were readable in
    // their own dedicated reader but their text was never indexed, so
    // searching anything that only appears in Jubilees or Tobit (etc.)
    // found nothing. Keys/titles mirror _APOCRYPHA_META in app.js. ===
    log.apocrypha = 0;
    const APOCRYPHA_SEARCH_SOURCES = [
      {key:'jubilees', global:'JUBILEES', title:'Jubilees'},
      {key:'tobit', global:'TOBIT', title:'Tobit'},
      {key:'judith', global:'JUDITH', title:'Judith'},
      {key:'wisdom', global:'WISDOM', title:'Wisdom of Solomon'},
      {key:'sirach', global:'SIRACH', title:'Sirach'},
      {key:'maccabees1', global:'MACCABEES1', title:'1 Maccabees'},
      {key:'maccabees2', global:'MACCABEES2', title:'2 Maccabees'},
      {key:'baruch', global:'BARUCH', title:'Baruch'},
      {key:'azariah', global:'AZARIAH', title:'Prayer of Azariah'},
      {key:'manasseh', global:'MANASSEH', title:'Prayer of Manasseh'}
    ];
    for(const src of APOCRYPHA_SEARCH_SOURCES){
      const data = window[src.global];
      if(!data) continue;
      for(const ch in data){
        for(const vn in data[ch]){
          const text = data[ch][vn] || '';
          if(!text) continue;
          idx.push({
            type:'apocrypha_text',
            category:'Historical Library',
            catShort:'library',
            catBadge:'📜',
            title: src.title + ' ' + ch + ':' + vn,
            searchText: text.toLowerCase(),
            displayedText: text.toLowerCase(),
            preview: text,
            reference: src.title + ' ' + ch + ':' + vn,
            priority: 95,
            action: { type:'apocrypha', key:src.key, chapter:parseInt(ch) }
          });
          log.apocrypha++;
        }
      }
    }

    // === 15. Contextual Sense Notes — passage + word specific writeups
    // (e.g. "spirit" at Ephesians 2:2 explaining it is NOT the Holy Spirit,
    // with the Dead Sea Scrolls background). These are some of the deepest,
    // most carefully-sourced Greek/Hebrew word content in the app and were
    // entirely unsearchable before — only reachable by already knowing to
    // tap that exact word on that exact verse. ===
    log.context_notes = 0;
    if(window.CONTEXTUAL_SENSE_NOTES){
      for(const ref in window.CONTEXTUAL_SENSE_NOTES){
        const wordMap = window.CONTEXTUAL_SENSE_NOTES[ref];
        const m = ref.match(/^(.+)\s+(\d+):(\d+)$/);
        for(const word in wordMap){
          const note = wordMap[word];
          if(!note) continue;
          const bits = [word, note.sense, note.notMeant, note.matters, note.why].filter(Boolean).join(' ');
          idx.push({
            type:'context_note',
            category:'Dictionary / Glossary',
            catShort:'dictionary',
            catBadge:'📘',
            title: '"' + word + '" in ' + ref,
            searchText: bits.toLowerCase(),
            preview: (note.sense || note.matters || '').slice(0,200),
            reference: ref,
            priority: 88,
            action: m ? { type:'verse', book:m[1], chapter:parseInt(m[2]), verse:parseInt(m[3]) } : { type:'definition', key:word }
          });
          log.context_notes++;
        }
      }
    }

    // === 16. Historical Dictionary (Easton's 1897 / Smith's 1863) — ~6,000
    // entries covering most proper nouns, places, and customs in the app
    // that have no dedicated curated card. Already used as fallback CONTENT
    // when a word is tapped (see _lookupHistoricalDict in app.js), but was
    // never itself searchable, so the only way to reach most of these
    // entries was to already be reading the exact verse that mentions them. ===
    log.historical_dict = 0;
    if(window.HISTORICAL_DICT){
      for(const key in window.HISTORICAL_DICT){
        const e = window.HISTORICAL_DICT[key];
        if(!e || !e.defs || !e.defs.length) continue;
        const defText = e.defs.map(function(d){ return d.text; }).join(' ');
        const bits = [key, defText, (e.refs||[]).join(' ')].filter(Boolean).join(' ');
        idx.push({
          type:'historical_dict',
          category:'Dictionary / Glossary',
          catShort:'dictionary',
          catBadge:'📔',
          title: key,
          searchText: bits.toLowerCase(),
          preview: (e.defs[0] && e.defs[0].text || '').slice(0,180),
          reference: e.defs[0] && e.defs[0].source || 'Historical Dictionary',
          priority: 50,
          action: { type:'definition', key:key }
        });
        log.historical_dict++;
      }
    }

    // === 17. "Questions & Answers" study cards (per chapter) ===
    log.qa = 0;
    if(window.SWRV_QA){
      for(const ref in window.SWRV_QA){
        const list = window.SWRV_QA[ref];
        const m = ref.match(/^(.+)\s+(\d+)$/);
        if(!m || !Array.isArray(list)) continue;
        for(const entry of list){
          if(!entry || !entry.q) continue;
          idx.push({
            type:'qa_card',
            category:'Questions & Answers',
            catShort:'qa',
            catBadge:'❓',
            title: entry.q,
            searchText: (entry.q + ' ' + (entry.a||'')).toLowerCase(),
            preview: (entry.a||'').slice(0,200),
            reference: ref,
            priority: 82,
            action: { type:'verse', book:m[1], chapter:parseInt(m[2]), verse:1 }
          });
          log.qa++;
        }
      }
    }

    // === 18. Per-chapter Ancient-Near-East / cultural context cards ===
    log.chapter_context = 0;
    if(window.SWRV_CHAPTER_CONTEXT){
      for(const ref in window.SWRV_CHAPTER_CONTEXT){
        const c = window.SWRV_CHAPTER_CONTEXT[ref];
        if(!c) continue;
        const m = ref.match(/^(.+)\s+(\d+)$/);
        if(!m) continue;
        const bits = [c.t, c.h, c.c, c.w].filter(Boolean).join(' ');
        if(!bits) continue;
        idx.push({
          type:'chapter_context',
          category:'Cultural Context',
          catShort:'cultural',
          catBadge:'🌍',
          title: (c.t || ref) ,
          searchText: bits.toLowerCase(),
          preview: (c.h || c.c || '').slice(0,200),
          reference: ref,
          priority: 68,
          action: { type:'verse', book:m[1], chapter:parseInt(m[2]), verse:1 }
        });
        log.chapter_context++;
      }
    }

    SEARCH_INDEX = idx;
    INDEX_BUILD_LOG = log;
    console.log('SWRV Search: index built — ' + idx.length + ' records', log);
    return idx;
  }

  // --------------------------- Search Runner ---------------------------
  function escapeRegex(s){ return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  // Normalise text for phrase matching: lowercase, straight apostrophes, and
  // every run of punctuation/whitespace collapsed to a single space — so the
  // search "where art thou" finds "Where art thou?" and quotes typed around a
  // phrase never count as part of it. Letters/digits/combining marks from any
  // script are kept, so Greek and Hebrew behave the same as English.
  function normText(s){
    return String(s||'').toLowerCase()
      .replace(/[\u2018\u2019\u02bc`]/g,"'")
      .replace(/(^|[^\p{L}\p{N}\p{M}])'+|'+(?=$|[^\p{L}\p{N}\p{M}])/gu,' ')
      .replace(/[^\p{L}\p{N}\p{M}'\s]/gu,' ')
      .replace(/\s+/g,' ').trim();
  }
  function recNorm(rec){
    if(!rec._n) rec._n = {
      d: ' ' + normText(rec.displayedText || rec.searchText) + ' ',
      t: ' ' + normText(rec.searchText) + ' ',
      title: ' ' + normText(rec.title) + ' '
    };
    return rec._n;
  }

  function runSearchQuery(q){
    if(!q || !q.trim()) return null;
    const query = q.trim();
    // "quoted text" = exact phrase only. Quote marks are never part of the match.
    const isQuoted = /^["\u201c\u201d\u201e\u00ab].*["\u201c\u201d\u201f\u00bb]$/.test(query) && query.length > 2;
    const queryLower = normText(query);
    const isShort = queryLower.length < 2;

    // First: check if this is a verse reference
    const ref = parseReference(query);
    const results = [];

    // If it parses as a verse ref, that's the top result
    if(ref){
      results.push({
        type:'reference',
        category:'Scripture Passages',
        catShort:'scripture',
        catBadge:'📖',
        title: ref.book + ' ' + ref.chapter + (ref.verse?':'+ref.verse:''),
        preview: ref.verse ? 'Jump to verse ' + ref.book + ' ' + ref.chapter + ':' + ref.verse :
                 'Jump to chapter ' + ref.book + ' ' + ref.chapter,
        reference: ref.book + ' ' + ref.chapter + (ref.verse?':'+ref.verse:''),
        score: 10000,
        action: { type:'verse', book:ref.book, chapter:ref.chapter, verse:ref.verse }
      });
    }

    // If it's a Strong's number ("H7225" / "G26"), surface that
    const sMatch = query.match(/^([hg])\s*(\d+)([a-z]?)$/i);
    if(sMatch){
      const sid = sMatch[1].toUpperCase() + sMatch[2] + (sMatch[3]||'');
      results.push({
        type:'strongs',
        category: sid.startsWith('H')?'Hebrew Words':'Greek Words',
        catShort: sid.startsWith('H')?'hebrew':'greek',
        catBadge:'📜',
        title: "Strong's "+sid,
        preview: 'Open the lexicon entry for '+sid,
        reference: sid,
        score: 9000,
        action: { type:'strongs', id:sid }
      });
    }

    const index = buildIndex();

    // If this is an exact verse reference, do not bury the user under unrelated matches.
    // A reference search should behave like navigation first, search second.
    if(ref && ref.verse){
      const exactVerse = index.find(rec => rec.action && rec.action.type === 'verse' && rec.action.book === ref.book && rec.action.chapter === ref.chapter && rec.action.verse === ref.verse);
      if(exactVerse && results[0]){
        results[0].preview = exactVerse.preview || results[0].preview;
        results[0].reference = exactVerse.reference || results[0].reference;
      }
      return { query, results, total: results.length, indexLog: INDEX_BUILD_LOG };
    }

    if(isShort) return { query, results, total: results.length };

    // If this is a chapter reference, show that chapter first instead of broad token noise.
    if(ref && ref.chapter && !ref.verse){
      const chapterRows = index.filter(rec => rec.action && rec.action.type === 'verse' && rec.action.book === ref.book && rec.action.chapter === ref.chapter);
      for(const r of chapterRows){
        results.push({type:r.type,category:r.category,catShort:r.catShort,catBadge:r.catBadge,title:r.title,preview:r.preview,reference:r.reference,matchedIn:'chapter reference',score:9000,action:r.action});
      }
      return { query, results, total: results.length, indexLog: INDEX_BUILD_LOG };
    }

    // Score every index record
    const scored = [];
    const phrase = queryLower;
    const tokens = queryLower.split(/\s+/).filter(t=>t.length>=2);
    // Stopwords still count for phrase/proximity matching, but are down-weighted
    // for plain token-hit scoring so "in" doesn't score like "rooted" does.
    const meaningfulTokens = tokens.filter(t => !SEARCH_STOPWORDS.has(t));
    const scoreTokens = meaningfulTokens.length ? meaningfulTokens : tokens;
    const wordPhrase = ' ' + phrase + ' '; // whole-word phrase probe

    // Current chapter for context boost (per spec: boost current-chapter results)
    const curBook = window.currentBook;
    const curChapter = window.currentChapter;

    // Rewards verses where the query's real (non-stopword) words all appear
    // close together and in the same order, even when Scripture phrases them
    // with extra words in between — e.g. query "rooted in love" should credit
    // "being ROOTED and grounded IN LOVE" (Eph 3:17) almost as strongly as a
    // literal substring match, instead of only full-credit exact phrases.
    // Returns 0 if any token is missing or they appear out of order; otherwise
    // a score that's highest when the words are adjacent and falls off as the
    // gap between the first and last token grows.
    function proximityScore(text){
      if(scoreTokens.length < 2) return 0;
      const words = text.split(/\s+/);
      let searchFrom = 0;
      let firstIdx = -1, lastIdx = -1;
      for(const tok of scoreTokens){
        let found = -1;
        for(let i=searchFrom;i<words.length;i++){
          if(words[i].toLowerCase().replace(/[^a-z']/g,'').indexOf(tok) !== -1){ found = i; break; }
        }
        if(found === -1) return 0;
        if(firstIdx === -1) firstIdx = found;
        lastIdx = found;
        searchFrom = found + 1;
      }
      const span = lastIdx - firstIdx + 1;
      const extraWords = Math.max(0, span - scoreTokens.length);
      // Adjacent (no extra words) scores highest; each intervening word reduces it.
      return Math.max(0, 260 - extraWords*45);
    }

    for(const rec of index){
      let score = 0;
      let matchedIn = null;
      const txt = rec.searchText;
      const displayedTxt = rec.displayedText || txt;
      const supportTxt = rec.supportText || '';
      // Exact phrase match — biggest boost. Compared on normalised text and on
      // whole-word boundaries, so punctuation in the verse never breaks a phrase
      // and "art" no longer matches inside "heart". For Scripture, displayed Bible
      // text outranks support/root metadata.
      const nr = recNorm(rec);
      const wholeDisp = nr.d.indexOf(wordPhrase) !== -1;
      const wholeTxt = !wholeDisp && nr.t.indexOf(wordPhrase) !== -1;
      const wholeTitle = nr.title.indexOf(wordPhrase) !== -1;
      if(isQuoted && !wholeDisp && !wholeTxt && !wholeTitle) continue; // exact only
      if(wholeDisp){
        score += rec.priority * 14 + 350;
        matchedIn = 'Bible text';
      } else if(wholeTxt){
        score += rec.priority * 7 + 120;
        matchedIn = 'phrase';
      } else if(!isQuoted && nr.d.indexOf(phrase) !== -1){
        score += rec.priority * 5;       // inside a longer word (e.g. "begin" in "beginning")
        matchedIn = 'Bible text';
      } else if(!isQuoted && nr.t.indexOf(phrase) !== -1){
        score += rec.priority * 2.5;
        matchedIn = 'phrase';
      }
      // Token matches. Scored on the meaningful (non-stopword) tokens so common
      // words like "in"/"the" can't make a weak, mostly-irrelevant match look
      // as strong as one that actually contains the words someone is searching
      // for. Displayed text gets full credit; support metadata gets smaller
      // credit so definitions/roots enrich search without hijacking it.
      let tokenHits = 0;
      let displayedTokenHits = 0;
      if(!isQuoted) for(const tok of scoreTokens){
        const wt = ' ' + tok + ' ';
        if(nr.t.indexOf(wt) !== -1 || txt.indexOf(tok) !== -1) tokenHits++;
        if(nr.d.indexOf(wt) !== -1 || displayedTxt.indexOf(tok) !== -1) displayedTokenHits++;
      }
      if(displayedTokenHits === scoreTokens.length && scoreTokens.length>0){
        score += rec.priority * 5;
        if(!matchedIn) matchedIn = 'Bible text tokens';
        // All the real words are present — check how close together they are.
        score += proximityScore(displayedTxt);
      } else if(tokenHits === scoreTokens.length && scoreTokens.length>0){
        score += rec.priority * 2;
        if(!matchedIn) matchedIn = 'all tokens';
      } else if(displayedTokenHits > 0){
        score += rec.priority * displayedTokenHits;
        if(!matchedIn) matchedIn = 'Bible text partial';
      } else if(tokenHits > 0){
        score += Math.max(8, rec.priority * tokenHits * 0.35);
        if(!matchedIn) matchedIn = 'metadata partial';
      }

      // Title hits — significant boost
      if(nr.title === wordPhrase){ score += rec.priority * 30; matchedIn = 'exact title'; }
      else if(wholeTitle){ score += rec.priority * 15; matchedIn = matchedIn || 'title'; }

      // Current-chapter boost — nudges results from the chapter someone's
      // already reading, but only once they've matched something real; a
      // small flat bonus so it can't make a verse that only matches a
      // stopword ("in") outrank a strong match somewhere else in the Bible.
      if(curBook && curChapter && rec.action && score > 0){
        if(rec.action.type === 'verse' && rec.action.book === curBook && rec.action.chapter === curChapter){
          score += 60;
          matchedIn = (matchedIn||'context') + ' • this chapter';
        }
      }

      if(score > 0) scored.push({rec, score, matchedIn});
    }

    scored.sort((a,b) => b.score - a.score);

    // Weak, low-confidence matches (a single short/common word hit somewhere
    // in support metadata) are kept out of the user-facing list entirely once
    // there's any real signal in the result set — otherwise a 3-word search
    // can surface tens of thousands of rows that share nothing but "in" or
    // "the", burying the verse someone actually wants and freezing the UI
    // trying to render all of them. Every scored row is still produced above;
    // this only trims the long, noisy tail before it reaches the screen.
    const MAX_RESULTS = 300;
    const strongRows = scored.filter(x => x.score >= 60);
    const rowsForDisplay = (strongRows.length >= 5 ? strongRows : scored).slice(0, MAX_RESULTS);

    // Do not let high-frequency words get trapped in the first loaded books.
    // Example: "Jesus" appears so often that a naive score-sort can show
    // Matthew/Mark only, making the user think Luke-Revelation are missing.
    // For large Scripture result sets, spread results across every available book
    // while preserving score order inside each book. This never drops a result —
    // it only reorders so every book gets represented instead of the highest-
    // scoring book crowding out everything else.
    function diversifyScriptureResults(rows){
      const scripture = rows.filter(x => x.rec && x.rec.category === 'Scripture Passages' && x.rec.action && x.rec.action.book);
      const other = rows.filter(x => !(x.rec && x.rec.category === 'Scripture Passages' && x.rec.action && x.rec.action.book));
      if(scripture.length < 80) return rows;

      // Only diversify Scripture rows where the user's word/phrase is actually
      // visible in the Bible/translation text. Support-only hits (themes,
      // definableWords, root metadata) stay after direct Bible-text hits. This
      // prevents searches like “Christ” from being flooded by OT “anointing”
      // metadata before the NT verses that actually say Christ.
      const directScripture = scripture.filter(row => {
        const nr = recNorm(row.rec);
        return nr.d.indexOf(wordPhrase) !== -1 || nr.title.indexOf(wordPhrase) !== -1;
      });
      const supportScripture = scripture.filter(row => !directScripture.includes(row));
      if(directScripture.length < 20) return rows;

      const order = (window.BIBLE_INDEX || []).map(b => b.slug);
      const buckets = {};
      for(const row of directScripture){
        const book = row.rec.action.book;
        if(!buckets[book]) buckets[book] = [];
        buckets[book].push(row);
      }
      const diversified = [];
      let added = true;
      while(added){
        added = false;
        for(const book of order){
          const bucket = buckets[book];
          if(bucket && bucket.length){
            diversified.push(bucket.shift());
            added = true;
          }
        }
      }
      // Keep source cards, then lower-confidence support-only Scripture hits —
      // every match is included, nothing truncated.
      return diversified.concat(other).concat(supportScripture);
    }

    // Capped above to the top MAX_RESULTS by score so a broad query can't
    // flood the DOM with thousands of rows; diversifyScriptureResults then
    // spreads whatever's left across books so one book can't crowd out others.
    const finalRows = diversifyScriptureResults(rowsForDisplay);
    for(const s of finalRows){
      const r = s.rec;
      results.push({
        type: r.type,
        category: r.category,
        catShort: r.catShort,
        catBadge: r.catBadge,
        title: r.title,
        preview: r.preview,
        reference: r.reference,
        matchedIn: s.matchedIn,
        score: s.score,
        action: r.action
      });
    }

    return { query, results, total: results.length, indexLog: INDEX_BUILD_LOG };
  }

  // --------------------------- Recent Searches ---------------------------
  const RECENT_KEY = 'swrv-search-recent';
  function getRecent(){
    try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); }
    catch(e){ return []; }
  }
  function addRecent(q){
    if(!q || q.length < 2) return;
    let recent = getRecent().filter(x => x.toLowerCase() !== q.toLowerCase());
    recent.unshift(q);
    recent = recent.slice(0,8);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(recent)); } catch(e){}
  }

  // --------------------------- UI Open/Close + Render ---------------------------
  function highlight(text, query){
    if(!text) return '';
    if(!query) return _esc(text);
    const words = normText(query).split(' ').filter(Boolean);
    if(!words.length) return _esc(text);
    const GAP = '[^\\p{L}\\p{N}\\p{M}]+';
    const W = '(?<![\\p{L}\\p{N}\\p{M}])', E = '(?![\\p{L}\\p{N}\\p{M}])';
    const src = String(text);
    let re;
    try {
      re = new RegExp(W+'('+words.map(escapeRegex).join(GAP)+')'+E, 'giu');
      if(!re.test(src)){
        const alt = words.filter(w => w.length > 1 && !SEARCH_STOPWORDS.has(w)).map(escapeRegex);
        re = alt.length ? new RegExp(W+'('+alt.join('|')+')'+E, 'giu') : null;
      }
    } catch(e){ re = null; }
    if(!re) return _esc(src);
    re.lastIndex = 0;
    let out = '', last = 0, m;
    while((m = re.exec(src)) !== null){
      if(!m[0]){ re.lastIndex++; continue; }
      out += _esc(src.slice(last, m.index)) + '<mark>' + _esc(m[0]) + '</mark>';
      last = m.index + m[0].length;
    }
    return out + _esc(src.slice(last));
  }
  function _esc(s){
    return (s||'').toString()
      .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  }

  // Currently active category filter (null = all)
  let activeCategoryFilter = null;
  // Last search outcome — kept so filter clicks can re-render without re-searching
  let lastSearchOutcome = null;

  function renderResults(searchOutcome){
    const out = document.getElementById('searchResults');
    const help = document.getElementById('searchHelp');
    lastSearchOutcome = searchOutcome;
    if(!searchOutcome){
      out.innerHTML = '';
      out.style.display = 'none';
      help.style.display = '';
      activeCategoryFilter = null;
      return;
    }
    help.style.display = 'none';
    out.style.display = '';

    const { query, results, total } = searchOutcome;
    if(total === 0){
      out.innerHTML = '<div class="search-no-results">No results for <b>'+_esc(query)+'</b>.<br><br>'+
        'Try: a Bible reference (<span class="search-no-results-suggestion" onclick="setSearchAndRun(\'Genesis 3\')">Genesis 3</span>), '+
        'a person (<span class="search-no-results-suggestion" onclick="setSearchAndRun(\'Moses\')">Moses</span>), '+
        'a theme (<span class="search-no-results-suggestion" onclick="setSearchAndRun(\'covenant\')">covenant</span>), '+
        'or a Strong\'s number (<span class="search-no-results-suggestion" onclick="setSearchAndRun(\'H7225\')">H7225</span>).</div>';
      return;
    }

    // Group by category — preserve insertion order
    const groups = new Map();
    for(const r of results){
      // Gate: skip locked books in Scripture Passages
      if(r.category === 'Scripture Passages' && r.book && window.isBookLocked && window.isBookLocked(r.book)) continue;
      const cat = r.category || 'Other';
      if(!groups.has(cat)) groups.set(cat, []);
      groups.get(cat).push(r);
    }

    // Category display order
    const orderHint = ['Scripture Passages','Historical Library','Enoch','Hebrew Words','Greek Words','Dictionary / Glossary',
                       'Questions & Answers','Translation Loss Notes','People','Places','Themes',
                       'Chronological Events','Cultural Context','Companion Sources','Josephus'];
    const ordered = [];
    for(const c of orderHint){ if(groups.has(c)) ordered.push(c); }
    for(const c of groups.keys()){ if(!ordered.includes(c)) ordered.push(c); }

    const html = [];

    // === Category filter chips (per spec) — only show if 2+ categories ===
    if(ordered.length >= 2){
      html.push('<div class="search-filter-bar">');
      html.push('<button class="search-filter-chip'+(!activeCategoryFilter?' active':'')+'" onclick="searchFilterCategory(null)">All <span class="search-filter-count">'+total+'</span></button>');
      for(const cat of ordered){
        const isActive = activeCategoryFilter === cat;
        const badge = groups.get(cat)[0].catBadge || '';
        html.push('<button class="search-filter-chip'+(isActive?' active':'')+'" onclick="searchFilterCategory('+JSON.stringify(cat).replace(/"/g,'&quot;')+')">'+badge+' '+_esc(cat)+' <span class="search-filter-count">'+groups.get(cat).length+'</span></button>');
      }
      html.push('</div>');
    }

    // Search coverage notice: lets the user know if background indexing is still finishing.
    if(window.SWRV_PRELOAD_STATUS && !window.SWRV_PRELOAD_STATUS.complete){
      html.push('<div class="search-indexing-note">Indexing full Bible… '+(window.SWRV_PRELOAD_STATUS.loaded||0)+'/'+(window.SWRV_PRELOAD_STATUS.total||0)+' books loaded. Results will refresh automatically.</div>');
    }

    // === Result groups ===
    for(const cat of ordered){
      if(activeCategoryFilter && cat !== activeCategoryFilter) continue;
      const list = groups.get(cat);
      if(!list || list.length === 0) continue;
      // No per-category cap — every match renders, every time.
      html.push('<div class="search-cat-header">'+list[0].catBadge+' '+_esc(cat)+
                ' <span class="search-cat-count">'+list.length+'</span></div>');
      for(const r of list){
        html.push('<button class="search-result" onclick="searchOpen('+JSON.stringify(r.action).replace(/"/g,'&quot;')+')">');
        html.push('<div class="search-result-top">');
        html.push('<div class="search-result-title">'+highlight(r.title, query)+'</div>');
        const matchLabel = r.matchedIn ? ' • '+r.matchedIn : '';
        html.push('<div class="search-result-cat-badge">'+_esc(r.catShort||cat.slice(0,8))+matchLabel+'</div>');
        html.push('</div>');
        if(r.preview) html.push('<div class="search-result-preview">'+highlight(r.preview, query)+'</div>');
        if(r.reference && r.reference !== r.title) html.push('<div class="search-result-meta">'+_esc(r.reference)+'</div>');
        html.push('</button>');
      }
    }
    // Add unlock notice if there are locked results
    let hasLockedResults = false;
    for(const r of results){
      if(r.category === 'Scripture Passages' && r.book && window.isBookLocked && window.isBookLocked(r.book)){
        hasLockedResults = true;
        break;
      }
    }
    if(hasLockedResults && results.length > 0){
      html.push('<div class="search-unlock-notice">Unlock the full Bible to search all 66 books → <a href="https://www.swrvonthego.pro" target="_blank">swrvonthego.pro</a></div>');
    }
    out.innerHTML = html.join('');
  }

  function filterCategoryInner(cat){
    activeCategoryFilter = cat;
    if(lastSearchOutcome) renderResults(lastSearchOutcome);
  }

  function renderRecentSearches(){
    const recent = getRecent();
    const wrap = document.getElementById('searchRecent');
    if(!wrap) return;
    if(recent.length === 0){ wrap.innerHTML = ''; return; }
    const html = ['<div class="search-recent-title">Recent</div><div class="search-recent-items">'];
    for(const q of recent){
      html.push('<button class="search-recent-item" onclick="setSearchAndRun('+JSON.stringify(q).replace(/"/g,'&quot;')+')">'+_esc(q)+'</button>');
    }
    html.push('</div>');
    wrap.innerHTML = html.join('');
  }

  // --------------------------- Result navigation ---------------------------
  function openResult(action){
    if(!action || !action.type) return;
    closeSearchInner();
    if(action.type === 'verse'){
      // Navigate using the app's source-of-truth navigation so the Book / Chapter / Verse controls update too.
      try {
        if(typeof openVerseReference === 'function'){
          openVerseReference(action.book, action.chapter || 1, action.verse || 1);
        } else if(typeof loadBook === 'function'){
          loadBook(action.book);
        }
      } catch(e){ console.error('search nav fail', e); }
    } else if(action.type === 'definition'){
      if(typeof showDef === 'function') showDef(action.key);
    } else if(action.type === 'person'){
      if(typeof showPerson === 'function') showPerson(action.key);
    } else if(action.type === 'strongs'){
      if(typeof showStrongs === 'function') showStrongs(action.id);
    } else if(action.type === 'place'){
      // Use showPlace if defined, else best-effort modal
      if(typeof showPlace === 'function'){ showPlace(action.key); }
      else {
        const p = (window.PLACES||{})[action.key];
        if(p) alert(action.key + '\n\n' + (p.biblical||p.region||''));
      }
    } else if(action.type === 'theme'){
      if(typeof showTheme === 'function'){ showTheme(action.key); }
      else {
        const t = (window.THEMES||{})[action.key];
        if(t) alert((t.label||action.key) + '\n\n' + (t.description||''));
      }
    } else if(action.type === 'parallel'){
      // Open the first passage of the parallel group
      const p = (window.PARALLEL_PASSAGES||[]).find(x => x.id === action.id);
      if(p && p.passages && p.passages.length){
        const ref = parseReference(p.passages[0]);
        if(ref) openResult({type:'verse', book:ref.book, chapter:ref.chapter, verse:ref.verse});
      }
    } else if(action.type === 'prophecy'){
      // Open the prophecy passage
      const p = (window.PROPHECY_FULFILLMENT||[]).find(x => x.id === action.id);
      if(p && p.prophecy){
        const ref = parseReference(p.prophecy);
        if(ref) openResult({type:'verse', book:ref.book, chapter:ref.chapter, verse:ref.verse});
      }
    } else if(action.type === 'event'){
      // No dedicated event modal — find a passage to jump to
      const ev = (window.CHRONOLOGICAL_EVENTS||[]).find(e=>e.id===action.id);
      if(ev && ev.passages && ev.passages.length){
        const firstRef = ev.passages[0];
        const parsed = parseReference(firstRef);
        if(parsed) openResult({type:'verse', book:parsed.book, chapter:parsed.chapter, verse:parsed.verse});
      }
    } else if(action.type === 'cultural_card'){
      if(typeof showCulturalCard === 'function') showCulturalCard(action.passage);
    } else if(action.type === 'instruction_card'){
      if(typeof showInstruction === 'function') showInstruction(action.passage);
    } else if(action.type === 'group_card'){
      if(typeof showGroupCard === 'function') showGroupCard(action.key);
    } else if(action.type === 'religion_card'){
      if(typeof showReligionCard === 'function') showReligionCard(action.key);
    } else if(action.type === 'enoch'){
      if(typeof openEnochReader === 'function'){
        document.getElementById('modal').classList.add('show');
        document.body.classList.add('modal-open');
        openEnochReader(action.section, action.chapter);
      }
    } else if(action.type === 'apocrypha'){
      if(typeof openApocryphaReader === 'function'){
        document.getElementById('modal').classList.add('show');
        document.body.classList.add('modal-open');
        openApocryphaReader(action.key, action.chapter);
      }
    }
  }

  // Keeps the drawer inside the *visible* viewport. When the on-screen keyboard
  // opens (iOS especially), the visual viewport shrinks and iOS may also scroll
  // the page to reveal the focused input — a position:fixed layer sized to the
  // layout viewport then ends up partly off-screen or under the keyboard, which
  // is how the search bar / last results end up unreachable. Pinning the drawer
  // to visualViewport's offset+height keeps the input row on screen on any
  // phone, with or without a keyboard.
  function syncSearchDrawerToViewport(){
    const drawer = document.getElementById('searchDrawer');
    const vv = window.visualViewport;
    if(!drawer || !vv) return;
    const keyboardUp = (window.innerHeight - vv.height) > 120;
    drawer.style.top = vv.offsetTop + 'px';
    drawer.style.bottom = 'auto';
    drawer.style.height = vv.height + 'px';
    // The home-indicator inset is irrelevant while the keyboard covers it.
    drawer.style.paddingBottom = keyboardUp ? '0px' : '';
  }
  function resetSearchDrawerViewport(){
    const drawer = document.getElementById('searchDrawer');
    if(!drawer) return;
    drawer.style.top = '';
    drawer.style.bottom = '';
    drawer.style.height = '';
    drawer.style.paddingBottom = '';
  }
  function openSearchInner(){
    if(!window.SWRV_SEARCH_VERSES && !window.__swrvSearchIdxLoading){
      window.__swrvSearchIdxLoading = true;
      const sc = document.createElement('script');
      sc.src = 'data/search-verses.js?v=20261220si1'; sc.async = true;
      sc.onload = function(){
        if(typeof window.invalidateSearchIndex === 'function') window.invalidateSearchIndex();
        const inp = document.getElementById('searchInput');
        if(inp && inp.value.trim() && typeof window.runSearch === 'function') window.runSearch();
      };
      document.head.appendChild(sc);
    }
    // The prebuilt index (above) replaces downloading every book just to search.
    if(window.SWRV_startBiblePreload && !window.__swrvSearchIdxLoading && !window.SWRV_SEARCH_VERSES) window.SWRV_startBiblePreload();
    const drawer = document.getElementById('searchDrawer');
    drawer.classList.add('show');
    document.body.style.overflow = 'hidden';
    if(window.visualViewport){
      syncSearchDrawerToViewport();
      window.visualViewport.addEventListener('resize', syncSearchDrawerToViewport);
      window.visualViewport.addEventListener('scroll', syncSearchDrawerToViewport);
    }
    renderRecentSearches();
    setTimeout(() => {
      const input = document.getElementById('searchInput');
      if(input){ input.focus(); }
    }, 50);
  }
  function closeSearchInner(){
    const drawer = document.getElementById('searchDrawer');
    drawer.classList.remove('show');
    document.body.style.overflow = '';
    if(window.visualViewport){
      window.visualViewport.removeEventListener('resize', syncSearchDrawerToViewport);
      window.visualViewport.removeEventListener('scroll', syncSearchDrawerToViewport);
    }
    resetSearchDrawerViewport();
  }

  let searchDebounce = null;
  function runSearchInner(){
    const input = document.getElementById('searchInput');
    const q = input.value;
    clearTimeout(searchDebounce);
    if(!q || !q.trim()){
      renderResults(null);
      return;
    }
    searchDebounce = setTimeout(() => {
      const outcome = runSearchQuery(q);
      renderResults(outcome);
    }, 90);
  }

  function handleSearchKeydownInner(ev){
    if(ev.key === 'Escape'){ closeSearchInner(); return; }
    if(ev.key === 'Enter'){
      const q = document.getElementById('searchInput').value.trim();
      if(!q) return;
      // If it parses as a verse reference, jump immediately
      const ref = parseReference(q);
      if(ref){
        addRecent(q);
        openResult({type:'verse', book:ref.book, chapter:ref.chapter, verse:ref.verse});
        return;
      }
      // Otherwise run search; if exactly one result, open it
      const out = runSearchQuery(q);
      if(out && out.results.length === 1){
        addRecent(q);
        openResult(out.results[0].action);
      } else {
        addRecent(q);
        renderResults(out);
      }
    }
  }

  function setSearchAndRunInner(q){
    addRecent(q);
    const input = document.getElementById('searchInput');
    if(input){
      input.value = q;
      runSearchInner();
    }
  }

  // If the user searches before the background Bible preload is finished,
  // re-run the visible search automatically once all book files are loaded.
  // This prevents common searches like "Jesus" from appearing to stop around Mark
  // simply because later New Testament files had not finished indexing yet.
  window.addEventListener('swrv-bible-preload-complete', function(){
    SEARCH_INDEX = null;
    INDEX_BUILD_LOG = null;
    const drawer = document.getElementById('searchDrawer');
    const input = document.getElementById('searchInput');
    if(drawer && drawer.classList.contains('show') && input && input.value.trim()){
      runSearchInner();
    }
  });

  // --------------------------- Public API ---------------------------
  window.openSearch = openSearchInner;
  window.closeSearch = closeSearchInner;
  window.runSearch = runSearchInner;
  window.handleSearchKeydown = handleSearchKeydownInner;
  window.setSearchAndRun = setSearchAndRunInner;
  window.searchOpen = openResult;
  window.searchFilterCategory = filterCategoryInner;
  window.parseSearchReference = parseReference;
  window.buildSearchIndex = buildIndex;
  window.runSearchQuery = runSearchQuery;
  // Called by the bible-preloader after new books load so search re-indexes
  // them on the next query instead of returning the stale cached index.
  window.invalidateSearchIndex = function(){ SEARCH_INDEX = null; INDEX_BUILD_LOG = null; };

  // Keyboard shortcut — Cmd/Ctrl+K opens search
  document.addEventListener('keydown', (e) => {
    if((e.metaKey || e.ctrlKey) && e.key === 'k'){
      e.preventDefault();
      openSearchInner();
    }
    // / when not in an input opens search
    if(e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA'){
      const drawer = document.getElementById('searchDrawer');
      if(!drawer.classList.contains('show')){
        e.preventDefault();
        openSearchInner();
      }
    }
  });

})();
