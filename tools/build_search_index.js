#!/usr/bin/env node
// Builds data/search-verses.js: a compact, prebuilt search record for every verse
// so Search covers the whole Bible offline without loading all 66 book files.
// Per verse: [chapter, verse, shown text, KJV text (if different), people/places/themes, Strong's ids]
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..');
global.window = {}; require(path.join(ROOT, 'data/bible-index.js')); require(path.join(ROOT, 'data/genesis.js'));
const out = {};
let n = 0;
for (const b of window.BIBLE_INDEX) {
  let bk;
  if (b.slug === 'Genesis') bk = window.GENESIS; else { require(path.join(ROOT, 'data/bible', b.slug + '.js')); bk = window.BIBLE[b.slug]; }
  const rows = [];
  for (const c in bk) for (const v in (bk[c].verses || {})) {
    const x = bk[c].verses[v];
    const shown = (x.sources && x.sources.BSB && x.sources.BSB.text) || x.synthesized || x.text || '';
    const kjv = (x.sources && x.sources.KJV && x.sources.KJV.text) || '';
    const tags = [].concat(x.peopleInVerse || [], x.placesInVerse || [], x.themesInVerse || []).join(' ');
    const ids = [...new Set((x.strongsTags || []).map(t => (t.sId || '').replace(/^([HG])0*/, '$1').replace(/[a-z]$/, '')).filter(Boolean))].join(' ');
    rows.push([+c, +v, shown, kjv && kjv !== shown ? kjv : '', tags, ids]);
    n++;
  }
  out[b.slug] = rows;
}
const js = '// Prebuilt verse search index (tools/build_search_index.js). Loaded when Search opens.\nwindow.SWRV_SEARCH_VERSES=' + JSON.stringify(out) + ';\n';
fs.writeFileSync(path.join(ROOT, 'data/search-verses.js'), js);
console.log(n, 'verses,', (js.length / 1e6).toFixed(1), 'MB');
