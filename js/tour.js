// SWRV Kingdom Bible — first-run interactive tour
// Walks a new user through the app's real, live UI: a dimmed overlay with a
// "spotlight" cut around each real button, a short tooltip explaining it,
// and Back / Next / Skip controls. Steps point at actual DOM elements, not
// screenshots, so what's taught always matches what's actually there.
(function(){
  var TOUR_SEEN_KEY = 'swrv_tour_seen';

  // ---- helpers used by steps that live inside menus/rails ----
  var _openedMore = false, _openedDock = false;
  function openMore(){
    var pop = document.getElementById('moreMenuPopover');
    if(pop && !pop.classList.contains('open') && !pop.classList.contains('show') && typeof window.toggleMoreMenu === 'function'){
      window.toggleMoreMenu(); _openedMore = true;
    }
  }
  function closeMore(){ if(_openedMore && typeof window.closeMoreMenu === 'function') window.closeMoreMenu(); _openedMore = false; }
  function openDock(){ if(!document.body.classList.contains('side-dock-show')){ document.body.classList.add('side-dock-show'); _openedDock = true; } }
  function closeDock(){ if(_openedDock) document.body.classList.remove('side-dock-show'); _openedDock = false; }
  function openNav(){ var t = document.getElementById('mobileNavToggle'); if(t && t.offsetWidth && t.getAttribute('aria-expanded') === 'false' && typeof window.toggleMobileNav === 'function'){ window.toggleMobileNav(); STEPS._navOpened = true; } }
  function closeNav(){ if(STEPS._navOpened && typeof window.toggleMobileNav === 'function') window.toggleMobileNav(); STEPS._navOpened = false; }
  var tip = function(t){ return '<br><br><span style="opacity:0.75;font-size:12px;">' + t + '</span>'; };

  var STEPS = [
    { title: 'Welcome — a 1-minute tour',
      body: 'This Bible explains itself as you read: original Hebrew and Greek, history, places and people, all one tap away. Here are the finer points so nothing stays hidden.' },
    { selector: '#searchBtn', title: 'Search Everything',
      body: 'Search verses, words, people, places, events, ancient sources and Strong\'s numbers (H430, G26).'
        + tip('Put a phrase in "quotes" for exact matches — "where art thou".') },
    { selector: '#mobileNavToggle, #studyNavBar', before: openNav, after: closeNav, title: 'Move Around the Bible',
      body: 'Pick any book, chapter and verse here, or use the ← → arrows.'
        + tip('Fastest way: swipe left or right on the Bible text to change chapters.') },
    { selector: '#modeChapterBtn', title: 'Chapter or Verse View',
      body: '<b>Chapter</b> shows the whole chapter. <b>Verse</b> focuses on one verse at a time — great for memorizing.' },
    { selector: '.verse .definable', title: 'Tap Any Underlined Word',
      body: 'Every underlined word opens the original Hebrew or Greek behind it — what it meant then, in plain English.' },
    { selector: '.verse .verse-study-chip', title: 'Study Any Verse',
      body: 'Opens the Study panel: <b>Define</b>, <b>Original</b> language, other <b>Translations</b>, <b>Cross Refs</b> (tap one to preview it) and your <b>Notes</b>.' },
    { selector: '.verse .verse-share-chip', title: 'Bookmark, Note, Share',
      body: '🔖 saves the verse, 📝 adds your own note, and ↗ <b>Share</b> sends it with a link that opens right to that verse.' },
    { selector: '.verse .verse-text', title: 'Highlight in Color',
      body: 'Press and hold a word, then drag the handles. A bar appears: pick a color, or Copy / Share just those words.'
        + tip('Selections snap to whole words automatically.') },
    { selector: '#audioBibleBar', title: 'Listen Along',
      body: 'Real recorded Bible audio. The verse being read lights up; tap a verse number to jump there. ↕ follows along, 🔁 keeps going into the next chapter, 🔂 repeats a verse.' },
    { selector: '#dockTodayTab', before: openDock, after: closeDock, title: 'Today: Plans & Streak',
      body: 'Your daily home: <b>Verse of the Day</b>, a <b>reading streak</b>, and <b>reading plans</b> (Bible in a Year, Gospels in 30 Days…). Plan chapters tick off as you read.' },
    { selector: '#dockFontTab', before: openDock, after: closeDock, title: 'Text Size & Music',
      body: '<b>Aa</b> makes the text bigger or smaller. 🎵 <b>Music</b> plays quiet background music while you read. The ‹ tab hides or shows this rail.' },
    { selector: '#readingModeRead', before: openMore, after: closeMore, title: 'Choose Your Depth',
      body: '<b>New Reader</b> keeps it simple. <b>Study</b> adds deep context. <b>Scholar</b> shows everything — lexicons, sources, translation notes.' },
    { selector: '#memoryBtn', before: openMore, after: closeMore, title: 'Your Memory',
      body: 'Everything you\'ve saved in one place: bookmarks, highlights and notes. Tap any one to jump back to it.' },
    { selector: '#libraryBtn', before: openMore, after: closeMore, title: 'The Full Library',
      body: 'Enoch, Jubilees, Josephus, Tobit, Sirach and more — every companion text sourced, dated and labeled.' },
    { selector: '#dssToggleBtn', before: openMore, after: closeMore, title: 'Dead Sea Scrolls Notes',
      body: 'Turn on manuscript notes from the Dead Sea Scrolls, shown right beside the verses they touch. Off by default.'
        + tip('Also in this menu: Change Theme, Layers, Strong\'s, Glossary and A Quick Word.') },
    { selector: '#authHeaderBtn', title: 'Keep It Everywhere',
      body: 'Sign in with email or Google and your notes, highlights, bookmarks, plans and streak follow you to every device.' },
    { title: 'You\'re Ready',
      body: 'Start with today\'s Verse of the Day or a reading plan from <b>☀️ Today</b>. Replay this tour anytime from the 🎯 Tour tab.' }
  ];

  var idx = 0;
  var active = false;
  var resizeHandler = null;

  function $(id){ return document.getElementById(id); }

  function visibleEl(sel){
    if(!sel) return null;
    var list = document.querySelectorAll(sel);
    for(var i=0;i<list.length;i++){ var r = list[i].getBoundingClientRect(); if(r.width > 2 && r.height > 2) return list[i]; }
    return null;
  }
  function fillCard(step){
    $('tourStepTitle').textContent = step.title;
    $('tourStepBody').innerHTML = step.body;
    $('tourStepCount').textContent = 'Step ' + (idx+1) + ' of ' + STEPS.length;
    $('tourBackBtn').style.visibility = idx === 0 ? 'hidden' : 'visible';
    $('tourNextBtn').textContent = idx === STEPS.length - 1 ? 'Finish' : 'Next →';
  }
  var _cleanup = null;
  function positionTour(dir){
    if(!active) return;
    var step = STEPS[idx];
    if(_cleanup && dir !== 0){ try{ _cleanup(); }catch(e){} _cleanup = null; }
    if(step.before && dir !== 0){ try{ step.before(); }catch(e){} _cleanup = step.after || null; }
    var spotlight = $('tourSpotlight');
    var card = $('tourCard');
    // Give menus a moment to open before measuring.
    setTimeout(function(){
      var el = visibleEl(step.selector);
      if(el && !step.before) el.scrollIntoView({behavior:'smooth', block:'center', inline:'nearest'});
      setTimeout(function(){
        fillCard(step);
        var cardW = Math.min(300, window.innerWidth - 24);
        card.style.width = cardW + 'px';
        var cardH = card.offsetHeight || 160;
        if(!el){
          // Intro/outro, or a control this screen doesn't show: centered card, no spotlight.
          spotlight.style.top = (window.innerHeight/2) + 'px'; spotlight.style.left = (window.innerWidth/2) + 'px';
          spotlight.style.width = '0px'; spotlight.style.height = '0px';
          card.style.top = Math.max(12, (window.innerHeight - cardH)/2) + 'px';
          card.style.left = ((window.innerWidth - cardW)/2) + 'px';
          return;
        }
        var r = el.getBoundingClientRect();
        var pad = 6;
        // Large targets (a whole verse/bar): don't spotlight past the screen.
        var top0 = Math.max(4, r.top - pad), bot0 = Math.min(window.innerHeight - 4, r.bottom + pad);
        spotlight.style.top    = top0 + 'px';
        spotlight.style.left   = Math.max(4, r.left - pad) + 'px';
        spotlight.style.width  = (Math.min(window.innerWidth - 4, r.right + pad) - Math.max(4, r.left - pad)) + 'px';
        spotlight.style.height = (bot0 - top0) + 'px';
        var spaceBelow = window.innerHeight - bot0, spaceAbove = top0, top;
        if(spaceBelow > cardH + 20) top = bot0 + 12;
        else if(spaceAbove > cardH + 20) top = top0 - cardH - 12;
        else top = spaceAbove > spaceBelow ? Math.max(12, top0 - cardH - 12) : Math.min(window.innerHeight - cardH - 12, bot0 + 12);
        var left = Math.min(Math.max(12, r.left), window.innerWidth - cardW - 12);
        card.style.top = top + 'px';
        card.style.left = left + 'px';
      }, el && !step.before ? 380 : 60);
    }, step.before ? 220 : 0);
  }

  function _advance(dir){
    var next = idx + dir;
    if(next < 0) next = 0;
    if(next >= STEPS.length){ window.finishTour(); return; }
    idx = next;
    positionTour(dir);
  }

  window.tourNext = function(){ _advance(1); };
  window.tourBack = function(){ _advance(-1); };

  window.finishTour = function(){
    active = false;
    if(_cleanup){ try{ _cleanup(); }catch(e){} _cleanup = null; }
    idx = 0;
    var overlay = $('tourOverlay');
    if(overlay) overlay.classList.remove('show');
    if(resizeHandler){ window.removeEventListener('resize', resizeHandler); resizeHandler = null; }
    try { localStorage.setItem(TOUR_SEEN_KEY, '1'); } catch(e){}
  };
  window.skipTour = window.finishTour;

  window.startAppTour = function(){
    idx = 0;
    active = true;
    var overlay = $('tourOverlay');
    if(!overlay) return;
    // Sit above everything the tour opens (More menu, side rail, sheets).
    overlay.style.zIndex = '100000';
    var card = $('tourCard'); if(card) card.style.zIndex = '100002';
    var sp = $('tourSpotlight'); if(sp) sp.style.zIndex = '100001';
    overlay.classList.add('show');
    positionTour(1);
    resizeHandler = function(){ positionTour(0); };
    window.addEventListener('resize', resizeHandler);
  };

  // The splash page's "Take the Tour" button dismisses the splash, waits a
  // beat for the main app underneath to settle, then starts the tour on the
  // real, now-visible UI.
  window.dismissSplashAndStartTour = function(){
    if(typeof dismissSplash === 'function') dismissSplash();
    setTimeout(function(){ window.startAppTour(); }, 500);
  };

  window.hasSeenTour = function(){
    try { return localStorage.getItem(TOUR_SEEN_KEY) === '1'; } catch(e){ return false; }
  };
})();
