#!/usr/bin/env python3
"""Build per-book interlinear files from STEPBible TAHOT/TAGNT (CC BY 4.0).

Usage: python3 tools/build_interlinear.py <dir-with-STEP-txt-files>
Writes data/interlinear/<BookSlug>.js:
  window.SWRV_IL["John"] = {"3:16": [[orig, translit, english, strongs, morph, lemma, gloss, lang], ...]}
english = how this word is rendered in this verse; gloss = dictionary meaning
(+ the sense used here). lang: H Hebrew, A Aramaic, G Greek.
Source: STEPBible.org, Tyndale House Cambridge — CC BY 4.0.
"""
import json, os, re, sys, glob

SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(__file__), '..', 'data', 'interlinear')
os.makedirs(OUT, exist_ok=True)

STEP_CODES = ("Gen Exo Lev Num Deu Jos Jdg Rut 1Sa 2Sa 1Ki 2Ki 1Ch 2Ch Ezr Neh Est Job Psa Pro Ecc Sng Isa Jer Lam "
              "Ezk Dan Hos Jol Amo Oba Jon Mic Nam Hab Zep Hag Zec Mal Mat Mrk Luk Jhn Act Rom 1Co 2Co Gal Eph Php Col "
              "1Th 2Th 1Ti 2Ti Tit Phm Heb Jas 1Pe 2Pe 1Jn 2Jn 3Jn Jud Rev").split()
SLUGS = ("Genesis Exodus Leviticus Numbers Deuteronomy Joshua Judges Ruth 1Samuel 2Samuel 1Kings 2Kings 1Chronicles "
         "2Chronicles Ezra Nehemiah Esther Job Psalms Proverbs Ecclesiastes SongofSolomon Isaiah Jeremiah Lamentations "
         "Ezekiel Daniel Hosea Joel Amos Obadiah Jonah Micah Nahum Habakkuk Zephaniah Haggai Zechariah Malachi Matthew "
         "Mark Luke John Acts Romans 1Corinthians 2Corinthians Galatians Ephesians Philippians Colossians 1Thessalonians "
         "2Thessalonians 1Timothy 2Timothy Titus Philemon Hebrews James 1Peter 2Peter 1John 2John 3John Jude Revelation").split()
CODE2SLUG = dict(zip(STEP_CODES, SLUGS))

REF = re.compile(r'^([1-3]?[A-Za-z]{2,3})\.(\d+)\.(\d+)(?:[([][^)\]]*[)\]])?#\d+')

def norm_strong(s):
    m = re.match(r'([HG])0*(\d+)([A-Za-z]?)', s or '')
    return (m.group(1) + m.group(2)) if m else ''

def clean_gloss(base, sub=''):
    base = (base or '').strip()
    sub = (sub or '').strip()
    # forms like ": call_out»to call:3_call_out;_shout"
    here = ''
    if '»' in sub:
        here, rest = sub.split('»', 1)
        here = here.strip(' :')
        rest = rest.split('|')[0]
        base2, _, senses = rest.partition(':')
        base = base or base2
        senses = re.sub(r'^\d+_', '', senses).replace('_', ' ').replace(';', ',').strip(' ,')
        if senses and senses.lower() != (here or '').lower(): here = (here + ' — ' + senses) if here else senses
    elif sub.startswith(':'):
        here = sub.strip(' :')
    here = here.replace('_', ' ').strip()
    if here and here.lower() not in base.lower():
        return base + ' (here: ' + here + ')'
    return base

books = {}
def add(slug, c, v, row):
    books.setdefault(slug, {}).setdefault(f'{c}:{v}', []).append(row)

def greek(path):
    for line in open(path, encoding='utf-8'):
        m = REF.match(line)
        if not m or m.group(1) not in CODE2SLUG: continue
        f = line.rstrip('\n').split('\t')
        if len(f) < 10: continue
        gm = re.match(r'(.*?)\s*\((.*?)\)\s*$', f[1])
        orig, translit = (gm.group(1), gm.group(2)) if gm else (f[1], '')
        orig = orig.strip().rstrip('.,;·:')
        strongs, _, morph = f[3].partition('=')
        lemma, _, gl = f[4].partition('=')
        gloss = clean_gloss(gl, f[9] if len(f) > 9 else '')
        add(CODE2SLUG[m.group(1)], int(m.group(2)), int(m.group(3)),
            [orig, translit, f[2].strip(), norm_strong(strongs), morph.strip(), lemma.strip(), gloss, 'G'])

def hebrew(path):
    for line in open(path, encoding='utf-8'):
        m = REF.match(line)
        if not m or m.group(1) not in CODE2SLUG: continue
        f = line.rstrip('\n').split('\t')
        if len(f) < 12: continue
        dstr, gram = f[4], f[5]
        segs_s = dstr.split('/')
        main = next((i for i, s in enumerate(segs_s) if '{' in s), len(segs_s) - 1)
        segs_g = gram.split('/')
        lang = (gram[:1] or 'H').upper()
        lang = 'A' if lang == 'A' else 'H'
        g = segs_g[main] if main < len(segs_g) else segs_g[-1]
        if main > 0: g = 'H' + g                          # decoder expects the H prefix
        elif lang == 'A': g = 'H' + g[1:]
        sm = re.search(r'\{(H\d+[A-Za-z]?)', dstr)
        strong = norm_strong(sm.group(1) if sm else segs_s[main])
        em = re.search(r'\{H\d+[A-Za-z]?=([^=}]*)=([^}]*)\}', f[11])
        lemma, gl = (em.group(1), em.group(2)) if em else ('', '')
        if gl.startswith(':') or '»' in gl: gloss = clean_gloss('', gl)
        else: gloss = gl.strip()
        add(CODE2SLUG[m.group(1)], int(m.group(2)), int(m.group(3)),
            [re.sub(r'[\\/׃׀]|־$', '', f[1]).strip(), f[2].replace('/', '').replace('\\', ''), f[3].replace('/ ', ' ').replace('/', ' ').strip(),
             strong, g.strip(), lemma.strip(), gloss, lang])

for p in sorted(glob.glob(os.path.join(SRC, 'TAGNT*.txt'))): greek(p)
for p in sorted(glob.glob(os.path.join(SRC, 'TAHOT*.txt'))): hebrew(p)

total = 0
for slug, data in books.items():
    with open(os.path.join(OUT, slug + '.js'), 'w', encoding='utf-8') as fh:
        fh.write('// Interlinear data from STEPBible.org (Tyndale House, Cambridge) — CC BY 4.0\n')
        fh.write('window.SWRV_IL=window.SWRV_IL||{};window.SWRV_IL[' + json.dumps(slug) + ']=')
        json.dump(data, fh, ensure_ascii=False, separators=(',', ':'))
        fh.write(';\n')
    total += sum(len(x) for x in data.values())
print(len(books), 'books,', total, 'words')
