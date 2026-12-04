// epics.ts — every item each class epic 1.0 asks you to go out and get.
//
// Hand-authored from the EQProgression class epic guides (linked in
// docs/research/epic-prefarm-pre-kunark.md), with the EQL wiki's checklist where the two differ
// (Cleric's classic Orb of Vapor route, Paladin's Fiery Defender). Listed: drops, ground spawns,
// forage, vendor buys, tradeskill combines, pickpockets, plat and faction. Not listed: what an NPC
// hands back for a turn-in; those are in the quest steps (epicSteps.json).
//
// Item names are the wiki catalog's spelling (src/main/data/items.json) so a loot line counts them.
// The era is WHERE you get the item: Classic when any of its zones is a classic zone, Kunark when
// all are Kunark (shared/zones.ts decides). tests/epics.test.mts pins names and zones.

import type { ClassAbbr } from './classCombo'
import { zoneEra } from './planner/era'

/** Classic can be farmed now; Kunark waits for the expansion. */
export type EpicEra = 'classic' | 'kunark'

/**
 * How an entry is obtained. Only `drop` prints a loot line the log can count; everything else is
 * ticked by hand (vendor buys, combines, ground spawns, forage, steals and quest items print none).
 */
export type EpicStepKind = 'drop' | 'ground' | 'forage' | 'vendor' | 'craft' | 'pickpocket' | 'quest' | 'task'

export interface EpicStep {
  /** the item as the game prints it, or for a `task` what to do */
  name: string
  /** how many the epic wants; 1 when absent */
  need?: number
  /** who drops it, where, or what it costs */
  source: string
  /** the zones it can come from, as shared/zones.ts names them; empty for vendor-anywhere and tasks */
  zones: readonly string[]
  /** drop when absent */
  kind?: EpicStepKind
  /** only one route of the epic needs it */
  optional?: boolean
  /**
   * One of two or more ways to the same piece: steps sharing `of` are alternatives, and steps
   * sharing `of` and `name` are one route. Finishing any route settles the piece.
   */
  route?: EpicRoute
}

export interface EpicRoute {
  /** the piece every route ends in */
  of: string
  /** what this route is, as a player would pick it */
  name: string
}

const LOST_CIRCLE = 'Robe of the Lost Circle'
const ROBE_KILL: EpicRoute = { of: LOST_CIRCLE, name: 'Kill Brother Zephyl or Brother Qwinn' }
const ROBE_QUEST: EpicRoute = { of: LOST_CIRCLE, name: 'Robe sub-quest' }
const SWORD_BLADE = 'Ancient Sword Blade'
const BLADE_KILL: EpicRoute = { of: SWORD_BLADE, name: 'Kill Denkin Strongpick' }
const BLADE_TURN_IN: EpicRoute = { of: SWORD_BLADE, name: 'Hand Denkin Strongpick the keg, rebreathers and permafrost' }

export interface EpicPlan {
  cls: ClassAbbr
  /** the epic weapon(s) the steps lead to */
  epic: string
  steps: readonly EpicStep[]
  /** caveats a player should read before farming */
  notes: readonly string[]
}

const FORAGE: readonly EpicStep[] = [
  { name: 'Chilled Tundra Root', source: 'Forage', zones: ['Everfrost Peaks'], kind: 'forage' },
  { name: 'Ripened Heartfruit', source: 'Forage', zones: ['Greater Faydark'], kind: 'forage' },
  { name: 'Speckled Molded Mushroom', source: 'Forage', zones: ['Innothule Swamp'], kind: 'forage' },
  { name: 'Sweetened Mudroot', source: 'Forage', zones: ['Misty Thicket'], kind: 'forage' },
  { name: 'Rose of Firiona', source: 'Forage', zones: ['Firiona Vie'], kind: 'forage' }
]

/** The Druid and Ranger share their first half: the Hardened Mixture and the Runecrested Bowl. */
const NATURE_SHARED: readonly EpicStep[] = [
  ...FORAGE,
  { name: 'Fleshbound Tome', source: 'Dark Elf Corruptor, spawned at Teloa', zones: ['East Karana'] },
  { name: '3,000 Batwings', source: 'Any merchant - turn in at Indifferent with Keepers of the Art', zones: [], kind: 'task' },
  { name: 'Jade Reaver', source: 'Black reaver behind a locked door (rare). Tradable', zones: ['City of Mist'] },
  { name: 'Resurrection', source: 'Cleric spell scroll, vendor', zones: [], kind: 'vendor' },
  { name: 'Pulsing Green Stone', source: "Venril Sathir, spawned from his remains (~20h)", zones: ["Karnor's Castle"] },
  { name: 'Amiable with Pandos', source: 'Muffin quest, West Freeport - for Telin Darkforest', zones: [], kind: 'task' },
  { name: 'Amiable with Keepers of the Art', source: 'For Alrik Farsight, after the Batwings', zones: [], kind: 'task' }
]

