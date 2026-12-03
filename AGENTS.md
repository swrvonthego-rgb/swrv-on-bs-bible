# AGENTS.md: SWRV Kingdom Study Bible

Read this first. It works for any AI or coding agent (Claude, ChatGPT, FreeBuff, others). Same rules for everyone.

## What this is
SWRV Kingdom Study Bible (repo: swrv-on-bs-bible). A whole Bible study web app and PWA, with an iOS wrapper through Capacitor. Static files, no build step. Built by SWRV On The Go LLC (www.swrvonthego.pro). Motto: "Swerve on roadblocks. Let love GPS."

Current scope (see README.md for the older Genesis era description, and the *_NOTES.md and *_REPORT.md files for audit history):
- Full 66 book Bible with BSB as the primary text, WEB extraction underway
- Strong's Hebrew and Greek word level tags, BDB lexicon, curated definitions
- Thread Commentary system, global search, 5 skin themes, chronological reading order
- Apocrypha, Enoch, Jubilees, Dead Sea Scrolls placement and other source data under data/

## Protected files. Never touch without an explicit, separate request
- css/styles.css (all colors, fonts, themes, spacing)
- Font family stacks, font loading strategy, and any --font-*, --*-ink, or theme CSS custom properties, wherever they are set (CSS or JS)
- Color values of any kind (button colors, theme palettes, contrast overrides)

If a task touches any of these as a side effect, stop and ask first, even if it looks small or obviously correct.

## Scope discipline
Do exactly what was asked. Do not turn a bug fix into a broader audit. If you spot other problems, mention them and ask before acting.

## Deploy reality check
Two separate live deployments both auto deploy from main: a Cloudflare Workers deployment and a Cloudflare Pages deployment (see _worker.js for why Pages needs its own entry point). Before saying something is fixed, confirm it is merged into main. A fix in an open or unmerged branch is not live anywhere.

## SWRV Kingdom Study Protocol: 13 Rules (content rules, always apply)
1. The text is the authority.
2. Nothing added. Nothing removed.
3. Report what is written, not what is popular.
4. No opinions. Zero.
5. No whitewashing.
6. No outside sources. The library is closed.
7. No Greek philosophy. No Platonism.
8. No cherry picking.
9. Always define the original word.
10. Always provide cultural and historical context.
11. Flag every translation loss.
12. Read through Ancient Near Eastern eyes.
13. If it cannot be sourced, it cannot be said.

Approved library is public domain only (Rule 06). Amplified style verses are original Hebrew audited paraphrase, clearly labeled, never the copyrighted Amplified Bible.

## Visual rules for any UI work
Five skins: Vintage paper (default), Luxe, Cyberpunk, Earth, Sonic. Apple style design (SF Pro and New York fonts, soft shadows, glass blur, rounded corners, generous whitespace). Builds stay modular. Website URL is always www.swrvonthego.pro with www. Remember the protected file rule above before changing any visual.

## Structure and load order
- index.html is the shell. css/styles.css holds themes. js/app.js is the main app, js/enrichments.js merges deep definitions.
- data/*.js are pure data modules exposed as window globals. Per book text lives in data/bible/ and is lazy loaded.
- Load order matters: data modules first, then js/enrichments.js, then js/app.js.
- _worker.js and worker.js are the Cloudflare entry points. .assetsignore and .wranglerignore control what ships. .github/workflows/deploy.yml handles deploys.
- schema.sql is the Supabase schema. Supabase project name: swrv-bible.
- Run locally: python3 -m http.server 8000 (or npx serve), then open http://localhost:8000
- iOS wrapper: npm run cap:sync, npm run cap:ios. See APP-STORE-KIT.md.

## Standing TODO and roadmap
- Convert the Cloudflare Worker deploy to Pages with GitHub auto deploy once the build is stable.
- Deep editorial layer for the remaining books, one or two books per session.
- Audio roadmap (build later): three narration modes (Scripture only, Study with Kingdom Lens, Deep with definitions), Hebrew and Greek per word pronunciation, ambient music, podcast "Kingdom Genesis with SWRV Birdsong", shareable verse clips, memorization mode. Proof of concept on Genesis 1:1 to 3 first.

## Secrets
This repo is public. Never commit API keys, Supabase service keys, tokens, or .env files. Use placeholders and keep real values in Cloudflare and GitHub secrets.

## How to work with the owner (Swerve)
Short, direct answers. Give the solution, not a list of what cannot be done. Never send emails or formal messages for him without his approval of the draft first. Think globally first when options exist. Do not use his legal name on public or business assets. Use the brand name SWRV BIRDSONG.
