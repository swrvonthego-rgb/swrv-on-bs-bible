#!/usr/bin/env node
// Fills strongsTags ([{w, sId}]) on verses that have none, from the STEPBible
// word-for-word interlinear in data/interlinear/. Usage: node tools/backfill-strongs-tags.js [--write]
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..');
global.window = {}; require(path.join(ROOT, 'data/bible-index.js'));
let filled = 0;
for (const b of window.BIBLE_INDEX) {
  if (b.slug === 'Genesis') continue;
  const file = path.join(ROOT, 'data/bible', b.slug + '.js');
  require(file); require(path.join(ROOT, 'data/interlinear', b.slug + '.js'));
  const bk = window.BIBLE[b.slug], il = window.SWRV_IL[b.slug]; let changed = false;
  for (const c in bk) for (const v in (bk[c].verses || {})) {
    const x = bk[c].verses[v];
    if (x.strongsTags && x.strongsTags.length) continue;
    const words = il[c + ':' + v]; if (!words) continue;
    x.strongsTags = words.filter(w => w[3] && !/^H9\d{3}$/.test(w[3])).map(w => ({ w: w[0], sId: w[3] }));
    if (x.strongsTags.length) { filled++; changed = true; }
  }
  if (changed && process.argv.includes('--write'))
    fs.writeFileSync(file, 'window.BIBLE = window.BIBLE || {};\nwindow.BIBLE[' + JSON.stringify(b.slug) + '] = ' + JSON.stringify(bk) + ';');
}
console.log('verses filled:', filled);
