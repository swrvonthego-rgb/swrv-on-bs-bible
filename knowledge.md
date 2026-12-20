# HANDOFF — SWRV Kingdom Bible

For the next coding agent (e.g. FreeBuff) picking this up cold. Read this, then
`CLAUDE.md` and `AGENTS.md` (project rules). `knowledge.md` is an identical copy.

Last updated: 2026-12-20.

---

## 1. What the app is

A premium, offline-first study Bible ("SWRV Kingdom Bible") for first-time and
serious readers: every word taps through to the exact Hebrew/Aramaic/Greek word
used in that verse, cultural notes explain what American readers miss, and
1 Enoch, Jubilees, the Apocrypha and the Dead Sea Scrolls are woven in at the
verse where each belongs (clearly labeled, never mixed into the 66 books).
Going to the Apple App Store via Capacitor. Owner wants 100% public-domain /
openly-licensed content (no royalties).

- Live: **https://bible.swrvonthego.pro** (also https://swrv-on-bs-bible.swrvonthego.workers.dev)
- Repo: `swrvonthego-rgb/swrv-on-bs-bible`, branch `main` (mirror branch `claude/push-bible-app-github-ni8II`)
- Owner's main site (separate repo `SWRV-OTG-TEMPLATE`, live from branch
  `claude/deploy-cloudflare-pages-xirf0j`, NOT `main`) links to the Bible.

## 2. How it is built

- **No build step.** Static PWA: `index.html` + plain JS modules in `js/` + data
  as JS globals in `data/` (e.g. `window.BIBLE["John"]`, `window.GENESIS`).
- **Server:** one Cloudflare Worker, `worker.js` (auth, sync, account deletion,
  audio streaming, R2-served files). Config `wrangler.jsonc`.
  - D1 database binding `DB` (`swrv-bible-db`): tables `users`, `notes`,
    `bookmarks`, `reading_progress` (schema.sql), plus `user_state` and
    `apple_accounts`, which the Worker creates on first use.
  - R2 bucket binding `LIBRARY_BUCKET` (`swrv-bible-library`): BSB audio,
    audio manifest/timings, `jubilees.js` (excluded from assets via `.assetsignore`).
  - Custom domain `bible.swrvonthego.pro` via `routes` + `"workers_dev": true`.
- **iOS:** Capacitor 8 (`capacitor.config.json`, `webDir: "."`). No `ios/`
  folder in the repo — owner builds on a Mac (see `APP-STORE-KIT.md`).
- **Service worker** `sw.js`: cache-first for `CORE_ASSETS`; `CACHE_NAME` must change on every deploy that touches core files.
- **User state:** `localStorage` keys `swrv_*` (bookmarks, notes, highlights
  `swrv_text_hl`, plan, streak, theme, font...). Synced as one JSON blob via
  `/api/sync` when signed in (`js/engage.js`).

## 3. Files & modules (and where new features hook in)

