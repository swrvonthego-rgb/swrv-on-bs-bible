#!/usr/bin/env node
// Re-files Hebrew-numbered Old Testament texts (JPS 1917 "TANAKH", the
// Septuagint "LXX_GREEK", and Genesis' JPS-based `synthesized`) under the
// English verse numbers every other text in the app uses.
//
// The English<->Hebrew verse map comes from STEPBible TAHOT (CC BY 4.0),
// whose references look like "Gen.31.55(32.1)" = English 31:55, Hebrew 32:1.
//
// Usage: node tools/fix-jps-versification.js <dir-with-TAHOT-files> [--write]
const fs = require('fs'), path = require('path');
const SRC = process.argv[2], WRITE = process.argv.includes('--write');
const ROOT = path.join(__dirname, '..');
global.window = {};
require(path.join(ROOT, 'data/bible-index.js'));

const CODES = 'Gen Exo Lev Num Deu Jos Jdg Rut 1Sa 2Sa 1Ki 2Ki 1Ch 2Ch Ezr Neh Est Job Psa Pro Ecc Sng Isa Jer Lam Ezk Dan Hos Jol Amo Oba Jon Mic Nam Hab Zep Hag Zec Mal'.split(' ');
const OT = window.BIBLE_INDEX.filter(b => b.testament === 'OT');
const code2slug = {}; CODES.forEach((c, i) => code2slug[c] = OT[i].slug);

// English ref -> Hebrew ref, per book (only where they differ)
const e2h = {};
for (const f of fs.readdirSync(SRC).filter(f => /^TAHOT/.test(f))) {
  for (const line of fs.readFileSync(path.join(SRC, f), 'utf8').split('\n')) {
    const m = line.match(/^([1-3]?[A-Za-z]{2,3})\.(\d+)\.(\d+)\((\d+)\.(\d+)\)#01/);
    if (!m || !code2slug[m[1]]) continue;
    (e2h[code2slug[m[1]]] = e2h[code2slug[m[1]]] || {})[m[2] + ':' + m[3]] = m[4] + ':' + m[5];
  }
}

const FIELDS = ['TANAKH', 'LXX_GREEK'];
// Word-overlap similarity, used to decide per chapter whether the stored JPS
// text really is Hebrew-numbered (some chapters were imported correctly).
const STOP = new Set('the and of to in that unto he his him for is was a it they them be shall with not all thou thee thy ye but which from upon by as are were have hath said will my me you your this then there their when so who what at on an or lord god'.split(' '));
const toks = s => new Set(String(s || '').toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !STOP.has(w)));
const sim = (a, b) => { a = toks(a); b = toks(b); if (!a.size || !b.size) return 0; let n = 0; for (const x of a) if (b.has(x)) n++; return n / Math.min(a.size, b.size); };
let moved = 0, cleared = 0, created = 0, removed = 0;
for (const b of OT) {
  const map = e2h[b.slug]; if (!map) continue;
  const file = b.slug === 'Genesis' ? path.join(ROOT, 'data/genesis.js') : path.join(ROOT, 'data/bible', b.slug + '.js');
  const src = fs.readFileSync(file, 'utf8');
  if (b.slug === 'Genesis') require(file); else require(file);
  const bk = b.slug === 'Genesis' ? window.GENESIS : window.BIBLE[b.slug];

  // Snapshot the Hebrew-numbered values as currently stored.
  const old = {};
  for (const c in bk) for (const v in (bk[c].verses || {})) {
    const x = bk[c].verses[v], k = c + ':' + v, o = {};
    FIELDS.forEach(f => { if (x.sources && x.sources[f]) o[f] = x.sources[f]; });
    if (x.sources && x.sources.TANAKH && x.synthesized && x.synthesized.trim() === String(x.sources.TANAKH.text).trim()) o.synth = x.synthesized;
    old[k] = o;
  }
  // English verse list = every stored verse that the English map or identity keeps,
  // plus English verses the data is missing (e.g. Genesis 31:55).
  const createdSet = new Set();
  const hebOnly = new Set(Object.values(map).filter(h => !map[h] && !Object.keys(map).includes(h)));
  for (const e in map) {
    const [c, v] = e.split(':');
    if (!bk[c] || v === '0') continue;   // Psalm titles are Hebrew verse 1, not an English verse
    if (!bk[c].verses[v]) {                          // English verse missing from data
      const bookName = b.display || b.slug;
      bk[c].verses[v] = { ref: bookName + ' ' + c + ':' + v, synthesized: '', sources: {}, definableWords: [], peopleInVerse: [] };
      created++; createdSet.add(e);
    }
  }
  // Decide per English chapter: remap only if the JPS text lines up with the
  // KJV better under the Hebrew numbering than as stored.
  const remapCh = {};
  for (const c in bk) {
    let id = 0, mp = 0;
    for (const v in (bk[c].verses || {})) {
      const e = c + ':' + v, x = bk[c].verses[v], kj = x.sources && x.sources.KJV && x.sources.KJV.text;
      if (!kj) continue;
      id += sim(old[e] && old[e].TANAKH && old[e].TANAKH.text, kj);
      const h = map[e] || e; mp += sim(old[h] && old[h].TANAKH && old[h].TANAKH.text, kj);
    }
    remapCh[c] = mp > id + 0.5;
  }
  for (const c in bk) for (const v in (bk[c].verses || {})) {
    const e = c + ':' + v, x = bk[c].verses[v];
    const h = map[e] || e;
    if (h === e || (!remapCh[c] && !createdSet.has(e))) continue;            // numbering identical, or already English-numbered
    const from = old[h] || {};
    x.sources = x.sources || {};
    FIELDS.forEach(f => {
      if (from[f]) { x.sources[f] = from[f]; moved++; }
      else if (x.sources[f]) { delete x.sources[f]; cleared++; }
    });
    if ((old[e] && old[e].synth !== undefined) || !x.synthesized) {
      x.synthesized = from.synth || (x.sources.BSB && x.sources.BSB.text) || (x.sources.KJV && x.sources.KJV.text) || '';
    }
  }
  // Drop verse numbers that exist only in Hebrew numbering (e.g. Genesis 32:33)
  // once their text has been re-filed — English Bibles have no such verse.
  const engKeys = new Set(Object.keys(map));
  for (const c in bk) for (const v in (bk[c].verses || {})) {
    const k = c + ':' + v, x = bk[c].verses[v];
    const isHebOnly = !engKeys.has(k) && Object.values(map).includes(k) && !(x.sources && (x.sources.KJV || x.sources.BSB));
    if (isHebOnly) { delete bk[c].verses[v]; removed++; }
  }
  // Genesis 31:55 was missing from every English source in the data.
  if (b.slug === 'Genesis' && bk['31'] && bk['31'].verses['55'] && !bk['31'].verses['55'].sources.KJV) {
    bk['31'].verses['55'].sources.KJV = { text: 'And early in the morning Laban rose up, and kissed his sons and his daughters, and blessed them: and Laban departed, and returned unto his place.' };
  }
  if (WRITE) {
    const head = b.slug === 'Genesis' ? 'window.GENESIS = ' : 'window.BIBLE = window.BIBLE || {};\nwindow.BIBLE[' + JSON.stringify(b.slug) + '] = ';
    fs.writeFileSync(file, head + JSON.stringify(bk) + ';');
  }
}
console.log({ moved, cleared, created, removed, written: WRITE });