const SHINING_ROBES: EpicStep = {
  name: 'Shining Metallic Robes',
  source: 'Ghoul arch magus (rare) or Yendar Starpyre (always). Tradable',
  zones: ['Lower Guk', 'Steamfont Mountains']
}

const GHOULBANE: EpicStep = {
  name: 'Ghoulbane',
  source: "Froglok shin lord (rare) or Joren Nobleheart (always); or Ryshon Hunsti's quest, West Karana",
  zones: ['Upper Guk', 'South Felwithe']
}

const RED_SCALES: EpicStep = {
  name: 'Red Dragon Scales',
  source: 'Lord Nagafen or Talendor. Tradable',
  zones: ["Nagafen's Lair", 'Skyfire Mountains']
}

const PHINIGEL = 'Phinigel Autropos (uncommon, 12h)'
const NAJENA_PAGE = 'Magicians and jail named (very rare)'

export const EPIC_PLANS: readonly EpicPlan[] = [
  {
    cls: 'BRD',
    epic: 'Singing Short Sword',
    steps: [
      { name: 'Amygdalan Tendril', source: 'Amygdalan warriors', zones: ['Plane of Fear'] },
      { name: 'Kedge Backbone', source: PHINIGEL, zones: ['Kedge Keep'] },
      { name: 'Alluring Horn', source: 'Quag Maelstrom, Seafury Island', zones: ['Ocean of Tears'] },
      { name: 'Petrified Werewolf Skull', source: 'Drolvarg Warlord (uncommon)', zones: ["Karnor's Castle"] },
      { name: 'White Dragon Scales', source: 'Lady Vox or Gorenaire', zones: ['Permafrost Keep', 'The Dreadlands'] },
      RED_SCALES,
      { name: 'Metal Bits', source: 'Blacksmithing, trivial 18: Water Flask + 2 Small Piece of Ore', zones: [], kind: 'craft' },
      { name: "Maligar's Head", source: "Maligar's Enraged Doppleganger, spawned by the Note to Maligar (charm Maligar)", zones: ['West Karana'] },
      { name: 'Onyx Drake Gut', source: 'Blackwing', zones: ['Rathe Mountains'] },
      { name: 'Red Wurm Gut', source: 'Nezekezena or Phurzikon (uncommon)', zones: ['Burning Woods'] },
      { name: 'Chromodrac Gut', source: 'Eldrig the Old', zones: ['Skyfire Mountains'] },
      { name: 'Undead Dragongut Strings', source: 'Trakanon', zones: ['Old Sebilis'] }
    ],
    notes: []
  },
  {
    cls: 'CLR',
    epic: 'Water Sprinkler of Nem Ankh',
    steps: [
      { name: "Lord Bergurgle's Crown", source: 'Lord Bergurgle (rare spawn, always drops)', zones: ['Lake Rathetear'] },
      { name: 'Damaged Goblin Crown', source: 'A Spirit of Flame, spawned when Shmendrik Lavawalker dies', zones: ['Lake Rathetear'] },
      { name: 'Blood Soaked Plasmatic Priest Robe', source: 'Plasmatic priest, spawned by the Coral Statue of Tarew', zones: ['Temple of Solusek Ro'] },
      { name: "Lord Gimblox's Signet Ring", source: 'Lord Gimblox (always drops)', zones: ["Solusek's Eye"] },
      { name: 'A Singed Scroll', source: 'Overking Bathezid (always drops) - needs a lockpicker', zones: ['Chardok'] },
      { name: 'Sceptre of Ixiblat Fer', source: 'Ixiblat Fer, spawned by Naxot Deepwater', zones: ['Burning Woods'] },
      { name: 'Heart of Zordak Ragefire', source: 'Zordakalicus Ragefire, spawned by the Shimmering Pearl', zones: ["Nagafen's Lair"] }
    ],
    notes: [
      'Most turn-ins happen in Timorous Deep (Kunark): Omat Vastsea, Natasha Whitewater, Jhassad Oceanson.',
      'EQProgression describes the revamped Orb of Vapor route (4 Pearlescent Fragments from Skyfire); the EQL wiki lists the classic Zordak route used here.'
    ]
  },
  {
    cls: 'DRU',
    epic: "Nature Walker's Scimitar",
    steps: [
      ...NATURE_SHARED,
      { name: 'Clean Lakewater', source: 'Corrupted shaman, underwater tower', zones: ['Lake Rathetear'] },
      { name: 'Ancient Rock', source: 'Corrupted hill giant', zones: ['Rathe Mountains'] },
      { name: 'Chunk of Tundra', source: 'Corrupted wooly mammoth', zones: ['Everfrost Peaks'] },
      { name: 'Ocean of Tears Seavines', source: 'Corrupted seafury cyclops', zones: ['Ocean of Tears'] },
      { name: 'Kedge Cave Crystals', source: 'Corrupted seahorse', zones: ['Kedge Keep'] },
      { name: 'Green Heartwood Branch', source: 'Corrupted brownie', zones: ['Lesser Faydark'] },
      { name: 'Green Tree Bark', source: 'Corrupted gorilla', zones: ['The Emerald Jungle'] },
      { name: 'Pure Lakewater', source: 'Corrupted barracuda', zones: ['Lake of Ill Omen'] },
      { name: 'Froglok Essence', source: 'Ulump Pujluk (~2h)', zones: ['The Swamp of No Hope'] },
      { name: 'Pod of Seawater', source: 'Faydedar, spawned by Dolgin Codslayer', zones: ['Timorous Deep'] }
    ],
    notes: []
  },
  {
    cls: 'ENC',
    epic: 'Staff of the Serpent',
    steps: [
      SHINING_ROBES,
      { name: 'Quill', source: 'Vendor: Hanlore Escaval', zones: ['South Qeynos'], kind: 'vendor' },
      { name: 'Piece of Parchment', source: 'Vendor: Hanlore Escaval', zones: ['South Qeynos'], kind: 'vendor' },
      { name: 'White Paper', source: 'Thrackin Griften, spawned by Chrislin Baker', zones: ['West Karana'] },
      { name: 'Xolion Rod', source: 'Vessel Drozlin, sewers (9h) - needs levitate', zones: ['Cabilis East'] },
      { name: "Innoruuk's Word", source: 'Verina Tomb (13h)', zones: ['Neriak Third Gate'] },
      { name: 'Head of a Prince', source: "Prince Selrach Di'Zok (2h) - needs a lockpicker", zones: ['Chardok'] },
      { name: 'Large Muddy Sandals', source: 'Ground spawn - for the Snow Blossoms', zones: ['Oggok'], kind: 'ground' },
      { name: 'Spoon', source: 'Cazel (always drops). No Trade', zones: ['Southern Desert of Ro', 'Oasis of Marr'] },
      { name: 'The One Key', source: 'Ground spawn on the plateau (5h) - needs levitate', zones: ['The Overthere'], kind: 'ground' },
      { name: 'Lost Scroll', source: 'Ground spawn behind a fake wall (5h)', zones: ['Crypt of Dalnir'], kind: 'ground' },
      { name: 'Charm and Sacrifice', source: 'Book on the quest room table (5h)', zones: ['Plane of Sky'], kind: 'ground' },
      { name: 'Enchanted Diamond', source: 'Charmed spectral librarian, given a Dull Diamond', zones: ['Kaesora'], kind: 'quest' },
      { name: 'Enchanted Sapphire', source: 'Charmed Felia Goldwing (rare), given a Dull Sapphire', zones: ['Skyfire Mountains'], kind: 'quest' },
      { name: 'Enchanted Emerald', source: 'Charmed Impaler Tzilug (24h), given a Dull Emerald', zones: ['The Overthere'], kind: 'quest' },
      { name: 'Enchanted Ruby', source: 'Charmed Wraith of Jaxion, given a Dull Ruby - needs a lockpicker', zones: ['City of Mist'], kind: 'quest' },
      { name: 'Head of the Serpent', source: 'Wraith of a Shissar, top of the temple (9h)', zones: ['Plane of Fear'] },
      { name: 'Essence of a Vampire', source: 'Forsaken revenant (rare)', zones: ['Plane of Hate'] },
      { name: 'Sands of the Mystics', source: 'The Tangrin, north island (~12h)', zones: ['The Field of Bone'] },
      { name: 'Essence of a Ghost', source: 'Ghost of Kindle', zones: ['The Hole'] }
    ],
    notes: ["Charm and Sacrifice is one book; the catalog's \"Sacrifice\" is an unrelated Velious drop."]
  },
  {
    cls: 'MAG',
    epic: 'Orb of Mastery',
    steps: [
      { name: 'Power of Wind', source: 'Gypsy dancer, ballroom', zones: ['Castle Mistmoore'] },
      { name: 'Power of Fire', source: 'Blazing or lava elemental (uncommon)', zones: ["Solusek's Eye"] },
      { name: 'Power of Earth', source: 'Fairy / faerie guards (uncommon)', zones: ['Lesser Faydark'] },
      { name: 'Power of Water', source: 'Raveners, far east side', zones: ['Kaesora'] },
      { name: 'Torn Page of Mastery Earth', source: NAJENA_PAGE, zones: ['Najena'] },
      { name: 'Torn Page of Mastery Water', source: NAJENA_PAGE, zones: ['Najena'] },
      { name: 'Torn Page of Mastery Wind', source: NAJENA_PAGE, zones: ['Najena'] },
      { name: 'Torn Page of Mastery Fire', source: NAJENA_PAGE, zones: ['Najena'] },
      { name: 'Torn Page of Magi`kot pg. 1', source: 'Dread wolves, at night', zones: ['Kithicor Forest'] },
      { name: 'Torn Page of Magi`kot pg. 2', source: 'Tentacle or dark terrors, lowest point', zones: ['Estate of Unrest'] },
      { name: 'Torn Page of Magi`kot pg. 3', source: 'Bloodthirsty ghoul', zones: ['Lower Guk'] },
      { name: 'Crown of Elemental Mastery', source: 'Any mob on island 7 (rare). Tradable', zones: ['Plane of Sky'] },
      { name: 'Pegasus Feather Cloak', source: 'Quillmane (rare spawn)', zones: ['South Karana'] },
      { name: 'Elemental Binder', source: 'Elementals. Tradable', zones: ['The Hole'] },
      { name: 'Staff of Elemental Mastery: Earth', source: "Magi P`Tasa or male forsaken revenant", zones: ['Plane of Hate'] },
      { name: 'Dirt of Underfoot', source: 'Slixin Klex (16 min)', zones: ['Burning Woods'] },
      { name: 'Gargoyle Eye', source: 'Gargoyles - for the Shovel of Ponz', zones: ['Castle Mistmoore'] },
      { name: 'Hill Giant Toes', source: 'Hill giants - for the Shovel of Ponz', zones: ['Rathe Mountains'] },
      { name: 'Ruby', source: 'Jewelcraft vendor - for the Shovel of Ponz', zones: [], kind: 'vendor' },
      { name: 'Shovel', source: 'Magicians (rare) - for the Shovel of Ponz', zones: ['Najena'] },
      { name: 'Cyclops Toes', source: 'Cyclops - for the Broom of Trilon', zones: ['Ocean of Tears'] },
      { name: 'Griffon Feathers', source: 'Griffons - for the Broom of Trilon', zones: ['North Karana'] },
      { name: 'Star Ruby', source: 'Jewelcraft vendor - for the Broom of Trilon', zones: [], kind: 'vendor' },
      { name: 'Broom', source: 'Magicians (rare) - for the Broom of Trilon', zones: ['Najena'] },
      { name: 'Rain of Karana', source: 'Tarbul Earthstrider, spider hill', zones: ['East Karana'] },
      { name: 'Staff of Elemental Mastery: Water', source: PHINIGEL, zones: ['Kedge Keep'] },
      { name: 'Tears of Erollisi', source: 'Captain Rottgrime (always drops)', zones: ['The Overthere'] },
      { name: 'Burning Embers', source: 'Nezekezena, Phurzikon or Gylton', zones: ['Burning Woods'] },
      { name: 'Blazing Wand', source: 'Undertow (rare, 6h)', zones: ['Kedge Keep'] },
      { name: 'Torch of the Elements', source: "Neh`Ashiir, top floating platforms", zones: ['City of Mist'] }
    ],
    notes: []
  },
  {
    cls: 'MNK',
    epic: 'Celestial Fists',
    steps: [
      { name: 'Robe of the Lost Circle', source: 'Brother Zephyl or Brother Qwinn, lvl 61, 20-40% drop, -500 Ashen Order', zones: ['Rathe Mountains', 'South Karana'], route: ROBE_KILL },
      { name: 'Code of Zan Fi', source: 'Targin the Rock, king room (15% spawn)', zones: ["Nagafen's Lair"], route: ROBE_QUEST },
      { name: 'The Idol', source: 'Raster of Guk (10% spawn)', zones: ['Lower Guk'], route: ROBE_QUEST },
      { name: 'Purple Headband', source: 'Headband quest chain', zones: [], kind: 'quest', route: ROBE_QUEST },
      { name: 'Red Sash of Order', source: "Sash quest chain, or Ran'Un / Thena Lonnes", zones: [], kind: 'quest', route: ROBE_QUEST },
      { name: 'Shadow Wolf Pelt', source: 'Shadow wolves', zones: ['West Commonlands', 'East Commonlands', 'Nektulos Forest', 'West Karana', 'South Karana'], route: ROBE_QUEST },
      { name: 'Silk Swatch', source: 'Tailoring: 2 Spider Silk', zones: [], kind: 'craft', route: ROBE_QUEST },
      { name: 'Gather Shadows', source: 'Necromancer / Shadow Knight spell vendor', zones: [], kind: 'vendor', route: ROBE_QUEST },
      { name: "Jonthan's Whistling Warsong", source: 'Bard song vendor', zones: [], kind: 'vendor', route: ROBE_QUEST },
      { name: 'A Metal Pipe', need: 2, source: 'Iksar betrayer (Fi) and drolvarg pawbuster (Zan), always drop', zones: ['Chardok', "Karnor's Castle"] },
      { name: 'Charred Scale', source: 'Eejag, spawned by a fire sprite', zones: ['Lavastorm Mountains'] },
      { name: 'Key of Swords', source: 'Key Master, island 1 - for island 1.5', zones: ['Plane of Sky'], kind: 'quest' },
      { name: "Trunt's Head", source: 'Trunt, spawned by the Breath of Gwan', zones: ['Mines of Nurga'] },
      { name: 'Demon Fangs', source: 'Xenevorash, spawned by Astral Projection', zones: ['Lake of Ill Omen'] },
      { name: 'Immortals', source: 'Any named (uncommon)', zones: ['Skyfire Mountains'] }
    ],
    notes: []
  },
  {
    cls: 'NEC',
    epic: 'Scythe of the Shadowed Soul',
    steps: [
      { name: 'Head of Sir Edwin Motte', source: 'Sir Edwin Motte, inn', zones: ['Rathe Mountains'] },
      { name: 'Flowing Black Robe', source: "Najena (NPC); or Utandar Rizndown, Vaean the Night, Siladdarae N'Riese. Tradable", zones: ['Najena', 'The Overthere'] },
      { name: 'Manisi Herb', source: "Grand Herbalist Mak'ha (rare spawn, rare drop)", zones: ['Chardok'] },
      { name: 'Symbol of Insanity', source: 'Tortured soul, spawned by Kazen Fecae', zones: ['Lake Rathetear'] },
      { name: 'Black Silk Cape', source: 'Keeper of Souls, island 4 (uncommon)', zones: ['Plane of Sky'] },
      { name: 'Silver Disc', source: 'Azaracks, island 2', zones: ['Plane of Sky'] },
      { name: 'Spiroc Feathers', source: 'Island 3 mobs', zones: ['Plane of Sky'] },
      { name: 'Slime Blood of Cazic-Thule', source: 'Cazic-Thule (pre-Velious)', zones: ['Plane of Fear'] },
      { name: 'Eye of Innoruuk', source: 'Innoruuk; mini-named after the revamp', zones: ['Plane of Hate'] }
    ],
    notes: ['Turn-ins in Chardok, the Swamp of No Hope and Timorous Deep wait for Kunark.']
  },
  {
    cls: 'PAL',
    epic: 'Fiery Defender',
    steps: [
      { name: 'Glowing Sword Hilt', source: 'Xicotl, spa room (Mistmoore guard is the placeholder) - SoulFire', zones: ['Castle Mistmoore'] },
      { name: 'A Spider Venom Sac', source: 'Tarantulas - SoulFire', zones: ['West Commonlands'] },
      { name: 'Cloth Shirt', source: 'Vendor: Germe Threadspinner, hut on the north wall, or Falia Frikniller in West Freeport - SoulFire', zones: ['West Commonlands', 'East Commonlands', 'West Freeport'], kind: 'vendor' },
      { name: 'Token of Truth', source: 'Guard Willia, spawned by Merko Quetalis - SoulFire', zones: ['North Freeport'] },
      { name: 'Testimony of Truth', source: "Sir Lucan D'Lere (makes Freeport KOS) - SoulFire", zones: ['West Freeport'] },
      { name: "Drom's Champagne", need: 4, source: 'Vendor: Gregor Nasin, one at a time to Tykar Renlin - SoulFire', zones: ['East Freeport'], kind: 'vendor' },
      { name: 'Snake Scales', source: 'Snakes - for the Bog Juice', zones: ['East Freeport', 'West Freeport'] },
      { name: 'Water Flask', source: 'Any town vendor - for the Bog Juice', zones: [], kind: 'vendor' },
      { name: 'Bottle', source: 'Any town vendor - for the Bog Juice', zones: [], kind: 'vendor' },
      { name: 'Bog Juice', source: 'Brewing, trivial 21: Water Flask + Bottle + Snake Scales - SoulFire', zones: [], kind: 'craft' },
      { name: 'Rat Ears', source: 'Rats - for the Edible Goo', zones: ['East Freeport', 'West Freeport'] },
      { name: 'Fire Beetle Eye', source: 'Fire beetles - for the Edible Goo', zones: ['East Freeport', 'West Freeport'] },
      { name: 'Edible Goo', source: 'Baking, trivial 21: Fire Beetle Eye + Rat Ears - SoulFire', zones: [], kind: 'craft' },
      { name: 'Amiable with Knights of Truth', source: 'For Altunic Jartin; Warmly for Valeron Dushire - SoulFire', zones: [], kind: 'task' },
      { name: 'Warmly with Priests of Life', source: 'Bone chips or Koalindl fish turn-ins, Qeynos - for Brother Hayle, SoulFire', zones: [], kind: 'task' },
      GHOULBANE,
      { name: 'Torn, Frost Covered Book', source: 'Lady Vox, Gorenaire or Faydedar - Fiery Avenger', zones: ['Permafrost Keep', 'The Dreadlands', 'Timorous Deep'] },
      { name: 'Torn, Burnt Book', source: 'Lord Nagafen, Talendor or Severilous - Fiery Avenger', zones: ["Nagafen's Lair", 'Skyfire Mountains', 'The Emerald Jungle'] },
      { name: '1,000pp', source: 'For the Book of Scale, Rineval Talyas, North Qeynos', zones: [], kind: 'task' },
      { name: "Miragul's Phylactery", source: "Oracle of K`Arnon (~2h)", zones: ['Ocean of Tears'] },
      { name: "Miragul's Head", source: 'Miragul, via the Lich of Miragul', zones: ['Everfrost Peaks'] },
      { name: "Miragul's Robe", source: 'Miragul, via the Lich of Miragul', zones: ['Everfrost Peaks'] },
      { name: 'Plane of Sky keys', source: "Island 4 key and Efreeti's Key from the Key Master", zones: ['Plane of Sky'], kind: 'task' },
      { name: '500pp', source: 'Straight to Dason Goldblade (EQL removed Dirkog Steelhand)', zones: [], kind: 'task' },
      { name: 'Ally with Deepwater Knights', source: 'Warmly at least; Atdehim Sqonci in Paineel gives +1000', zones: [], kind: 'task' },
      { name: 'Tainted Darksteel Breastplate', source: 'Thought destroyer - Fiery Defender', zones: ['Plane of Hate'] },
      { name: 'Tainted Darksteel Sword', source: 'Keeper of the Tombs - Fiery Defender', zones: ['The Hole'] },
      { name: 'Tainted Darksteel Shield', source: 'Kirak Vil - Fiery Defender', zones: ['Nektulos Forest'] }
    ],
    notes: ['Three quests in a row: SoulFire, then Fiery Avenger (with Ghoulbane), then Fiery Defender. Everything here is classic.']
  },
  {
    cls: 'RNG',
    epic: 'Earthcaller and Swiftwind',
    steps: [
      ...NATURE_SHARED,
      { name: 'Soulbound Hammer', source: 'Jaeil the Insane, spawned by the Shiny Tin Bowl', zones: ['The Hole'] },
      { name: 'Swirling Sphere of Color', source: 'Essence tamer, island 4', zones: ['Plane of Sky'] },
      { name: 'Shattered Emerald of Corruption', source: 'Master of Spite or most named (uncommon)', zones: ['Plane of Hate'] }
    ],
    notes: []
  },
  {
    cls: 'ROG',
    epic: 'Ragebringer',
    steps: [
      { name: 'Stained Parchment Top', source: 'Pickpocket Founy Jestands', zones: ['North Kaladim'], kind: 'pickpocket' },
      { name: 'Stained Parchment Bottom', source: 'Pickpocket Tani N`Mar', zones: ['Neriak Third Gate'], kind: 'pickpocket' },
      { name: "Stanos' Pouch", source: "Malka Rale, Qeynos Aqueducts (8PM), say 'I can help'", zones: ['Qeynos Catacombs'], kind: 'quest', optional: true },
      { name: 'Book of Souls', source: 'Ground spawn on a dresser (~10h)', zones: ['Plane of Hate'], kind: 'ground' },
      { name: 'Bottle of Milk', need: 2, source: 'Baking vendor, unstacked', zones: [], kind: 'vendor' },
      { name: '100pp', source: 'For Eldreth, Lake Rathetear', zones: [], kind: 'task' },
      { name: 'Translated Parchment', source: 'Renux Herkanor, spawned by Yendar Starpyre', zones: ['Steamfont Mountains'] },
      { name: "General's Pouch", source: 'General V`ghera, spawned by the Sealed Box (night)', zones: ['Kithicor Forest'] },
      { name: 'Robe of the Kedge', source: `${PHINIGEL}; or Advisor C'zatl / Coercer Q'ioul (rare)`, zones: ['Kedge Keep', 'Kithicor Forest'] },
      { name: 'Robe of the Ishva', source: 'The Ishva Mal; or Jinalis Andir', zones: ['The Lair of the Splitpaw', "Dagnor's Cauldron"] },
      SHINING_ROBES,
      { name: 'Robe of the Oracle', source: 'Oracle of K`Arnon (always drops)', zones: ['Ocean of Tears'] },
      { name: 'Fleshripper', source: 'Kobold king', zones: ["Nagafen's Lair"] },
      { name: 'Painbringer', source: 'Kobold champion', zones: ["Nagafen's Lair"] },
      { name: 'Mithril Two-Handed Sword', source: 'Froglok king', zones: ['Lower Guk'] },
      { name: 'Gigantic Zweihander', source: 'Karg IceBear (roaming rare)', zones: ['Everfrost Peaks'] }
    ],
    notes: ['Everything here is classic. The Jagged Diamond Dagger comes from Vilnius the Small for the four weapons.']
  },
  {
    cls: 'SHD',
    epic: "Innoruuk's Curse",
    steps: [
      { name: 'Decayed Helm', source: 'Tae Ew crusader or spiritualist (rare) - Darkforge Helm', zones: ['The Feerrott'] },
      { name: 'Decayed Visor', source: 'Tae Ew crusader or spiritualist (rare) - Darkforge Helm', zones: ['The Feerrott'] },
      { name: 'Damaged Militia Helm', need: 2, source: 'Freeport guards - Darkforge Helm', zones: ['West Freeport', 'East Freeport', 'North Freeport'] },
      { name: 'Decayed Left Legplate', source: 'Tae Ew crusader or spiritualist (rare) - Darkforge Greaves', zones: ['The Feerrott'] },
      { name: 'Decayed Right Legplate', source: 'Tae Ew crusader or spiritualist (rare) - Darkforge Greaves', zones: ['The Feerrott'] },
      { name: 'Melatite', need: 2, source: 'Gnomes (uncommon) - Darkforge Greaves', zones: ["Solusek's Eye"] },
      { name: 'Decayed Breastplate', source: 'Tae Ew crusader or spiritualist (rare) - Darkforge Breastplate', zones: ['The Feerrott'] },
      { name: 'Decayed Chainmail', source: 'Tae Ew crusader or spiritualist (rare) - Darkforge Breastplate', zones: ['The Feerrott'] },
      { name: 'Enchanted Platinum Bar', need: 3, source: 'Enchanter-made: 2 for the breastplate, 1 for Teydar', zones: [], kind: 'craft' },
      { name: '1,900pp', source: '900pp for Kurron Ni + 1000pp for Smaka', zones: [], kind: 'task' },
      { name: 'Letter to Duriek', source: 'Kurron Ni (~4h), after the Darkforge armor turn-in', zones: ['The Overthere'] },
      { name: 'Dusty Tome', source: 'Ratman guard (always drops)', zones: ['The Hole'] },
      { name: 'Blade of Abrogation', source: 'Any mob (rare)', zones: ['Plane of Sky'] },
      GHOULBANE,
      { name: 'Soul Leech, Dark Sword of Blood', source: 'Cazic-Thule (pre-Velious)', zones: ['Plane of Fear'] },
      { name: 'Drake Spine', source: 'Rharzar (always drops)', zones: ['Rathe Mountains'] },
      { name: 'Decrepit Hide', source: 'Ashenbone drake (uncommon)', zones: ['Plane of Hate'] },
      { name: 'Cell Key', source: 'Chests / mimics (rare)', zones: ['The Hole'] },
      { name: 'Blood of Kyrenna', source: 'Kyrenna, spawned by Caradon', zones: ['The Hole'] },
      { name: 'Heart of Kyrenna', source: 'Kyrenna, spawned by Caradon', zones: ['The Hole'] },
      { name: 'Head of Glohnor', source: 'Mummy of Glohnor, spawned by the Dark Shroud', zones: ['The Hole'] },
      { name: 'Glohnor Wrappings', source: 'Mummy of Glohnor, spawned by the Dark Shroud', zones: ['The Hole'] },
      { name: "Lhranc's Token", source: 'Lhranc (13h, raid fight)', zones: ['City of Mist'] }
    ],
    notes: ['The Darkforge pieces are tradable and can be bought instead.']
  },
  {
    cls: 'SHM',
    epic: 'Spear of Fate',
    steps: [
      { name: 'Envy', source: 'Glaron the Wicked', zones: ['Rathe Mountains'] },
      { name: 'Woe', source: 'Glaron the Wicked', zones: ['Rathe Mountains'] },
      { name: "Marr's Promise", source: 'Tabien the Goodly', zones: ['Rathe Mountains'] },
      { name: 'Black Dire Pelt', source: 'Black Dire', zones: ['Castle Mistmoore'] },
      { name: "Crier's Scroll", source: 'Trash mobs', zones: ['City of Mist'] },
      { name: "Merchant's Letter", source: 'Trash mobs', zones: ['City of Mist'] },
      { name: 'Personal Diary Page', source: 'Trash mobs', zones: ['City of Mist'] },
      { name: "Priest's Diary Page", source: 'Trash mobs', zones: ['City of Mist'] },
      { name: 'Written Announcement', source: 'Trash mobs', zones: ['City of Mist'] },
      { name: "Student's Log", source: 'Spectral courier', zones: ['City of Mist'] },
      { name: 'Crusades of the High Scale', source: 'Lord Ghiosk, behind the first locked door', zones: ['City of Mist'] },
      { name: "Head Housekeeper's Log", source: 'Lord Ghiosk, behind the first locked door', zones: ['City of Mist'] },
      { name: 'Historic Article', source: 'Lord Ghiosk, behind the first locked door', zones: ['City of Mist'] },
      { name: 'Icon of the High Scale', source: 'Ground spawn, North temple', zones: ['City of Mist'], kind: 'ground' },
      { name: "Neh`ashiir's Diary", source: "Neh`Ashiir, last floating island - needs a lockpicker", zones: ['City of Mist'] },
      { name: "Child's Tear", source: 'Iksar broodling, spawned when Dread, Fright or Terror dies', zones: ['Plane of Fear'] },
      { name: 'Iksar Scale', source: "Lord Rak'ashirr, elevator room", zones: ['City of Mist'] }
    ],
    notes: ['Truespirit faction cannot be built ahead: the quest has to be done in full, with no repeats.']
  },
  {
    cls: 'WAR',
    epic: 'Jagged Blade of War',
    steps: [
      { name: 'Heart of Frost', source: 'Goblin wizards / warlocks (uncommon)', zones: ['Permafrost Keep'] },
      { name: 'Green Dragon Scales', source: 'Severilous. Tradable', zones: ['The Emerald Jungle'] },
      RED_SCALES,
      { name: 'Hand of the Maestro', source: 'Hand of the Maestro', zones: ['Plane of Hate'] },
      { name: 'Spiroc Wingblade', source: 'The Spiroc Lord, island 5 (death touches)', zones: ['Plane of Sky'] },
      { name: 'Ancient Sword Blade', source: 'Denkin Strongpick (always drops, 30-55 min)', zones: ['Ocean of Tears'], route: BLADE_KILL },
      { name: 'Rebreather', need: 2, source: 'Tinkering 175', zones: [], kind: 'craft', route: BLADE_TURN_IN },
      { name: 'Aqualung', source: 'Tinkering 148', zones: [], kind: 'craft', route: BLADE_TURN_IN },
      { name: 'Block of Permafrost', source: 'Ice giants', zones: ['Permafrost Keep'], route: BLADE_TURN_IN },
      { name: 'Keg of Vox Tail Ale', source: 'Maula Fishcatcher (Commonlands) or Mariz Ixtaz (Neriak)', zones: [], kind: 'vendor', route: BLADE_TURN_IN },
      { name: 'Severely Damaged Dragon Head Hilt', source: 'Ground spawn by the Black King, chessboard (rare)', zones: ['Timorous Deep'], kind: 'ground' },
      { name: 'Giant Sized Monocle', source: 'Mountain giant patriarch (rare) - for the Rejesiam Ore', zones: ['The Dreadlands'] },
      { name: 'Ball of Everliving Golem', source: 'Dread, Fright or Terror (uncommon)', zones: ['Plane of Fear'] },
      { name: 'Unjeweled Dragon Head Hilt', source: 'Ground spawn, lake floor (~+2512, +924, -198)', zones: ['Lake Rathetear'], kind: 'ground' },
      { name: 'Diamond', source: 'Random high-level drops. Tradable', zones: [] },
      { name: 'Black Sapphire', source: 'Random high-level drops. Tradable', zones: [] },
      { name: 'Jacinth', source: 'Random high-level drops. Tradable', zones: [] },
      { name: 'Ancient Blade', source: "Queen Velazul Di'Zok (always drops, ~2h) - needs a lockpicker", zones: ['Chardok'] }
    ],
    notes: []
  },
  {
    cls: 'WIZ',
    epic: 'Staff of the Four',
    steps: [
      { name: "Ro's Breath", source: 'Dargon, outside the shaman guild: 800-1200pp', zones: ['Halas'], kind: 'vendor' },
      { name: '1,000pp', source: 'For Camin, Erudin', zones: [], kind: 'task' },
      { name: 'Green Oil', source: 'Enraged golem, spawned by the Golem Sprocket', zones: ['Plane of Fear'] },
      { name: 'Blue Crystal Staff', source: PHINIGEL, zones: ['Kedge Keep'] },
      { name: 'Gnarled Staff', source: 'Venril Sathir (uncommon)', zones: ["Karnor's Castle"] }
    ],
    notes: []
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

/** Where a step can be farmed: Classic when any of its zones is classic or it names none. */
export function stepEra(step: EpicStep): EpicEra {
  if (step.zones.length === 0) return 'classic'
  return step.zones.some((z) => zoneEra(z) !== 'kunark') ? 'classic' : 'kunark'
}

/** Whether the log's loot lines can count this step. */
export function stepCountable(step: EpicStep): boolean {
  return (step.kind ?? 'drop') === 'drop'
}

/** A step's identity inside its class, for a stored tick. */
export function stepId(cls: ClassAbbr, step: EpicStep): string {
  return `${cls}:${step.name.toLowerCase()}`
}