| File | What it does / hook points |
|---|---|
| `js/app.js` (~7.8k lines, core) | Reader render (`_loadChapterCore`, `renderVerseText`), Study sheet (`openStudySheet`, `switchStudyTab`, `renderTabDefine`), word engine (`resolveContextualWordSense` → interlinear `_ilMatch` first), highlights (`_commitHL`), bookmarks/notes, modals (`showModal`), typography panel (`FAMILIES` list incl. Cardo/EB Garamond), share links (`?b=&c=&v=`). |
| `js/search.js` | Global search (`runSearchQuery`, `buildIndex`). Uses prebuilt `data/search-verses.js` for books not loaded. Phrase/quoted search, whole-word matching. |
| `js/engage.js` | Today panel (streak, plans, Verse of the Day), chapter swipe, cultural-note pills (`decorateCulture`), sync, daily nudge. **Wraps `window._loadChapterCore`** → `onChapter()` is the per-chapter hook. |
| `js/woven.js` | Companion texts inline (`WOVEN` list, whole-book readers, Interweave switch). Add placements here. |
| `js/manuscripts.js` + `data/manuscript-variants.js` | "≠ Manuscripts" markers + side-by-side MT/DSS/LXX sheet (18 entries). Add rows to the data file. Also wraps `_loadChapterCore`. |
| `js/concordance.js` + `data/concordance.js` | "Every verse with this word" (MutationObserver on Study sheet). |
| `js/prophecy.js` | Prophecy & Fulfillment screen over `data/prophecy-fulfillment.js` (60 pairs). |
| `js/feedback.js` | Fly-to animation, View/Undo toasts, "new in Memory" badge (wraps toggleBookmark/saveNote/_commitHL/showModal). |
| `js/theme.js` | Named theme picker + Match my phone. |
| `js/native.js` | iOS only: haptics, daily reminder (Today panel), status bar. |
| `js/credits.js` | Credits & Licenses screen. |
| `js/reading-polish.js` | Keeps tapped word's underline. |
| `js/tour.js` | 17-step tour (`STEPS`). |
| `js/auth.js` | Email/Google/Apple sign-in client. |
| `css/styles.css` | **Protected** (see rules). Base styles/themes. |
| `css/engage.css` | Styles for all newer modules (Today, woven, manuscripts, concordance, prophecy, credits, Apple button...). |
| `css/parchment-calm.css` | Additive parchment readability layer (88% overlay, darker ink, faint underlines, study-font weight). Delete to revert. |
| `css/landing-parchment.css` | Additive parchment-paper look for the welcome/landing page (warm tan sheet, sepia ink, gold buttons). Delete to revert to the dark landing page. |
| `css/fonts.css`, `css/fonts-study.css` | Bundled fonts (`assets/fonts`, licences in `assets/fonts/LICENSES`). |
| `data/interlinear/<Book>.js` | STEPBible word alignment per book, lazy-loaded. |
| `data/cultural-context-cards*.js` | 92 cultural notes keyed by verse (`window.CULTURAL_CARDS`). |
| `data/dead-sea-scrolls-v2.js` | Loaded DSS data. `data/dead-sea-scrolls.js` = old backup, not loaded. |
| `tools/` | Builders: `build_interlinear.py`, `build_concordance.js`, `build_search_index.js`, `build_dss_v2.py`, `fix-jps-versification.js`, `backfill-strongs-tags.js`. Re-run builders after data changes. |

## 4. Done & deployed (newest first, commit ids on `main`)

- `4d29afd` App Store kit: new listing copy + checklist (`APP-STORE-KIT.md`)
- `e53b3f5` Credits & Licenses screen
- `9677e31` Native touches: haptics, daily reminder, status bar
- `bb49724` Prophecy & Fulfillment screen
- `2dafdcb` Prebuilt offline search index
- `b69a991` Parchment readability layer + Cardo / EB Garamond
- `e84ebfa` Concordance ("Every verse with this word")
- `93f8502` Manuscript differences + fix of the Library-loading break
- `19f5d4c` Fonts bundled locally
- `9ddb2cf` DSS: Charles 1913 Damascus Document + original summaries
- `31078d4` Google sign-in starts from page origin
- `3a0123a` Removed copyrighted Amplified text; Sign in with Apple
- `4ab8fc0` 33 context notes for misquoted verses
- `48bd56c` / `a783239` / `3e84772` / `4fdfe2a` Companion texts woven in full (86 placements), Genesis prologue, exact-word study (STEPBible), 42 cultural notes
- `6f8ebbf` / `0f4abfc` Custom domain bible.swrvonthego.pro
- `e1219bf` Bible data audit: JPS/LXX versification re-filed (1,528 verses), Genesis 31:55 restored, Strong's tags backfilled
- `d419546` Save animations; `c0ad63e` theme picker; `19a58ad` tour; `8896e8d` Today/plans/streak/swipe/sync; `8a99038` share links; earlier: search, highlighting, UI fixes.

