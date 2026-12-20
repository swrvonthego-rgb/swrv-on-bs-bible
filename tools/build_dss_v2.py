#!/usr/bin/env python3
"""Build data/dead-sea-scrolls-v2.js — the App-Store-safe Dead Sea Scrolls layer.

- Damascus Document: R. H. Charles' 1913 translation ("Fragments of a Zadokite
  Work", APOT vol. 2) — public domain. Source: University of Toronto scan on
  archive.org (apocryphapseudep02charuoft), extracted by tools and stored in
  data/sources-pd/charles-1913-zadokite.json.
- The other six scrolls: ORIGINAL SWRV summaries (not translations). Same
  section keys as the old file so every woven placement keeps working.

The previous paraphrase file (data/dead-sea-scrolls.js) is left untouched as a
backup but is no longer loaded by the app.

Usage: python3 tools/build_dss_v2.py
"""
import json, os, re

ROOT = os.path.join(os.path.dirname(__file__), '..')
SUMMARY = 'Summary (not a translation): '

def load_old_meta():
    # The old file is a JS object literal; read only its title/date/significance via node.
    import subprocess
    js = "global.window={};require(process.argv[1]);process.stdout.write(JSON.stringify(window.DSS))"
    obj = json.loads(subprocess.check_output(['node', '-e', js, os.path.join(os.path.abspath(ROOT), 'data/dead-sea-scrolls.js')]))
    return {k: {'title': v.get('title'), 'date': v.get('date'), 'significance': v.get('significance')} for k, v in obj.items()}

