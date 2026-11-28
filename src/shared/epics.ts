// epics.ts — what each class can farm for its epic 1.0 before Kunark opens.
//
// Hand-authored from docs/research/epic-prefarm-pre-kunark.md, which carries the sources and the
// corrections behind every row. Item names are the wiki catalog's spelling (src/main/data/items.json)
// so a loot line counts them; `era` is the expansion the wiki's era tag for that item names.
// tests/epics.test.mts pins both against the catalog, so a rename or a re-scrape cannot drift past.

import type { ClassAbbr } from './classCombo'

/**
 * How an entry is obtained. Only `drop` prints a loot line the log can count; everything else is
 * ticked by hand (vendor buys, combines, ground spawns, steals and quest rewards print no loot line).
 */
/** Classic is farmable now; Kunark waits for the expansion (the wiki tags the epic chain Kunark). */
export type EpicEra = 'classic' | 'kunark'

export type EpicStepKind = 'drop' | 'ground' | 'vendor' | 'craft' | 'pickpocket' | 'quest' | 'task'

export interface EpicStep {
  /** the item as the game prints it, or for a `task` what to do */
  name: string
  /** how many the epic wants; 1 when absent */
  need?: number
  /** who drops it, where, or what it costs */
  source: string
  /** drop when absent */
  kind?: EpicStepKind
  /** the expansion the wiki tags the item with; classic when absent */
  era?: EpicEra
  /** only one route of the epic needs it */
  optional?: boolean
}

export interface EpicPlan {
  cls: ClassAbbr
  /** the epic weapon(s) the steps lead to */
  epic: string
  steps: readonly EpicStep[]
  /** caveats a player should read before farming */
  notes: readonly string[]
}

const FORAGE: readonly EpicStep[] = [
  { name: 'Chilled Tundra Root', source: 'Forage', kind: 'ground', era: 'kunark' },
  { name: 'Ripened Heartfruit', source: 'Forage', kind: 'ground', era: 'kunark' },
  { name: 'Speckled Molded Mushroom', source: 'Forage', kind: 'ground', era: 'kunark' },
  { name: 'Sweetened Mudroot', source: 'Forage', kind: 'ground', era: 'kunark' }
]

const BATWINGS: EpicStep = {
  name: '3,000 Batwings',
  source: 'Vendor - needs Indifferent with Keepers of the Art',
  kind: 'task'
}

const GHOULBANE: EpicStep = {
  name: 'Ghoulbane',
  source: 'Froglok shin lord, Upper Guk - or Joren Nobleheart, Felwithe'
}

const RED_SCALES: EpicStep = {
  name: 'Red Dragon Scales',
  source: 'Lord Nagafen, Nagafen\'s Lair - or Zordakalicus Ragefire'
}

const SHINING_ROBES: EpicStep = {
  name: 'Shining Metallic Robes',
  source: 'Ghoul arch magus, Lower Guk (rare) - or Yendar Starpyre, Steamfont. Tradable'
}