## 5. Still to build (in order)

1. In-app purchases — **skipped by owner** (only if premium packs are ever sold; must use Apple IAP / StoreKit 2 via a Capacitor plugin).
2. Future roadmap (owner's list):
   - Tap-to-define words inside 1 Enoch and Jubilees (and other companion texts) using a Bible dictionary (reuse `showDef` / dictionary data; companion texts are plain strings in `woven.js` readers).
   - Cultural context notes across every text (companion books too), not just the 92 verse notes.
   - Audio modes (e.g. plan playlists, read-along modes, speed).
   - More passage-specific word meanings (only 87 curated in `data/contextual-sense-notes.js`).
3. Nice-to-have: more manuscript-variant rows; finish 1 Enoch text (partial in `data/enoch.js`); fix residual JPS split at Psalm 70 title and Isaiah 64:1; delete or fix the broken Cloudflare Pages project `swrv-on-bs-bible-site` (returns 500; CLAUDE.md still mentions it).

## 6. Licensing decisions

- Bible texts: BSB (public domain 2023), KJV (PD in US; Crown copyright in UK), JPS 1917, Masoretic Hebrew, Textus Receptus Greek, Brenton LXX — all PD.
- **Amplified Bible:** 588 Genesis verses of the Lockman Amplified text were in `data/genesis.js` under a false "SWRV synthesis" label — **removed** (`3a0123a`). Never re-add. SWRV's own Amplified-*style* files (`amp-style.js`, `exodus*-amp-style.js`, `leviticus-amp-style.js`) are original and fine.
- **Dead Sea Scrolls:** old "scholarly paraphrase" file had unclear provenance. Now: Damascus Document = R. H. Charles 1913 (PD) from the archive.org University of Toronto scan (pseudepigrapha.com transcription NOT used — it forbids reproduction); other six scrolls = original summaries labeled "Summary (not a translation)". Old file kept as backup, unloaded — **exclude it from the iOS bundle**.
- **STEPBible** TAHOT/TAGNT: CC BY 4.0 — attribution shown in Credits & Licenses and Study sheet.
- Strong's, BDB, Thayer, Charles (Enoch, Jubilees), KJV 1611/Brenton Apocrypha, Whiston Josephus, Edersheim: PD.
- **Fonts:** all bundled (no Google Fonts requests), SIL OFL 1.1, licence texts in `assets/fonts/LICENSES`.
- BSB audio recordings: licence **not yet confirmed** (owner to check).
- Cultural notes and summaries: original © SWRV On The Go; scholars cited as background only.

## 7. Deploy

- Push to `main` → GitHub Actions `.github/workflows/deploy.yml`: install wrangler → apply D1 schema (fails harmlessly: token lacks D1 rights) → `wrangler deploy` → sync Worker secrets (after deploy, with retries) → R2 syncs.
- Check runs: `gh api repos/swrvonthego-rgb/swrv-on-bs-bible/actions/runs?per_page=1` (gh porcelain is blocked; use `gh api`).
- **GitHub secrets (names only):** `CLOUDFLARE_API_TOKEN`, `SESSION_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `APPLE_SERVICES_ID`, `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY`, `APPLE_BUNDLE_ID` (optional, defaults `com.swrvonthego.bible`), `GROQ_API_KEY` (stale, unused — can delete). Cloudflare account id is in the workflow file.
- Health: `GET /api/health` → `hasDatabase`, `hasAuth`, `hasGoogleSignIn`, `hasAppleSignIn`.

## 8. Sign-in setup

**Google** (working server-side; owner to test on phone): Google Cloud Console → Credentials → OAuth client `440433673926-nasksd6j…` → Authorized redirect URIs must include `https://bible.swrvonthego.pro/api/auth/google/callback` and `https://swrv-on-bs-bible.swrvonthego.workers.dev/api/auth/google/callback`; secret in GitHub `GOOGLE_CLIENT_SECRET`. Test trick: callback with a fake code → `invalid_grant` means the secret is right; `invalid_client` means wrong.

**Apple** (code done, waiting on owner keys): developer.apple.com → App ID `com.swrvonthego.bible` with Sign in with Apple → Services ID (e.g. `com.swrvonthego.bible.web`) with domains `bible.swrvonthego.pro`, `swrv-on-bs-bible.swrvonthego.workers.dev` and return URLs `https://<domain>/api/auth/apple/callback` → Key with Sign in with Apple (.p8, Key ID) → Team ID → put the four `APPLE_*` secrets in GitHub → push to deploy → `/api/health` shows `hasAppleSignIn: true`. In Xcode add the Sign in with Apple capability. Routes: `/api/auth/apple/start`, `/callback` (form_post), `/native` (iOS identity token). Account deletion revokes Apple tokens.

## 9. Owner's standing rules

- **Additive only.** Don't rewrite or delete existing architecture/UI. Add new files/modules; keep originals as backup (e.g. old DSS file, commented Google Fonts links in `index.html`).
- `css/styles.css`, fonts, colours, themes are **protected** unless the owner explicitly asks (CLAUDE.md). Put changes in additive CSS files.
- **Run a syntax check on every script** after edits: `for f in $(grep -o '<script src="[^"]*"' index.html | sed 's/<script src="//;s/"//;s/?.*//'); do [ -f "$f" ] && node --check "$f" || echo BAD $f; done` and `node --check worker.js`.
- "Always merge it and put it live": commit → push `main` → confirm the Actions run succeeded → curl the live file. Don't call something fixed until it's on `main` and deployed.
- Reports: **plain, short**. End every change with "What you need to do" (re-check live first).
- Commits end with the session attribution lines (see CLAUDE/AGENTS).

## 10. Known bugs & gotchas

- **Library loading break (fixed in `93f8502`):** a `sed` edit put a `//` comment before a trailing comma in `js/preload-library.js`, so the file failed to parse and the Library stopped loading. Always syntax-check.
- **Caching:** static assets are `immutable` for a year. When you change a file, bump its `?v=` in `index.html` **and** in `sw.js` `CORE_ASSETS`, and bump `CACHE_NAME`. Book files use `BIBLE_BOOK_DATA_VERSION` in `app.js`.
- **D1 migrations don't run in CI** (token lacks D1 edit). Create new tables at runtime with `CREATE TABLE IF NOT EXISTS` (see `ensureUserState`, `ensureAppleTable` in `worker.js`).
- **Secrets right after deploy** can fail ("latest version isn't currently deployed") — the workflow retries; keep that.
- `"workers_dev": true` must stay in `wrangler.jsonc` or the workers.dev address 404s.
- OAuth flows must start from the page's own origin (`location.origin`), not `SWRV_API_BASE` (hardcoded to workers.dev in `index.html`).
- Several modules wrap `window._loadChapterCore` (engage, manuscripts); wrappers copy flags — keep that pattern.
- Some verses' `definableWords` list words not in the verse (harmless; only words in the text are underlined).
- JPS text: residual mismatches at Psalm 70 title and Isaiah 64:1 (source splits differently).
- Python PIL is broken in the cloud container — use headless Chromium canvas for image maths.
- Capacitor plugins pinned to 8.x (9.x needs Capacitor 9).
- Pages project `swrv-on-bs-bible-site.pages.dev` returns 500 — unused; Workers is the real deployment.

## 11. Owner to-do (as of handoff)

1. Add the four Apple secrets (section 8).
2. Test Google sign-in on a phone.
3. Confirm the BSB audio licence.
4. On a Mac: `npm install`, `npx cap add ios` / `npx cap sync ios`, add Sign in with Apple capability, remove `data/dead-sea-scrolls.js` from the bundle, archive & upload (`APP-STORE-KIT.md`).
