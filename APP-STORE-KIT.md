# SWRV Kingdom Bible — App Store Submission Kit

Everything needed to get the app onto the Apple App Store. Sections marked
**[YOU — needs a Mac]** require macOS + Xcode + an Apple Developer account
($99/yr). Everything else is ready in this repo. (Previous version of this
kit: see git history.)

App identity (set in `capacitor.config.json`):
- **App name:** SWRV Kingdom Bible
- **Bundle ID:** `com.swrvonthego.bible`
- **Live web app / API:** https://bible.swrvonthego.pro (also https://swrv-on-bs-bible.swrvonthego.workers.dev)
- **Publisher:** SWRV On The Go LLC — Atlanta, GA

---

## 1. Listing copy (paste into App Store Connect)

**App Name (30 char max):**
`SWRV Kingdom Bible`

**Subtitle (30 char max):**
`Hebrew & Greek, in context`  (26)

**Promotional Text (170 char max, editable anytime):**
`Tap any word for the exact Hebrew or Greek behind it. Read Enoch, Jubilees and the Dead Sea Scrolls right where they belong. Works offline.`  (139)

**Description:**
```
SWRV Kingdom Bible is a study Bible for people who want to know what Scripture
meant to the people who first heard it — the words, the culture, and the
ancient texts around it — in plain English.

TAP ANY WORD
• See the exact Hebrew, Aramaic or Greek word used in that verse, how it is
  translated there, its dictionary form and grammar
• Strong's numbers, Brown-Driver-Briggs and Thayer's lexicons
• "Every verse with this word": all the places a Hebrew or Greek word appears,
  and how it is translated across the Bible

CONTEXT AMERICAN READERS MISS
• Over 90 cultural notes on the verses most often misread — turn the other
  cheek, Sodom, "I can do all things," Jeremiah 29:11, Romans 13 and more
• A background card for every chapter of the Bible
• Where Christians genuinely disagree, the main views are shown side by side

THE WHOLE STORY, WOVEN TOGETHER
• 1 Enoch, Jubilees, Tobit, Judith, Wisdom, Sirach, Baruch, 1–2 Maccabees and
  the Dead Sea Scrolls, placed at the exact verse they belong to — every one
  clearly labeled with what it is and who treats it as Scripture
• Manuscript differences: see where the Dead Sea Scrolls, the Septuagint and
  the standard Hebrew read differently, side by side
• Prophecy & Fulfillment: 60 Old Testament promises next to their New
  Testament fulfillments

READ EVERY DAY
• Verse of the Day, reading streaks and five reading plans
• Daily reading reminder
• Recorded Bible audio that highlights each verse as it is read
• Highlights, bookmarks and notes — synced to all your devices when you sign in
  with Apple, Google or email
• Search the whole Bible offline: phrases, names, themes or Strong's numbers

MADE FOR READING
• Berean Standard Bible and King James Version, with JPS 1917, Hebrew,
  Greek and Septuagint for comparison
• Five themes including Parchment and a dark Royal Night; Match my phone
• Study fonts Cardo and EB Garamond; adjustable text size
• Works offline. No ads. No tracking.

Built only from public-domain texts, openly licensed scholarship (STEPBible,
CC BY 4.0) and original material — see Credits & Licenses in the app.
```

**Keywords (100 char max, comma-separated, no spaces):**
`bible,study,hebrew,greek,strongs,enoch,jubilees,dead sea scrolls,kjv,bsb,concordance,interlinear`  (96)

**Support URL:** `https://swrvonthego.pro`
**Marketing URL:** `https://bible.swrvonthego.pro`
**Privacy Policy URL:** `https://bible.swrvonthego.pro/privacy.html`

**Primary category:** Reference
**Secondary category:** Education
**Age rating:** 4+ by default. If you answer "Infrequent/Mild" to Mature/Suggestive Themes or Violence (biblical narrative, the cultural notes on Sodom, war texts), Apple will rate it 9+ — either is acceptable.
**Price:** Free

**What's New (first release):**
`Welcome to SWRV Kingdom Bible.`

---

## 2. App Privacy "nutrition label" (App Store Connect → App Privacy)

Matches `privacy.html`.

