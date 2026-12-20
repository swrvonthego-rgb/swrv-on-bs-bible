// SWRV Kingdom Bible — Manuscript differences (relational table)
// Each row aligns one canonical verse with how the main ancient witnesses read it:
//   mt  = Masoretic Text (the standard Hebrew text most English Old Testaments translate)
//   dss = a Dead Sea Scroll (Qumran / Judean desert), with manuscript siglum
//   lxx = the Septuagint (Greek Old Testament, 3rd–1st century BC)
//   other = Samaritan Pentateuch, a New Testament quotation, Josephus, etc.
// [[double brackets]] mark the words that differ. Readings are SWRV's own short
// English renderings of each witness. `status` says what standard printed
// Bibles kept: 'mt' (Hebrew kept), 'dss' (some modern Bibles adopt the scroll),
// 'mixed'.
window.MANUSCRIPT_VARIANTS = [
  { id:'gen-4-8', ref:'Genesis 4:8', title:'What did Cain say to Abel?',
    mt:'Cain said to Abel his brother. [[—]] And when they were in the field, Cain rose up against Abel.',
    lxx:'Cain said to Abel his brother, [["Let us go out into the field."]] And when they were in the field…',
    other:{ label:'Samaritan Pentateuch, Syriac and Latin Vulgate', text:'Also include [["Let us go out into the field."]]' },
    follows:'KJV and ESV follow the Hebrew (ESV notes the missing words); NIV, NRSV and NLT add "Let\'s go out to the field."',
    why:'The Hebrew says Cain "said" — and then reports nothing. The ancient translations preserve the words, which most scholars think dropped out of the Hebrew by accident.', status:'mixed' },

  { id:'gen-5-3', ref:'Genesis 5:3', title:'How old were the patriarchs? (Genesis 5 and 11)',
    mt:'When Adam had lived [[130]] years, he fathered a son… and named him Seth.',
    lxx:'Adam lived [[230]] years and fathered… Seth.',
    other:{ label:'Samaritan Pentateuch', text:'[[130]] years (agrees with the Hebrew here, but differs elsewhere in Genesis 5 and 11)' },
    follows:'English Bibles follow the Hebrew.',
    why:'The Septuagint adds about 100 years to the age at which most patriarchs father their sons, making the world roughly 1,300 years older from creation to the Flood. Early Christian chronologies that used the Greek Bible counted differently from those based on the Hebrew.', status:'mt' },

  { id:'exo-1-5', ref:'Exodus 1:5', title:'Seventy or seventy-five went down to Egypt?',
    mt:'All the descendants of Jacob were [[seventy]] persons.',
    dss:{ ms:'4QExodᵇ (Qumran Cave 4)', text:'…were [[seventy-five]] persons.' },
    lxx:'…were [[seventy-five]] souls.',
    other:{ label:'Acts 7:14 (Stephen\'s speech)', text:'Joseph called his father Jacob and all his relatives, [[seventy-five]] persons.' },
    follows:'English Bibles follow the Hebrew ("seventy").',
    why:'Stephen\'s "seventy-five" in Acts isn\'t an error: he is quoting the Greek Bible, and a Dead Sea Scroll shows that reading also existed in Hebrew.', status:'mt' },

  { id:'deu-31-1', ref:'Deuteronomy 31:1', title:'Moses "went" or "finished"?',
    mt:'Then Moses [[went and spoke]] these words to all Israel.',
    dss:{ ms:'1QDeutᵇ (Qumran Cave 1)', text:'Then Moses [[finished speaking]] all these words to all Israel.' },
    lxx:'And Moses [[finished speaking]] all these words…',
    follows:'KJV, NIV and ESV follow the Hebrew; NRSV follows the scroll ("When Moses had finished speaking…").',
    why:'The two Hebrew verbs (wayyelek / wayekal) differ by two similar letters. The scroll\'s reading neatly closes Moses\' long speech.', status:'mixed' },

  { id:'deu-32-8', ref:'Deuteronomy 32:8', title:'"Sons of Israel" or "sons of God"?',
    mt:'He fixed the borders of the peoples according to the number of the [[sons of Israel]].',
    dss:{ ms:'4QDeutʲ (Qumran Cave 4)', text:'…according to the number of the [[sons of God]].' },
    lxx:'…according to the number of the [[angels of God]] (some copies: sons of God).',
    follows:'KJV and NIV follow the Hebrew; ESV ("sons of God") and NRSV ("the gods") follow the scroll.',
    why:'One of the most significant differences. The scroll reading pictures God dividing the nations among heavenly beings while keeping Israel as his own portion (v. 9) — the background to Daniel 10\'s "prince of Persia" and to the "sons of God" of Genesis 6 and Job 1.', status:'dss' },

  { id:'deu-32-43', ref:'Deuteronomy 32:43', title:'"Let all God\'s angels worship him"',
    mt:'Rejoice, O nations, with his people, for he avenges the blood of his servants.',
    dss:{ ms:'4QDeutq (Qumran Cave 4)', text:'Rejoice, O heavens, with him, [[and bow down to him, all you gods]], for he avenges the blood of his sons.' },
    lxx:'Rejoice, O heavens, with him, [[and let all the angels of God worship him]]; rejoice, O nations, with his people…',
    other:{ label:'Hebrews 1:6', text:'[["Let all God\'s angels worship him."]]' },
    follows:'KJV and NIV follow the shorter Hebrew; ESV and NRSV include the longer scroll text.',
    why:'Hebrews 1:6 quotes a line that isn\'t in the standard Hebrew at all. The Dead Sea Scroll shows that the longer form of Moses\' song really existed in Hebrew.', status:'dss' },

  { id:'jdg-6-7', ref:'Judges 6:7', title:'A missing prophet\'s speech',
    mt:'Verses 7–10: [[an unnamed prophet rebukes Israel for worshiping the gods of the Amorites]], then the angel appears to Gideon.',
    dss:{ ms:'4QJudgᵃ (Qumran Cave 4)', text:'[[Verses 7–10 are absent]]: verse 6 runs straight into verse 11 and the call of Gideon.' },
    lxx:'Includes verses 7–10.',
    follows:'All English Bibles include verses 7–10.',
    why:'The oldest surviving copy of Judges lacks this short speech, which many scholars think was added during the book\'s editing. It shows that biblical books went through stages before reaching their final form.', status:'mt' },

  { id:'1sa-1-24', ref:'1 Samuel 1:24', title:'Three bulls or a three-year-old bull?',
    mt:'She took him up with her, along with [[three bulls]], an ephah of flour and a skin of wine.',
    dss:{ ms:'4QSamᵃ (Qumran Cave 4)', text:'…with [[a three-year-old bull]]…' },
    lxx:'…with [[a three-year-old calf]]…',
    follows:'KJV follows the Hebrew ("three bullocks"); NIV and ESV follow the scroll ("a three-year-old bull").',
    why:'Verse 25 says "they slaughtered the bull" — singular — which fits the scroll. The Hebrew letters for "three bulls" and "a three-year-old bull" are nearly identical.', status:'dss' },

  { id:'1sa-10-27', ref:'1 Samuel 10:27', title:'The lost paragraph about Nahash',
    mt:'[[(Chapter 11 begins abruptly:)]] Then Nahash the Ammonite went up and besieged Jabesh-gilead.',
    dss:{ ms:'4QSamᵃ (Qumran Cave 4)', text:'[[Nahash king of the Ammonites had been harshly oppressing the Gadites and Reubenites, gouging out every man\'s right eye… but seven thousand men escaped from the Ammonites and entered Jabesh-gilead.]] About a month later Nahash went up…' },
    lxx:'Lacks the paragraph (like the Hebrew).',
    other:{ label:'Josephus, Antiquities 6.68–71', text:'Knows the story of Nahash gouging out right eyes before the siege.' },
    follows:'Most English Bibles follow the Hebrew; NRSV includes the paragraph from the scroll.',
    why:'The scroll explains why Nahash demands the right eye of every man in Jabesh (11:2) — a whole paragraph seems to have dropped out of the standard Hebrew.', status:'mixed' },

  { id:'1sa-17-4', ref:'1 Samuel 17:4', title:'How tall was Goliath?',
    mt:'His height was [[six cubits and a span]] (about 9 ft 9 in / 3 m).',
    dss:{ ms:'4QSamᵃ (Qumran Cave 4)', text:'His height was [[four cubits and a span]] (about 6 ft 9 in / 2 m).' },
    lxx:'His height was [[four cubits and a span]].',
    other:{ label:'Josephus, Antiquities 6.171', text:'[[Four cubits and a span]].' },
    follows:'KJV, NIV and ESV follow the Hebrew ("six cubits"); NET follows the scroll ("close to seven feet").',
    why:'Either way Goliath towered over Israelite soldiers of the time (average about 5 ft 3 in). The oldest witnesses agree on the shorter height.', status:'mixed' },

  { id:'2sa-24-16', ref:'2 Samuel 24:16', title:'David sees the angel',
    mt:'The angel of the LORD was by the threshing floor of Araunah the Jebusite. [[—]]',
    dss:{ ms:'4QSamᵃ (Qumran Cave 4)', text:'…by the threshing floor of Araunah. [[And David lifted up his eyes and saw the angel of the LORD standing between earth and heaven, with a drawn sword in his hand stretched out over Jerusalem; and the elders, clothed in sackcloth, fell on their faces.]]' },
    other:{ label:'1 Chronicles 21:16', text:'Contains the same sentence about David seeing the angel.' },
    follows:'English Bibles follow the Hebrew; the sentence is read in 1 Chronicles 21:16.',
    why:'The scroll of Samuel matches Chronicles here, showing the Chronicler was using a form of Samuel like the one found at Qumran.', status:'mt' },

  { id:'psa-22-16', ref:'Psalm 22:16', title:'"Like a lion" or "they pierced"?',
    mt:'A company of evildoers encircles me, [[like a lion]] my hands and my feet.',
    dss:{ ms:'5/6ḤevPs (Naḥal Ḥever scroll)', text:'…[[they have dug / pierced]] my hands and my feet.' },
    lxx:'…[[they pierced]] my hands and my feet.',
    follows:'KJV, NIV and ESV read "pierced"; many Jewish translations read "like a lion".',
    why:'The two Hebrew words differ only in the length of one letter\'s stroke (kaʾari / kaʾaru). A psalm scroll from the Judean desert, older than any complete Hebrew Bible, supports a verb — the reading Christians have long connected with the crucifixion.', status:'dss' },

  { id:'psa-40-6', ref:'Psalm 40:6', title:'"Ears you have opened" or "a body you prepared"?',
    mt:'Sacrifice and offering you did not desire, but [[my ears you have dug open]].',
    lxx:'Sacrifice and offering you did not desire, but [[a body you have prepared for me]].',
    other:{ label:'Hebrews 10:5', text:'Quotes the Greek: [["a body you have prepared for me."]]' },
    follows:'English Bibles follow the Hebrew in Psalms; Hebrews 10:5 quotes the Septuagint.',
    why:'The writer of Hebrews builds his argument on the Greek wording — the Son came in a body to offer himself once for all.', status:'mt' },

  { id:'psa-145-13', ref:'Psalm 145:13', title:'The missing "N" line of an alphabet psalm',
    mt:'Your kingdom is an everlasting kingdom… [[— (the line beginning with nun is missing)]]',
    dss:{ ms:'11QPsᵃ (Great Psalms Scroll, Cave 11)', text:'[["God is faithful in his words and gracious in all his deeds."]]' },
    lxx:'[["The Lord is faithful in his words and holy in all his works."]]',
    follows:'KJV follows the Hebrew; NIV, ESV and NRSV include the line.',
    why:'Psalm 145 is an acrostic — each line begins with the next Hebrew letter. In the standard Hebrew the nun line is missing; the Great Psalms Scroll has it.', status:'dss' },

  { id:'isa-40-6', ref:'Isaiah 40:6', title:'"He said" or "I said"?',
    mt:'A voice says, "Cry!" And [[he]] said, "What shall I cry?"',
    dss:{ ms:'1QIsaᵃ (Great Isaiah Scroll)', text:'A voice says, "Cry!" And [[I]] said, "What shall I cry?"' },
    lxx:'And [[I]] said, "What shall I cry?"',
    follows:'KJV follows the Hebrew; NIV, ESV and NRSV follow the scroll ("And I said").',
    why:'The scroll turns this into the prophet\'s own call, like Isaiah 6.', status:'dss' },

  { id:'isa-53-11', ref:'Isaiah 53:11', title:'"He shall see light"',
    mt:'Out of the anguish of his soul he shall see [[—]] and be satisfied.',
    dss:{ ms:'1QIsaᵃ, 1QIsaᵇ and 4QIsaᵈ', text:'Out of the anguish of his soul he shall see [[light]] and be satisfied.' },
    lxx:'…to show him [[light]]…',
    follows:'KJV and ESV follow the Hebrew; NIV ("he will see the light of life") and NRSV follow the scrolls.',
    why:'Three Dead Sea Scrolls agree with the Greek: after his suffering the Servant sees light — read by many as a hint of resurrection.', status:'dss' },

  { id:'jer-10-6', ref:'Jeremiah 10:6', title:'Two editions of Jeremiah',
    mt:'Verses 6–8 and 10 [[praise God\'s greatness]] between the warnings about idols.',
    dss:{ ms:'4QJerᵇ (Qumran Cave 4)', text:'[[Lacks verses 6–8 and 10]] and places verse 9 inside verse 5 — like the Greek.' },
    lxx:'[[Lacks verses 6–8 and 10]]. Greek Jeremiah is about one-eighth shorter overall and orders some chapters differently.',
    follows:'All English Bibles follow the longer Hebrew edition.',
    why:'The scrolls prove that two Hebrew editions of Jeremiah circulated side by side — the shorter one translated into Greek, the longer one preserved in the standard Hebrew.', status:'mt' },

  { id:'amo-9-12', ref:'Amos 9:12', title:'"Edom" or "all humanity"?',
    mt:'…that they may possess the remnant of [[Edom]] and all the nations who are called by my name.',
    lxx:'…that the remnant of [[humanity]] and all the nations… may [[seek the Lord]].',
    other:{ label:'Acts 15:17 (James at the Jerusalem council)', text:'"…so that the rest of [[humanity]] may [[seek the Lord]], and all the Gentiles who are called by my name."' },
    follows:'English Bibles follow the Hebrew in Amos; Acts 15 quotes the Greek.',
    why:'In Hebrew "Edom" (ʾdwm) and "humanity" (ʾdm) look almost alike. James uses the Greek reading to show God always intended to include the Gentiles.', status:'mt' }
];