S = {
  'Community Rule': {
    'I':   ['The opening sets out why the community exists: to seek God wholeheartedly, do what is good and right as commanded through Moses and the prophets, love everything God has chosen and reject what he rejects, and keep away from evil.',
            'Members are to bring all their knowledge, strength and possessions into the community, and to keep God\'s appointed times exactly — the community followed its own 364-day calendar.'],
    'II':  ['The entry ceremony: priests recite God\'s saving acts and bless those who belong to "the lot of God," while Levites pronounce curses on "the lot of Belial." Anyone who joins insincerely, holding on to the stubbornness of his heart, is cursed.',
            'The covenant ceremony is renewed every year, with members passing in review by rank: priests first, then Levites, then all the people.'],
    'III': ['The "Teaching on the Two Spirits" (columns III–IV) begins. The community\'s teacher (the Maskil) is to instruct all the "Sons of Light" about the nature of humankind.',
            'Everything that happens comes from the God of knowledge, who planned it before it existed. God created two spirits to guide humanity until the time of his visitation — a spirit of truth (light) and a spirit of falsehood (darkness), led by the Prince of Lights and the Angel of Darkness.'],
    'IV':  ['The two ways are described as lists of virtues and vices. The spirit of truth produces humility, patience, compassion, goodness, understanding and purity; the spirit of falsehood produces greed, lying, pride, cruelty, impatience and impurity.',
            'The struggle between them runs through every human heart until the end, when God will destroy falsehood forever, purify humanity by his holy spirit "like purifying water," and give the upright the wisdom of the heavenly beings.'],
    'V':   ['Rules for those who "freely offer" themselves to the community: they separate from people of injustice and accept the authority of the priests, the sons of Zadok, and the majority of the members in matters of Law, property and judgment.',
            'New members swear a binding oath to return to the Law of Moses as revealed to the community. Members must not share food or property with outsiders and must correct one another honestly, the same day, without anger.'],
    'VI':  ['Wherever ten members are present, a priest must be among them; they eat together, bless together and take counsel together, and someone must study the Law day and night in turns. "The Many" (the full members) keep vigil for a third of every night to read, study and pray.',
            'Joining took about two years of testing, with property and food shared only gradually. A list of penalties follows — for lying about property, speaking rudely, interrupting, falling asleep in the assembly, foolish laughter and similar faults.'],
    'IX':  ['The community applies Isaiah 40:3 to itself: this is the time "to prepare the way in the wilderness" — by studying the Law that God commanded through Moses.',
            'Rules for the Maskil (instructor): he is to teach the true way to those who choose it, conceal the community\'s teaching from outsiders, and do God\'s will in everything. The community also waits for "the Prophet and the Messiahs of Aaron and Israel."'],
    'X-XI':['The Rule closes with a hymn of the Maskil: he will bless God at the set times of day and night, in every season, and will not repay anyone with evil but pursue them with good, leaving judgment to God.',
            'It ends in deep humility: a human being is dust and clay, and righteousness belongs to God alone — "if I stumble, God\'s mercies are my salvation forever." Romans 3 and Galatians 2 sound remarkably similar.']
  },
  'War Scroll': {
    'I':   ['The scroll opens with the plan of a final war: the "Sons of Light" (Levi, Judah and Benjamin, the exiles of the wilderness) against the "Sons of Darkness," the army of Belial — the nations led by the Kittim (most scholars think the Romans).',
            'It will be a time of salvation for God\'s people and the end of Belial\'s dominion, with distress unlike any before — echoing Daniel 11:40 – 12:1.'],
    'II':  ['The war is organized over forty years. The Temple service continues with its priestly courses, and in sabbatical years there is no fighting. Campaigns move against each nation in turn.',
            'The detailed schedule shows the war is a sacred act, ordered around worship as much as around battle.'],
    'III': ['Rules for the trumpets and standards: each is inscribed with a slogan such as "the Called of God," "the Princes of God," "the Battle of God," or "God\'s Vengeance." Different trumpet signals direct assembly, attack and pursuit.',
            'Even the equipment proclaims that the victory will belong to God.'],
    'VII': ['Purity in the camp: no one who is lame, blind, impure or very young may go out to battle, because "holy angels are with their armies." Latrines are placed well away from the camp, following Deuteronomy 23.',
            'Priests in special garments sound the trumpets; they must not touch the slain, so as not to defile their sacred office.'],
    'X':   ['The high priest addresses the troops with Deuteronomy 20: do not fear, for God goes with you. A prayer praises God, who gives victory to the weak and has chosen a holy people.',
            'God is called "the Hero" who will lead the war; the prayer looks to the nations\' wealth flowing into Zion (compare Isaiah 60).'],
    'XII': ['A hymn says the hosts of heaven are with God\'s people: the holy ones and the angels fight alongside them. The strength is God\'s, not theirs.',
            'Zion is called to rejoice as the kingdom becomes God\'s and Israel\'s, and the nations bow down.'],
    'XIV': ['After victory the army returns and praises God, who keeps his covenant and humbles the proud. The archangel Michael is raised up to rule over the heavenly beings, and Israel among humanity (columns XVII–XVIII).',
            'The scroll ends in a thanksgiving liturgy: the battle and the glory both belong to God.']
  },
  'Thanksgiving Hymns': {
    'Hymn I':   ['A hymn thanking God for rescuing the speaker and binding his life "in the bundle of the living" (compare 1 Samuel 25:29), despite enemies who sought his life.',
                 'The speaker confesses that no human is righteous apart from God; all righteous works come from him.'],
    'Hymn II':  ['The speaker — many think the Teacher of Righteousness — pictures himself as a fountain watering a garden of trees God has planted, an "eternal planting."',
                 'Those who reject the teaching are like trees that never reach the living water (compare Psalm 1 and Jeremiah 17).'],
    'Hymn III': ['Thanks for deliverance from the Pit: waves of death and the cords of Sheol surrounded the speaker, but God raised him to an everlasting height.',
                 'The language echoes Psalm 18 and Jonah 2, and expresses hope of being joined to the company of the heavenly holy ones.'],
    'Hymn IV':  ['A meditation on human frailty: a person is a thing of clay kneaded with water, a source of shame and impurity — yet God gives such a creature understanding of his wonders.',
                 'The hymn marvels that God would reveal his mysteries to dust (compare Psalm 8 and Job 7:17).'],
    'Hymn V':   ['The speaker describes his anguish as a woman in labor giving birth to "a man," a "wonderful counselor" (echoing Isaiah 9:6), while the "pregnancy" of wickedness ends in destruction.',
                 'Scholars debate whether this refers to the birth of the community, of a messianic figure, or to the speaker\'s own suffering.']
  },
  'Pesher Habakkuk': {
    'I-II':    ['The commentary quotes Habakkuk 1:1-5 line by line and explains it as being about the community\'s own time.',
                'The "traitors" are those who did not believe the words of the Teacher of Righteousness, which came "from the mouth of God," and followed the "Man of the Lie" instead.'],
    'V-VI':    ['Habakkuk\'s fierce Chaldeans are identified as the "Kittim" — swift, terrifying conquerors (most scholars think the Romans) who sacrifice to their military standards.',
                'Their net (Habakkuk 1:15-17) is their army, gathering wealth from all peoples.'],
    'VII':     ['The most famous passage: God told Habakkuk to write what would happen at the end time but did not reveal when. Its meaning concerns the Teacher of Righteousness, to whom God revealed "all the mysteries of the words of his servants the prophets."',
                'The final age will last longer than the prophets said, but those who keep the Law should persevere (Habakkuk 2:3). Habakkuk 2:4, "the righteous shall live by faith," is applied to those whose faithfulness to the Teacher will save them (compare Romans 1:17).'],
    'VIII-IX': ['The arrogant man of Habakkuk 2:5 is identified as the "Wicked Priest," who began well but became proud, abandoned God and amassed wealth by violence.',
                'His later punishment by enemies is presented as God\'s judgment.'],
    'XI':      ['The Wicked Priest pursued the Teacher of Righteousness to his place of exile and confronted the community on its own Day of Atonement — evidence that the community kept a different calendar from the Temple.',
                'His cup of shame (Habakkuk 2:16) is the judgment coming to him.'],
    'XII-XIII':['The violence done to Lebanon (Habakkuk 2:17) is applied to the community\'s council and the poor; the city is Jerusalem, defiled by the Wicked Priest.',
                'Idol-worshipping nations will be destroyed on the day of judgment, while God\'s servants are kept safe.']
  },
  'Genesis Apocryphon': {
    'II':      ['An Aramaic retelling of Genesis, here expanding Genesis 5:28-29. Lamech is alarmed at his newborn son Noah and fears the child was fathered by one of the Watchers.',
                'His wife Bitenosh insists the child is his. Lamech sends Methuselah to ask Enoch, who confirms it (the same story appears in 1 Enoch 106–107).'],
    'VI-XVII': ['Noah tells his own story: his righteousness, a vision warning of the Flood, the Flood itself, and God\'s covenant afterwards.',
                'The earth is divided among Noah\'s sons by lot — a tradition shared with Jubilees 8–9.'],
    'XIX':     ['Abram now speaks in the first person. Entering Egypt he dreams of a cedar about to be cut down and a palm tree that saves it; he understands it to mean the Egyptians will try to kill him and take Sarai.',
                'This explains why Abram asks Sarai to say she is his sister (Genesis 12:11-13), which Genesis itself does not explain.'],
    'XX':      ['Pharaoh\'s courtiers praise Sarai\'s beauty in a long poem. Pharaoh takes her; Abram weeps and prays for justice.',
                'God sends a spirit of affliction on Pharaoh and his household for two years; when Pharaoh learns the truth, Abram lays hands on him and heals him, and Sarai is returned with gifts.'],
    'XXI':     ['God appears to Abram after Lot leaves (Genesis 13:14-17) and tells him to look over and walk through the whole land promised to his descendants.',
                'Abram travels its borders, then the account turns to the war of the kings in Genesis 14.']
  },
  'Temple Scroll': {
    'II-XIII':     ['The longest Dead Sea Scroll presents laws as if spoken directly by God in the first person (not through Moses). It opens with the covenant and instructions for building the Temple and its altar.',
                    'Its Temple is far larger than Solomon\'s and is laid out as an ideal plan for the holy city.'],
    'XVIII-XXIX':  ['A full festival calendar, including feasts not in the Bible: the Feasts of New Wine and New Oil and a Wood Offering festival, each fifty days apart, following the community\'s 364-day calendar.',
                    'It closes with God\'s promise to dwell in his Temple and, in the age to come, to create his own sanctuary himself.'],
    'XLV-XLVII':   ['Purity laws for the Temple city: no sexual relations within the city, latrines placed outside, and people with certain impurities kept out. The whole city is treated as holy as the Temple.',
                    'Even the hides of animals brought into the city must come from animals sacrificed there.'],
    'LI-LIII':     ['Laws on judges and justice ("do not take a bribe"), and on clean and unclean foods, expanding Deuteronomy 14 and 16.',
                    'Rules on slaughter and vows follow, generally stricter than the biblical text.'],
    'LVI-LIX':     ['The "Law of the King" expands Deuteronomy 17:14-20. The king must have a guard of loyal Israelites, must not marry more than one wife (a rule the Damascus Document also teaches), must consult the high priest before war, and must judge justly.',
                    'If the king obeys, his dynasty will endure; if not, it will be cut off — an ideal of kingship written against the rulers of its own day.']
  }
}