export const EPIC_PLANS: readonly EpicPlan[] = [
  {
    cls: 'BRD',
    epic: 'Singing Short Sword',
    steps: [
      { name: 'Amygdalan Tendril', source: 'Amygdalan warrior, Plane of Fear' },
      { name: 'Red Dragon Scales', source: 'Lord Nagafen / Zordakalicus Ragefire' },
      { name: 'White Dragon Scales', source: 'Lady Vox, Permafrost' },
      { name: 'Kedge Backbone', source: 'Phinigel Autropos, Kedge Keep (uncommon, 12h)', era: 'kunark' },
      { name: 'Alluring Horn', source: 'Quag Maelstrom, Seafury Island, Ocean of Tears', era: 'kunark' },
      { name: 'Metal Bits', source: 'Blacksmithing, trivial 18', kind: 'craft' },
      { name: 'Onyx Drake Gut', source: 'Blackwing, Rathe Mountains', era: 'kunark' }
    ],
    notes: []
  },
  {
    cls: 'CLR',
    epic: 'Water Sprinkler of Nem Ankh',
    steps: [
      { name: "Lord Bergurgle's Crown", source: 'Lord Bergurgle, Lake Rathetear (rare, ~24-29 min, always drops)' },
      { name: "Lord Gimblox's Signet Ring", source: "Lord Gimblox, Solusek's Eye (~18 min, placeholder)" }
    ],
    notes: ['Later steps need Timorous Deep, Chardok and Skyfire (Kunark).']
  },
  {
    cls: 'DRU',
    epic: 'Nature Walkers Scimitar',
    steps: [
      ...FORAGE,
      { name: 'Clean Lakewater', source: 'Corrupted shaman, Lake Rathetear', era: 'kunark' },
      { name: 'Ancient Rock', source: 'Corrupted hill giant, Rathe Mountains', era: 'kunark' },
      { name: 'Chunk of Tundra', source: 'Corrupted wooly mammoth, Everfrost', era: 'kunark' },
      { name: 'Ocean of Tears Seavines', source: 'Corrupted seafury cyclops, Ocean of Tears', era: 'kunark' },
      { name: 'Kedge Cave Crystals', source: 'Corrupted seahorse, Kedge Keep' },
      { name: 'Green Heartwood Branch', source: 'Corrupted brownie, Lesser Faydark', era: 'kunark' },
      { name: 'Gleaming Unicorn Horn', source: 'Pained unicorn, Lesser Faydark', era: 'kunark' },
      { name: 'Fleshbound Tome', source: 'Dark Elf Corruptor, East Karana', era: 'kunark' },
      BATWINGS,
      { name: 'Amiable with Pandos', source: 'Muffin quest, West Freeport', kind: 'task' }
    ],
    notes: []
  },
  {
    cls: 'ENC',
    epic: 'Staff of the Serpent',
    steps: [
      SHINING_ROBES,
      { name: 'Quill', source: 'Vendor: Hanlore Escaval, South Qeynos', kind: 'vendor' },
      { name: 'Piece of Parchment', source: 'Vendor: Hanlore Escaval, South Qeynos', kind: 'vendor' },
      { name: 'Spoon', source: 'Cazel - South Ro or Oasis of Marr (sources disagree). Always drops, No Trade' },
      { name: 'Charm and Sacrifice', source: 'Book on a table in the Plane of Sky quest room (5h respawn)', kind: 'ground' },
      { name: 'Head of the Serpent', source: 'Wraith of a Shissar, top of the Fear temple' },
      { name: 'Essence of a Vampire', source: 'Forsaken revenant, Plane of Hate (rare)' },
      { name: "Innoruuk's Word", source: 'Verina Tomb, Neriak Third Gate', era: 'kunark' },
      { name: 'Snow Blossoms', source: 'Oggok quest', kind: 'quest', era: 'kunark' }
    ],
    notes: ['Charm and Sacrifice is one book; the catalog\'s "Sacrifice" is an unrelated Velious drop.']
  },
  {
    cls: 'MAG',
    epic: 'Orb of Mastery',
    steps: [
      { name: 'Gargoyle Eye', source: 'Mistmoore - for the Shovel of Ponz (Vira, Temple of Solusek Ro)' },
      { name: 'Hill Giant Toes', source: 'Rathe Mountains - for the Shovel of Ponz' },
      { name: 'Ruby', source: 'Jewelcraft vendor - for the Shovel of Ponz', kind: 'vendor' },
      { name: 'Shovel', source: 'Najena magicians (rare) - for the Shovel of Ponz' },
      { name: 'Shovel of Ponz', source: 'Vira, Temple of Solusek Ro - for the four pieces above', kind: 'quest' },
      { name: 'Cyclops Toes', source: 'Ocean of Tears - for the Broom of Trilon' },
      { name: 'Griffon Feathers', source: 'North Karana - for the Broom of Trilon' },
      { name: 'Star Ruby', source: 'Jewelcraft vendor - for the Broom of Trilon', kind: 'vendor' },
      { name: 'Broom', source: 'Najena magicians (rare) - for the Broom of Trilon' },
      { name: 'Broom of Trilon', source: 'Vira, Temple of Solusek Ro - for the four pieces above', kind: 'quest' },
      { name: 'Staff of Elemental Mastery: Earth', source: "Magi P`Tasa or male forsaken revenant, Plane of Hate" },
      { name: 'Staff of Elemental Mastery: Water', source: 'Phinigel Autropos, Kedge Keep' },
      { name: 'Blazing Wand', source: 'Undertow, Kedge Keep' },
      { name: 'Pegasus Feather Cloak', source: 'Quillmane, South Karana (rare spawn)' },
      { name: 'Crown of Elemental Mastery', source: 'Any mob on Plane of Sky island 7 (rare)' },
      { name: 'Power of Earth', source: 'Fairy / faerie guards, Lesser Faydark (uncommon)' },
      { name: 'Torn Page of Mastery Earth', source: 'Najena magicians and jail named (very rare); Cazic Thule alligators' },
      { name: 'Torn Page of Mastery Water', source: 'Najena magicians and jail named (very rare); Cazic Thule alligators' },
      { name: 'Torn Page of Mastery Wind', source: 'Najena magicians and jail named (very rare); Cazic Thule alligators' },
      { name: 'Torn Page of Mastery Fire', source: 'Najena magicians and jail named (very rare); Cazic Thule alligators' },
      { name: 'Power of Fire', source: 'Solusek A elementals', era: 'kunark' }
    ],
    notes: []
  },
  {
    cls: 'MNK',
    epic: 'Celestial Fists',
    steps: [
      { name: 'Robe of the Lost Circle', source: 'Brother Zephyl (Rathe Mtns) or Brother Qwinn (S. Karana). Lvl 61, 20-40% drop, -500 Ashen Order' },
      { name: 'Purple Headband', source: 'Brother Qwinn - only for the alternate route', optional: true },
      { name: 'Red Sash of Order', source: 'Brother Zephyl - only for the alternate route', optional: true },
      { name: 'Charred Scale', source: 'Eejag, Lavastorm', era: 'kunark' }
    ],
    notes: ["Metal Pipes (Chardok / Karnor's) and the Immortals (Skyfire) wait for Kunark."]
  },
  {
    cls: 'NEC',
    epic: 'Scythe of the Shadowed Soul',
    steps: [
      { name: 'Flowing Black Robe', source: 'Najena (NPC), Najena. Tradable' },
      { name: 'Cloak of Spiroc Feathers', source: "Plane of Sky quest from Jzil G'Six", kind: 'quest' },
      { name: 'Black Silk Cape', source: 'Keeper of Souls, Plane of Sky island 4 - for the cloak' },
      { name: 'Silver Disc', source: 'Azaracks, Plane of Sky island 2 - for the cloak' },
      { name: 'Spiroc Feathers', source: 'Plane of Sky island 3 - for the cloak' },
      { name: 'Slime Blood of Cazic-Thule', source: 'Cazic-Thule, Plane of Fear' },
      { name: 'Eye of Innoruuk', source: 'Innoruuk, Plane of Hate' },
      { name: 'Head of Sir Edwin Motte', source: 'Sir Edwin Motte, inn in the Rathe Mountains' }
    ],
    notes: ['Golem and mini-named sources for Slime Blood and Eye of Innoruuk are revamp-era; plan on Cazic-Thule and Innoruuk.']
  },
  {
    cls: 'PAL',
    epic: 'Fiery Defender',
    steps: [
      GHOULBANE,
      { name: 'Torn, Frost Covered Book', source: 'Lady Vox, Permafrost' },
      { name: 'Torn, Burnt Book', source: 'Lord Nagafen, Nagafen\'s Lair' },
      { name: 'Book of Scale', source: 'Both torn books + 1000pp to Rineval Talyas, North Qeynos', kind: 'quest' },
      { name: "Miragul's Head", source: 'Miragul, via the Oracle of K`Arnon / Lich of Miragul (Everfrost)' },
      { name: "Miragul's Robe", source: 'Miragul, via the Oracle of K`Arnon / Lich of Miragul (Everfrost)' },
      { name: 'Inte Akera', source: 'Plane of Sky island 4 key + 500pp, given straight to Dason Goldblade', kind: 'quest' },
      { name: 'Fiery Avenger', source: 'SoulFire, Ghoulbane, then Fiery Avenger - all classic', kind: 'quest' },
      { name: 'Warmly with Deepwater Knights', source: 'Ally recommended; Atdehim Sqonci in Paineel gives a big boost', kind: 'task' }
    ],
    notes: ['The whole Fiery Avenger chain can be finished now; only Fiery Defender waits for Kunark.']
  },
  {
    cls: 'RNG',
    epic: 'Earthcaller and Swiftwind',
    steps: [
      ...FORAGE,
      { name: 'Swirling Sphere of Color', source: 'Essence tamer, Plane of Sky island 4' },
      { name: 'Shattered Emerald of Corruption', source: 'Named mobs, Plane of Hate' },
      BATWINGS,
      { name: 'High Amiable with Pandos', source: 'Muffin quest, West Freeport - for Telin Darkforest', kind: 'task' }
    ],
    notes: []
  },
  {
    cls: 'ROG',
    epic: 'Ragebringer',
    steps: [
      { name: 'Stained Parchment Top', source: 'Pickpocket Founy Jestands, North Kaladim', kind: 'pickpocket' },
      { name: 'Stained Parchment Bottom', source: 'Pickpocket Tani N`Mar, Neriak Third Gate', kind: 'pickpocket' },
      { name: 'Book of Souls', source: 'Ground spawn, Plane of Hate (~10h)', kind: 'ground', era: 'kunark' },
      { name: 'Bottle of Milk', need: 2, source: 'Vendor', kind: 'vendor' },
      { name: 'Robe of the Kedge', source: 'Phinigel Autropos, Kedge Keep - for the Cazic Quill' },
      { name: 'Robe of the Ishva', source: 'The Ishva Mal, Splitpaw - for the Cazic Quill' },
      { ...SHINING_ROBES, source: `${SHINING_ROBES.source} - for the Cazic Quill` },
      { name: 'Robe of the Oracle', source: 'Oracle of K`Arnon, Ocean of Tears - for the Cazic Quill' },
      { name: 'Fleshripper', source: "Solusek kobold king, Nagafen's Lair - for the Jagged Diamond Dagger" },
      { name: 'Painbringer', source: "Kobold champion, Nagafen's Lair - for the Jagged Diamond Dagger" },
      { name: 'Mithril Two-Handed Sword', source: 'Froglok king, Lower Guk - for the Jagged Diamond Dagger' },
      { name: 'Gigantic Zweihander', source: 'Karg IceBear, Everfrost - for the Jagged Diamond Dagger' },
      { name: '100pp', source: 'For the quest', kind: 'task' },
      { name: "Stanos' Pouch", source: 'Epic quest', kind: 'quest', era: 'kunark' },
      { name: 'Cazic Quill', source: 'Epic quest - from the four robes', kind: 'quest', era: 'kunark' },
      { name: 'Jagged Diamond Dagger', source: 'Vilnius the Small, West Karana - for the four weapons', kind: 'quest', era: 'kunark' }
    ],
    notes: ['The Stanos\' Pouch rapiers are a P99-only step; EQL does not need them.']
  },
  {
    cls: 'SHD',
    epic: 'Innoruuk\'s Curse',
    steps: [
      { name: 'Darkforge Helm', source: 'Classic Temple quest - needed before Kurron Ni', kind: 'quest' },
      { name: 'Darkforge Breastplate', source: 'Classic Temple quest - needs 2 Enchanted Platinum Bars', kind: 'quest' },
      { name: 'Darkforge Greaves', source: 'Classic Temple quest', kind: 'quest' },
      { name: 'Enchanted Platinum Bar', need: 3, source: 'Enchanter-made: 2 for the breastplate, 1 for Teydar', kind: 'craft' },
      { name: '1,900pp', source: '900pp for Kurron Ni + 1000pp for Smaka', kind: 'task' },
      GHOULBANE,
      { name: 'Soul Leech, Dark Sword of Blood', source: 'Cazic-Thule, Plane of Fear' },
      { name: 'Blade of Abrogation', source: 'Any Plane of Sky island (rare)' },
      { name: 'Dusty Tome', source: 'Ratman guard, The Hole', era: 'kunark' },
      { name: 'Drake Spine', source: 'Rharzar, Rathe Mountains' },
      { name: 'Decrepit Hide', source: 'Ashenbone drake, Plane of Hate' },
      { name: 'Cell Key', source: 'Chest, The Hole' }
    ],
    notes: []
  },
  {
    cls: 'SHM',
    epic: 'Spear of Fate',
    steps: [
      { name: 'Envy', source: 'Glaron the Wicked, Rathe Mountains' },
      { name: "Marr's Promise", source: 'Tabien the Goodly, Rathe Mountains' },
      { name: "Child's Tear", source: 'Iksar broodling, Plane of Fear (spawns after a golem dies)' },
      { name: 'Woe', source: 'Kunark', era: 'kunark' }
    ],
    notes: [
      'Truespirit faction cannot be built ahead: the quest has to be done in full, with no repeats.',
      'City of Mist items wait for Kunark.'
    ]
  },
  {
    cls: 'WAR',
    epic: 'Jagged Blade of War',
    steps: [
      { name: 'Unjeweled Dragon Head Hilt', source: 'Ground spawn, Lake Rathetear floor (~+2512, +924, -198)', kind: 'ground' },
      { name: 'Diamond', source: 'Random high-level drops. Tradable' },
      { name: 'Black Sapphire', source: 'Random high-level drops. Tradable' },
      { name: 'Jacinth', source: 'Phinigel or Estrella, Kedge Keep. Tradable' },
      { name: 'Keg of Vox Tail Ale', source: 'Vendor: Maula Fishcatcher (Commonlands) or Mariz Ixtaz (Neriak)', kind: 'vendor' },
      { name: 'Rebreather', need: 2, source: 'Tinkering 175 - only for the alternate Ancient Sword Blade route', kind: 'craft', optional: true },
      { name: 'Heart of Frost', source: 'Goblin wizards / warlocks, Permafrost' },
      RED_SCALES,
      { name: 'Spiroc Wingblade', source: 'The Spiroc Lord, Plane of Sky island 5 (death touches)' }
    ],
    notes: ['Green Dragon Scales wait for Kunark.']
  },
  {
    cls: 'WIZ',
    epic: 'Staff of the Four',
    steps: [
      { name: 'Blue Crystal Staff', source: 'Phinigel Autropos, Kedge Keep (uncommon, 12h)' },
      { name: "Ro's Breath", source: 'Dargon, Halas: 800-1200pp - save the plat now', kind: 'vendor', era: 'kunark' }
    ],
    notes: ["Gnarled Staff (Venril Sathir, Karnor's Castle) waits for Kunark."]
  }
]

/** One step of an epic's full quest, as the wiki checklist states it (src/shared/epicSteps.json). */
export interface EpicQuestStep {
  /** the heading or bold line this step sits under; null before the first one */
  part: string | null
  /** 0 for a top-level bullet, one more per level of nesting */
  depth: number
  text: string
  /** Kunark when the step names a Kunark zone */
  era: EpicEra
  /** the item a "loot X" step names, so the loot log can tick it */
  loot?: string
}

export type EpicQuestSteps = Partial<Record<ClassAbbr, EpicQuestStep[]>>

/** The classes with an epic plan, in table order. */
export const EPIC_CLASSES: readonly ClassAbbr[] = EPIC_PLANS.map((p) => p.cls)

/** Whether the log's loot lines can count this step. */
export function stepCountable(step: EpicStep): boolean {
  return (step.kind ?? 'drop') === 'drop'
}

/** A step's identity inside its class, for a stored tick. */
export function stepId(cls: ClassAbbr, step: EpicStep): string {
  return `${cls}:${step.name.toLowerCase()}`
}