| Data type | Collected? | Linked to user? | Used for tracking? | Purpose |
|-----------|-----------|-----------------|--------------------|---------|
| Email address | Yes (only if the user signs in) | Yes | No | App Functionality (account) |
| Name | Yes (only via Apple or Google sign-in, if shared) | Yes | No | App Functionality (account) |
| User Content (notes, highlights, bookmarks, reading plan) | Yes (only when signed in, for sync) | Yes | No | App Functionality |
| Other usage data (reading progress, streak) | Yes (only when signed in) | Yes | No | App Functionality |

- **Tracking:** No. Do NOT add App Tracking Transparency — nothing tracks.
- Fonts are bundled; the app does not contact Google Fonts.
- Reminders are local notifications created on the device.

---

## 3. Screenshots **[YOU]**

Required sizes: 6.9" iPhone (1320 × 2868) and 6.5" iPhone (1242 × 2688);
13" iPad (2064 × 2752) only if you ship an iPad build.

Suggested set (in this order):
1. Parchment chapter with Cardo — "Read the Bible as it was first heard"
2. Tapped word → Study panel, exact Greek word — "Tap any word for the original"
3. Cultural note on Matthew 5:39 (turn the other cheek) — "Context you were never told"
4. Genesis 6 with 1 Enoch woven in — "Enoch, Jubilees & the Dead Sea Scrolls, in place"
5. Manuscript differences, Deuteronomy 32:8 — "See where the ancient copies differ"
6. Today panel: streak, Verse of the Day, plan — "Build a daily habit"
7. "Every verse with this word" for agapē — "A concordance in your pocket"
8. Royal Night theme — "Beautiful by day and night"

App icon: `assets/icons/icon-1024.png` (1024×1024).

---

## 4. Build & submit **[YOU — needs a Mac + Apple Developer account]**

From a Mac with Xcode, in a clone of this repo on `main`:

```bash
npm install
npx cap add ios            # first time only: creates the ios/ Xcode project
npx cap migrate            # only if an older (Capacitor 6) ios/ project already exists
npx cap sync ios           # copies the web app + plugins into the iOS project
npx cap open ios
```

In Xcode:
1. **App** target → **Signing & Capabilities** → choose your Team.
2. **+ Capability → Sign in with Apple** (required for the Apple button).
3. **+ Capability → Push Notifications is NOT needed** (reminders are local).
4. Exclude the backup file `data/dead-sea-scrolls.js` from the app bundle:
   in Xcode's `public/` folder delete that one file after `cap sync` (it is an
   unused backup with uncertain licensing; the app loads `dead-sea-scrolls-v2.js`).
5. Set Version `1.0.0`, Build `1`, destination **Any iOS Device (arm64)**.
6. **Product → Archive → Distribute App → App Store Connect → Upload**.

In App Store Connect: New App (iOS, Bundle ID `com.swrvonthego.bible`, SKU
`swrv-kingdom-bible`), paste Section 1, upload Section 3, complete Section 2,
select the build, **Submit for Review**. Review notes to include:

> Sign in is optional. To test sync, use "Sign in with Apple" or create an email
> account in the app. Account deletion: account button → Delete My Account.
> All Bible texts are public domain; word data is STEPBible (CC BY 4.0) —
> see More → Credits & Licenses.

---

## 5. Before you submit — checklist

- [ ] Sign in with Apple configured: `APPLE_SERVICES_ID`, `APPLE_TEAM_ID`,
      `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY` GitHub secrets set; `/api/health`
      shows `hasAppleSignIn: true`.
- [ ] Google sign-in tested on a phone (redirect URIs for bible.swrvonthego.pro
      and workers.dev in Google Cloud Console).
- [ ] Account deletion works (it also revokes Sign in with Apple).
- [ ] BSB audio recordings: confirm the publisher's license allows use in an app.
- [ ] Airplane-mode test: open the app, read, search, tap words, open Credits.
- [ ] Daily reminder fires at the chosen time on a device.
- [ ] No red errors in Safari Web Inspector.

---

## 6. Guideline notes

- **4.2 Minimum functionality:** the full Bible, lexicons, interlinear,
  companion texts and search are bundled and work offline; native haptics,
  local reminders, the native share sheet and Sign in with Apple are used.
- **4.8 Login services:** Sign in with Apple is offered alongside Google.
- **5.1.1(v) Account deletion:** available in the app; Apple tokens revoked.
- **3.1.1 In-app purchase:** the app is free with no paid content; if premium
  packs are added later they must use Apple in-app purchase.
- **Licensing:** no copyrighted Bible translations are included (the
  Amplified Bible text was removed; Dead Sea Scroll texts are public domain or
  original summaries).
