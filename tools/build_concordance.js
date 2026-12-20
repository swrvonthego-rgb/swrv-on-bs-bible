#!/usr/bin/env node
// Builds data/concordance.js from data/interlinear/*.js (STEPBible, CC BY 4.0):
// for every Strong's number, every verse it occurs in, plus how it is rendered
// in English most often. Loaded on demand only (not at startup).
// Verse ids: base36 of (bookIndex*1e6 + chapter*1000 + verse).
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..');
global.window = {}; require(path.join(ROOT, 'data/bible-index.js'));
const books = window.BIBLE_INDEX.map(b => b.slug);
const idx = {}, render = {};
books.forEach((slug, bi) => {
  require(path.join(ROOT, 'data/interlinear', slug + '.js'));
  const il = window.SWRV_IL[slug];
  for (const key in il) {
    const [c, v] = key.split(':').map(Number);
    const id = (bi * 1e6 + c * 1000 + v).toString(36);
    const seen = new Set();
    for (const w of il[key]) {
      const s = w[3]; if (!s || /^H9\d{3}$/.test(s)) continue;
      if (!seen.has(s)) { (idx[s] = idx[s] || []).push(id); seen.add(s); }
      const en = String(w[2] || '').toLowerCase().replace(/<[^>]*>|\[[^\]]*\]/g, '').replace(/[^a-z' -]/g, '').trim();
      if (en) { const r = (render[s] = render[s] || {}); r[en] = (r[en] || 0) + 1; }
    }
  }
});
const out = {};
for (const s in idx) {
  const top = Object.entries(render[s] || {}).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([e, n]) => e + ':' + n).join('|');
  out[s] = [idx[s].join(','), top];
}
const js = '// Concordance: Strong\'s number -> verses (base36 ids) + top English renderings. Built from STEPBible data (CC BY 4.0).\n' +
  'window.SWRV_CONCORDANCE={books:' + JSON.stringify(books) + ',w:' + JSON.stringify(out) + '};\n';
fs.writeFileSync(path.join(ROOT, 'data/concordance.js'), js);
console.log(Object.keys(out).length, 'Strong\'s numbers,', (js.length / 1e6).toFixed(1), 'MB');
