// SWRV Kingdom Bible — service worker for offline / PWA support
// Pre-caches the app shell PLUS the full curated study layer AND all 65 books
// of the Bible text at install time, so the entire study tool — Genesis deep
// build, all 16 NT cards, lexicons, people/place/theme cards, cultural /
// instruction / religion cards, chronological events, parallel passages,
// prophecy fulfillment, AMP-style, plot panels, heartbeat, culture boxes, BDB,
// Strong's HEB+GRK, Enoch, glossary, definitions, context resolver, PLUS the
// complete Bible in all translations — is offline-ready immediately after
// install. Audio still streams from R2 with Range support for efficient seeking.
// Bumping this string is what forces every returning device to drop its
// entire old asset cache (see the activate handler below, which deletes
// any cache whose name isn't CACHE_NAME) — it must change on any deploy
// that touches core JS/CSS, or a device that already has this app
// installed/cached can keep serving old script/style bytes indefinitely,
// even though the server is already serving the new deploy (cache-first
// below never re-checks the network for a URL it already has cached).
const CACHE_NAME = 'swrv-kingdom-bible-v20261220landparch1';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/styles.css?v=20261206ux4',
  './css/fonts.css?v=20261220fonts1',
  './css/fonts-study.css?v=20261220parch1',
  './css/parchment-calm.css?v=20261220parch1',
  './css/landing-parchment.css?v=20261220lp1',
  './css/audio-sync.css?v=20260820audio1',
  './css/chapter-context.css?v=20260818ctx1',
  './css/side-dock.css?v=20260819dockfix10',
  './css/button-feel.css?v=20260819feel1',
  // Active JS bundle
  './js/app.js?v=20261220parch1',
  './js/tour.js?v=20261206tour3',
  './js/chapter-context.js?v=20260918merge1',
  './js/floating-widgets.js?v=20260804dock1',
  './js/side-dock.js?v=20260819dockfix4',
  './js/audio-bible.js?v=20260825highlightui1',
  './js/search.js?v=20261220si1',
  './js/engage.js?v=20261213fb1',
  './js/theme.js?v=20261206thm1',
  './js/woven.js?v=20261220dss2',
  './js/feedback.js?v=20261213fb1',
  './data/manuscript-variants.js?v=20261220mv1',
  './js/manuscripts.js?v=20261220mv1',
  './js/concordance.js?v=20261220cc1',
  './js/reading-polish.js?v=20261220parch1',
  './js/prophecy.js?v=20261220pf1',
  './js/native.js?v=20261220nt1',
  './js/credits.js?v=20261220cr1',
  './js/tap-define.js?v=20261220td1',
  './css/tap-define.css?v=20261220td1',
  './data/cultural-context-cards-2.js?v=20261207cc2',
  './data/cultural-context-cards-3.js?v=20261213cc3',
  './css/engage.css?v=20261207il1',
  './js/preload-bible.js?v=20261213audit1',
  './js/enrichments.js?v=20260825def1',
  // PWA icons + splash
  './assets/cover.png',
  './assets/icons/icon-180.png',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  // Red Letter data — Jesus's direct words
  './data/red-letters.js',
  // Deep Definition Bible Engine — new layers
  './data/english-bible-dictionary.js?v=20260812def1',
  './data/study-adam-eve.js?v=20260721study1',
  './data/definitions.js?v=20260812def1',
  './data/high-priority-definitions.js?v=20260818priorities1',
  './data/high-priority-definitions-batch2.js?v=20260818priorities2',
  './data/dictionary-comprehensive-batch-3.js?v=20260818dict3',
  './data/dictionary-comprehensive-batch-4.js?v=20260818dict4',
  './data/dictionary-batch-5-6.js?v=20260818dict56',
  './data/dictionary-batch-7-massive.js?v=20260818dict7',
  './data/dictionary-batch-8.js?v=20260818dict8',
  './data/dictionary-batch-9.js?v=20260818dict9',
  './data/dictionary-batch-10.js?v=20260818dict10',
  './data/dictionary-batch-11.js?v=20260818dict11',
  './data/dictionary-batch-12.js?v=20260818dict12',
  './data/dictionary-batch-13.js?v=20260818dict13',
  './data/dictionary-batch-14.js?v=20260818dict14',
  './data/dictionary-core-a.js?v=20260818core2',
  './data/dictionary-core-b.js?v=20260818core2',
  './data/dictionary-core-c.js?v=20260818core2',
  './data/dictionary-core-d.js?v=20260818core2',
  './data/dictionary-core-e.js?v=20260818core2',
  './data/dictionary-hebrew-greek.js?v=20260818hg1',
  './data/dictionary-new-words.js?v=20260819new1',
  './data/dictionary-originals-fill.js?v=20260819fill1',
  './data/strongs-sense-map.js?v=20260522deepword3',
  './data/foundational-word-families.js?v=20260522deepword3',
  './data/concept-completeness-pack.js?v=20260522deepword3',
  './data/contextual-sense-notes.js?v=20260522deepword3',
  './data/context-sense-disambiguator.js?v=20260522deepword3',
  './data/cultural-context-cards.js?v=20260522deepword3',
  './data/instruction-classification.js?v=20260522deepword3',
  // People / nations / religion layer
  './data/person-context-cards.js?v=20260522deepword3',
  './data/group-nation-cards.js?v=20260522deepword3',
  './data/religion-context-cards.js?v=20260522deepword3',
  './data/peoples.js?v=20260522deepword3',
  './data/places.js?v=20260522deepword3',
  './data/place-coords.js?v=20260624coords1',
  './data/themes.js?v=20260522deepword3',
  // Core data + audit + index
  './data/audit.js?v=20260522deepword3',
  './data/bible-index.js?v=20260522deepword3',
  './data/source-categories.js?v=20260522deepword3',
  './data/sources-manifest.js?v=20260522deepword3',
  './data/sources.js?v=20261220noamp',
  // Chronology + cross-refs + companion sources
  './data/chronological-events.js?v=20260522deepword3',
  './data/chronological-map.js?v=20260522deepword3',
  './data/cross-refs.js?v=20260522deepword3',
  './data/cross-source-map.js?v=20260522deepword3',
  './data/parallel-passages.js?v=20260522deepword3',
  './data/prophecy-fulfillment.js?v=20260522deepword3',
  './data/enoch.js?v=20260522deepword3',
  // Lexicons (Strong's HEB+GRK, BDB)
  './data/strongs-hebrew.js?v=20260522deepword3',
  './data/strongs-greek.js?v=20260522deepword3',
  './data/bdb-hebrew.js?v=20260522deepword3',
  // Audio narration + media glue
  // Genesis 1-4 + Exodus + Leviticus deep-build enrichments
  './data/genesis.js?v=20261220noamp',
  './data/pre-history.js?v=20260522deepword3',
  './data/plot-panels.js?v=20260522deepword3',
  './data/heartbeat-callouts.js?v=20260522deepword3',
  './data/culture-boxes-deep.js?v=20260522deepword3',
  './data/amp-style.js?v=20260522deepword3',
  // Exodus chapter-by-chapter enrichments (8 segments × 5 types)
  './data/exodus-pre-history.js?v=20260522deepword3',
  './data/exodus-amp-style.js?v=20260522deepword3',
  './data/exodus-culture.js?v=20260522deepword3',
  './data/exodus-definitions.js?v=20260825def1',
  './data/exodus-heartbeat.js?v=20260522deepword3',
  './data/exodus-plot-panels.js?v=20260522deepword3',
  './data/exodus34-amp-style.js?v=20260522deepword3',
  './data/exodus34-culture.js?v=20260522deepword3',
  './data/exodus34-definitions.js?v=20260825def1',
  './data/exodus34-heartbeat.js?v=20260522deepword3',
  './data/exodus34-plot-panels.js?v=20260522deepword3',
  './data/exodus57-amp-style.js?v=20260522deepword3',
  './data/exodus57-culture.js?v=20260522deepword3',
  './data/exodus57-definitions.js?v=20260825def1',
  './data/exodus57-heartbeat.js?v=20260522deepword3',
  './data/exodus57-plot-panels.js?v=20260522deepword3',
  './data/exodus812-amp-style.js?v=20260522deepword3',
  './data/exodus812-culture.js?v=20260522deepword3',
  './data/exodus812-definitions.js?v=20260825def1',
  './data/exodus812-heartbeat.js?v=20260522deepword3',
  './data/exodus812-plot-panels.js?v=20260522deepword3',
  './data/exodus1315-amp-style.js?v=20260522deepword3',
  './data/exodus1315-culture.js?v=20260522deepword3',
  './data/exodus1315-definitions.js?v=20260825def1',
  './data/exodus1315-heartbeat.js?v=20260522deepword3',
  './data/exodus1315-plot-panels.js?v=20260522deepword3',
  './data/exodus1618-amp-style.js?v=20260522deepword3',
  './data/exodus1618-culture.js?v=20260522deepword3',
  './data/exodus1618-definitions.js?v=20260825def1',
  './data/exodus1618-heartbeat.js?v=20260522deepword3',
  './data/exodus1618-plot-panels.js?v=20260522deepword3',
  './data/exodus1924-amp-style.js?v=20260522deepword3',
  './data/exodus1924-culture.js?v=20260522deepword3',
  './data/exodus1924-definitions.js?v=20260825def1',
  './data/exodus1924-heartbeat.js?v=20260522deepword3',
  './data/exodus1924-plot-panels.js?v=20260522deepword3',
  './data/exodus2540-amp-style.js?v=20260522deepword3',
  './data/exodus2540-culture.js?v=20260522deepword3',
  './data/exodus2540-definitions.js?v=20260825def1',
  './data/exodus2540-heartbeat.js?v=20260522deepword3',
  './data/exodus2540-plot-panels.js?v=20260522deepword3',
  // Leviticus enrichments
  './data/leviticus-pre-history.js?v=20260522deepword3',
  './data/leviticus-amp-style.js?v=20260522deepword3',
  './data/leviticus-culture.js?v=20260522deepword3',
  './data/leviticus-definitions.js?v=20260825def1',
  './data/leviticus-heartbeat.js?v=20260522deepword3',
  './data/leviticus-plot-panels.js?v=20260522deepword3',
  // All 65 books of the Bible (offline-ready at install)
  './data/bible/1Chronicles.js',
  './data/bible/1Corinthians.js',
  './data/bible/1John.js',
  './data/bible/1Kings.js',
  './data/bible/1Peter.js',
  './data/bible/1Samuel.js',
  './data/bible/1Thessalonians.js',
  './data/bible/1Timothy.js',
  './data/bible/2Chronicles.js',
  './data/bible/2Corinthians.js',
  './data/bible/2John.js',
  './data/bible/2Kings.js',
  './data/bible/2Peter.js',
  './data/bible/2Samuel.js',
  './data/bible/2Thessalonians.js',
  './data/bible/2Timothy.js',
  './data/bible/3John.js',
  './data/bible/Acts.js',
  './data/bible/Amos.js',
  './data/bible/Colossians.js',
  './data/bible/Daniel.js',
  './data/bible/Deuteronomy.js',
  './data/bible/Ecclesiastes.js',
  './data/bible/Ephesians.js',
  './data/bible/Esther.js',
  './data/bible/Exodus.js',
  './data/bible/Ezekiel.js',
  './data/bible/Ezra.js',
  './data/bible/Galatians.js',
  './data/bible/Habakkuk.js',
  './data/bible/Haggai.js',
  './data/bible/Hebrews.js',
  './data/bible/Hosea.js',
  './data/bible/Isaiah.js',
  './data/bible/James.js',
  './data/bible/Jeremiah.js',
  './data/bible/Job.js',
  './data/bible/Joel.js',
  './data/bible/John.js',
  './data/bible/Jonah.js',
  './data/bible/Joshua.js',
  './data/bible/Jude.js',
  './data/bible/Judges.js',
  './data/bible/Lamentations.js',
  './data/bible/Leviticus.js',
  './data/bible/Luke.js',
  './data/bible/Malachi.js',
  './data/bible/Mark.js',
  './data/bible/Matthew.js',
  './data/bible/Micah.js',
  './data/bible/Nahum.js',
  './data/bible/Nehemiah.js',
  './data/bible/Numbers.js',
  './data/bible/Obadiah.js',
  './data/bible/Philemon.js',
  './data/bible/Philippians.js',
  './data/bible/Proverbs.js',
  './data/bible/Psalms.js',
  './data/bible/Revelation.js',
  './data/bible/Romans.js',
  './data/bible/Ruth.js',
  './data/bible/SongofSolomon.js',
  './data/bible/Titus.js',
  './data/bible/Zechariah.js',
  './data/bible/Zephaniah.js'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE_NAME)
      .then(c => c.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;

  const accept = e.request.headers.get('accept') || '';
  const isHtmlNavigation = e.request.mode === 'navigate' || accept.includes('text/html');

  // HTML/navigation must be network-first so a new deployment reaches users.
  if (isHtmlNavigation) {
    e.respondWith(
      fetch(e.request).then(resp => {
        if (resp.ok) {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then(c => c.put(e.request, clone));
        }
        return resp;
      }).catch(() => caches.match(e.request).then(cached => cached || caches.match('./index.html')))
    );
    return;
  }

  // Static assets stay cache-first for offline speed.
  // IMPORTANT: never fall back to index.html for script/style/font/JSON asset
  // requests. Returning the HTML shell for a .js request makes the browser try
  // to parse HTML as JavaScript — a syntax error that silently breaks whatever
  // that file defines (this is what was killing the search: search.js would
  // resolve to index.html on a flaky fetch and openSearch was never defined).
  const dest = e.request.destination;
  const isCodeAsset = dest === 'script' || dest === 'style' || dest === 'font' ||
                      /\.(js|css|json|woff2?|ttf)(\?|$)/i.test(new URL(e.request.url).pathname);

  e.respondWith(
    caches.match(e.request).then(cached => {
      if (cached) return cached;
      return fetch(e.request).then(resp => {
        if (resp.ok && resp.type === 'basic') {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then(c => c.put(e.request, clone));
        }
        return resp;
      }).catch(() => {
        // For code assets, fail honestly (network error) instead of handing
        // back HTML. For images/other, index.html fallback is harmless enough,
        // but for code it must never happen.
        if (isCodeAsset) return Response.error();
        return caches.match('./index.html');
      });
    })
  );
});