def build():
    meta = load_old_meta()
    cd = json.load(open(os.path.join(ROOT, 'data/sources-pd/charles-1913-zadokite.json'), encoding='utf-8'))
    out = {}
    for name, m in meta.items():
        out[name] = dict(m)
        if name == 'Damascus Document':
            out[name]['source_note'] = ('Translation: R. H. Charles, "Fragments of a Zadokite Work," in The Apocrypha and Pseudepigrapha of the Old Testament, vol. 2 (Oxford, 1913) — public domain. '
                                        'Charles worked from the two medieval copies found in the Cairo Geniza; ten more copies were later found at Qumran. Section titles are Charles\' own summaries. Some words are lost or uncertain in the scan; "..." marks gaps.')
            out[name]['sections'] = {}
            for i, sec in enumerate(cd, 1):
                paras = list(sec['paras'])
                if sec.get('head'): paras[0] = '[' + sec['head'] + '] ' + paras[0]
                out[name]['sections'][str(i)] = {str(j): p for j, p in enumerate(paras, 1)}
        else:
            out[name]['source_note'] = ('These are original SWRV summaries written for this app — not translations of the scroll. '
                                        'Section labels follow the scroll\'s column numbers as used by scholars.')
            out[name]['sections'] = {col: {str(j): SUMMARY + t for j, t in enumerate(items, 1)} for col, items in S[name].items()}
    js = ('// Dead Sea Scrolls — App Store-safe layer (built by tools/build_dss_v2.py).\n'
          '// Damascus Document: R. H. Charles 1913 (public domain). Other scrolls: original SWRV summaries, not translations.\n'
          'window.DSS = ' + json.dumps(out, ensure_ascii=False) + ';\n')
    open(os.path.join(ROOT, 'data/dead-sea-scrolls-v2.js'), 'w', encoding='utf-8').write(js)
    print('wrote', {k: len(v['sections']) for k, v in out.items()})

if __name__ == '__main__':
    build()
