# Epic 1.0 pre-farm before Kunark — research notes

Researched 2026-11-28. Goal: which class epic 1.0 items can be farmed on EQ Legends
before Kunark (and the epics) go live.

**Superseded for item lists:** the Epics tab's table (`src/shared/epics.ts`) was re-audited the
same day against every EQProgression guide below and lists every item per class, tagged by the
zone you farm it in. The per-class lists here are the first pass and miss items (Power of Wind and
Water, the Magi`kot pages, most of the Enchanter and Shaman Kunark items, among others). The
corrections and doubts below still stand.

## Sources and how to read them

1. **EQL wiki, via this repo's scrape** — `src/main/data/items.json` (scraped
   2026-08-22, `eraTag` per item) and the cached quest pages in
   `scripts/sources/cache/quests/`. Era tags `Epics` / `EpicQuests` carry the wiki's
   red "Out of Era" badge (`src/shared/planner/era.ts`), i.e. probably not live on
   EQL yet. Tags Classic / Sky / Fear / Hate / Temple are in era.
2. **EQProgression class epic guides** (linked at the bottom). Written for
   live/TLP servers (PoK vendors, Bazaar, instances, the 2/17/21 patch), so they
   say nothing about era gating. Only the Fiery Avenger page has an EQL-specific note.

An "Out of Era" tag is the wiki's claim, not proof from the server. If someone has
looted the item in game, that wins.

## Probably not available yet (EQL wiki: out of era)

| Class | Item | Tag |
|---|---|---|
| Druid / Ranger | Chilled Tundra Root, Ripened Heartfruit, Speckled Molded Mushroom, Sweetened Mudroot (forage) | Epics |
| Bard | Onyx Drake Gut (Blackwing, Rathe Mtns) | EpicQuests |
| Enchanter | Innoruuk's Word (Verina Tomb, Neriak 3) | EpicQuests |
| Enchanter | Snow Blossoms (Oggok quest) | Kunark |
| Magician | Power of Fire (Sol A elementals) | EpicQuests |
| Wizard | Ro's Breath (Dargon, Halas, 800–1200pp) | Epics. Save the plat anyway. |
| Rogue | Stanos' Pouch, Cazic Quill, Jagged Diamond Dagger | EpicQuests |

## Corrections to the original list

- **Rogue, Stanos' Pouch rapiers** (Burning, Martune, Eyerazzia, Well-Balanced):
  this is P99 only. Neither the EQL wiki nor EQProgression ties them to the epic.
  Drop the line.
- **Rogue, Jagged Diamond Dagger:** not optional. Since 2/17/21 Renux no longer
  drops it, and Vilnius the Small (West Karana) gives it for the four weapons.
- **Shadow Knight, Enchanted Platinum Bars:** you need 3 (2 for the Darkforge
  Breastplate, 1 for Teydar), not 2.
- **Enchanter, Charm and Sacrifice:** one item, a book on a table in the PoSky quest
  room (+1300, +560). The DB's "Sacrifice (item)" is an unrelated Velious drop.
- **Enchanter, Spoon:** EQProgression says Cazel is in South Ro; the EQL wiki says
  Oasis of Marr. Check in game.
- **Paladin, dragon books:** they belong to Fiery Avenger (classic), not to the
  epic patch. The whole of Fiery Avenger can be finished now.
- **Druid, forage caveat:** the original list credits it to EQProgression, which
  doesn't say it. The real basis is the EQL wiki's era tag.
- **Shaman, "nothing to prefarm":** wrong (items below). Truespirit faction can't
  be built ahead: since 2/20/19 the quest has to be done in full, with no repeats.

## Doubtful on a classic server (revamp sources)

- **Necro, Slime Blood of Cazic-Thule** and **SK, Soul Leech**: before Velious they
  drop from Cazic-Thule. The golems (Dread/Fright/Terror) are a revamp source.
  Plan on CT.
- **Necro, Eye of Innoruuk:** the listed sources (Lord of Ire etc., "most
  mini-named") are revamp-era Hate mobs. The classic source was Innoruuk.

## Per-class pre-farm list (verified)

### Bard
- Amygdalan Tendril — Amygdalan warrior, Plane of Fear
- Red Dragon Scales — Nagafen / Zordakalicus Ragefire (Sol B), Talendor (Kunark)
- White Dragon Scales — Lady Vox (Permafrost), Gorenaire (Kunark)
- Kedge Backbone — Phinigel Autropos, Kedge Keep (uncommon, 12h)
- Alluring Horn — Quag Maelstrom, Seafury Island, Ocean of Tears
- Metal Bits — Blacksmithing, trivial 18
- (Onyx Drake Gut — out of era, see above)

### Cleric
- Lord Bergurgle's Crown — Lord Bergurgle, Lake Rathetear (rare, ~24–29 min respawn, always drops)
- Lord Gimblox's Signet Ring — Lord Gimblox, Solusek's Eye (~18 min, PH)
- Later steps need Timorous Deep, Chardok and Skyfire (Kunark).

### Druid
- Forage items — out of era (see above)
- Clean Lakewater — corrupted shaman, Lake Rathetear
- Ancient Rock — corrupted hill giant, Rathe Mountains
- Chunk of Tundra — corrupted wooly mammoth, Everfrost
- Ocean of Tears Seavines — corrupted seafury cyclops, OoT
- Kedge Cave Crystals — corrupted seahorse, Kedge Keep
- Green Heartwood Branch — corrupted brownie, Lesser Faydark
- Gleaming Unicorn Horn — pained unicorn, Lesser Faydark
- Fleshbound Tome — Dark Elf Corruptor, East Karana
- 3,000 Batwings (vendor) — needs Indifferent with Keepers of the Art
- Faction: at least Amiable with Pandos (Muffin quest, West Freeport)

### Enchanter
- Shining Metallic Robes — ghoul arch magus (Lower Guk, rare) or Yendar Starpyre (Steamfont). Tradable.
- Quill + Piece of Parchment — vendor, Hanlore Escaval, South Qeynos
- Spoon — Cazel (zone disputed, see above). Always drops, No Trade.
- Charm and Sacrifice — one book, PoSky quest room table (5h respawn)
- Head of the Serpent — Wraith of a Shissar, top of Fear temple
- Essence of a Vampire — forsaken revenant, Plane of Hate (rare)
- (Innoruuk's Word, Snow Blossoms — out of era)

### Magician
- Shovel of Ponz (Vira, Temple of Solusek Ro): Gargoyle Eye (Mistmoore), Hill Giant Toes (Rathe), Ruby (jewelcraft vendor), Shovel (Najena magicians, rare)
- Broom of Trilon (Vira): Cyclops Toes (OoT), Griffon Feathers (N. Karana), Star Ruby (vendor), Broom (Najena magicians, rare)
- Staff of Elemental Mastery: Earth — Magi P`Tasa or male forsaken revenant, Hate
- Staff of Elemental Mastery: Water — Phinigel Autropos, Kedge
- Blazing Wand — Undertow, Kedge Keep
- Pegasus Feather Cloak — Quillmane, South Karana (rare spawn; tracker helps)
- Crown of Elemental Mastery — any mob on PoSky island 7 (rare)
- Power of Earth — fairy/faerie guards, Lesser Faydark (uncommon)
- Torn Pages of Mastery (Earth/Water/Wind/Fire) — magicians / goblin magicians and jail named in Najena (very rare); also alligators in Cazic Thule
- (Power of Fire — out of era)

### Monk
- Robe of the Lost Circle — Brother Zephyl (Rathe) or Brother Qwinn (S. Karana). Lvl 61, ~32k HP, 20–40% drop. Killing one = -500 Ashen Order.
- Option 1 instead needs Purple Headband (Qwinn) or Red Sash of Order (Zephyl) — so headband/sash quests only matter on that route.
- Charred Scale — Eejag, Lavastorm
- (Metal Pipes from Chardok/Karnor's, Immortals from Skyfire — Kunark)

### Necromancer
- Flowing Black Robe — Najena (NPC), Najena. Tradable.
- Cloak of Spiroc Feathers — PoSky quest reward from Jzil G'Six: Black Silk Cape (Keeper of Souls, island 4), Silver Disc (azaracks, island 2), Spiroc Feathers (island 3)
- Slime Blood of Cazic-Thule — Cazic-Thule (classic), Fear
- Eye of Innoruuk — Plane of Hate (see doubt above)
- Head of Sir Edwin Motte — Sir Edwin Motte, inn in Rathe Mountains

### Paladin
- Finish all four classic parts: SoulFire → Ghoulbane → Fiery Avenger. Only Fiery Defender waits for Kunark.
- Ghoulbane — froglok shin lord (Upper Guk) or Joren Nobleheart (Felwithe)
- Torn, Frost-Covered Book — Lady Vox (Permafrost) [Gorenaire, Faydedar are Kunark]
- Torn, Burnt Book — Lord Nagafen [Talendor, Severilous are Kunark]
- Book of Scale — both books + 1000pp to Rineval Talyas, North Qeynos
- Miragul's Head + Robe — Miragul, spawned via the Oracle of K`Arnon / Lich of Miragul (Everfrost)
- Inte Akera — PoSky island 4 key + 500pp. **EQL:** Dirkog Steelhand removed, give the 500pp directly to Dason Goldblade.
- Faction: Warmly with Deepwater Knights required, Ally recommended. Atdehim Sqonci in Paineel gives a big boost.

### Ranger
- Forage items — out of era (same four as Druid)
- Swirling Sphere of Color — essence tamer, PoSky island 4
- Shattered Emerald of Corruption — named mobs, Plane of Hate
- 3,000 Batwings — Keepers of the Art faction (Indifferent)
- Faction: high Amiable with Pandos (Muffin quest, West Freeport) for Telin Darkforest

### Rogue
- Stained Parchment Top (pickpocket Founy Jestands, North Kaladim) and Bottom (pickpocket Tani N`Mar, Neriak 3)
- Book of Souls — ground spawn, Plane of Hate (~10h)
- 2x Bottle of Milk, 100pp
- Four robes for the Cazic Quill: Robe of the Kedge (Phinigel), Robe of the Ishva (The Ishva Mal, Splitpaw), Shining Metallic Robes, Robe of the Oracle (Oracle of K`Arnon, OoT)
- Four weapons for the Jagged Diamond Dagger (required): Fleshripper (Solusek kobold king) and Painbringer (kobold champion), both Nagafen's Lair; Mithril Two-Handed Sword (froglok king, Lower Guk); Gigantic Zweihander (Karg IceBear, Everfrost)

### Shadow Knight
- Darkforge Helm, Breastplate, Greaves (classic Temple quests; prerequisite for Kurron Ni)
- 3x Enchanted Platinum Bar (enchanter-made)
- 900pp (Kurron Ni) + 1000pp (Smaka)
- Ghoulbane — froglok shin lord or Joren Nobleheart
- Soul Leech, Dark Sword of Blood — Cazic-Thule (classic), Fear
- Blade of Abrogation — any PoSky island (rare)
- Dusty Tome — ratman guard, The Hole
- Drake Spine — Rharzar, Rathe Mountains
- Decrepit Hide — ashenbone drake, Plane of Hate
- Cell Key — chest, The Hole

### Shaman
- Envy and Woe — Glaron the Wicked, Rathe Mountains
- Marr's Promise — Tabien the Goodly, Rathe Mountains
- Child's Tear — Iksar broodling, Plane of Fear (spawns after a golem dies)
- Faction can't be pre-built (see corrections). City of Mist items are Kunark.

### Warrior
- Unjeweled Dragon Head Hilt — ground spawn, Lake Rathetear floor (~+2512, +924, -198)
- Diamond, Black Sapphire, Jacinth — random high-level drops; tradable. Jacinth has classic sources (Phinigel, Estrella in Kedge).
- Keg of Vox Tail Ale — vendor: Maula Fishcatcher (Commonlands) or Mariz Ixtaz (Neriak)
- 2x Rebreather — Tinkering 175; only for the alternate Ancient Sword Blade route
- Heart of Frost — goblin wizards / warlocks, Permafrost
- Red Dragon Scales — Lord Nagafen / Ragefire
- Spiroc Wingblade — The Spiroc Lord, PoSky island 5 (death touches)
- (Green Dragon Scales — Kunark)

### Wizard
- Blue Crystal Staff — Phinigel Autropos, Kedge (uncommon, 12h)
- Save 800–1200pp for Ro's Breath (itself out of era)
- (Gnarled Staff — Venril Sathir, Karnor's Castle — Kunark)

## Links

- EQProgression epic guides:
  [Bard](https://www.eqprogression.com/bard-1-0-epic-quest/) ·
  [Cleric](https://www.eqprogression.com/cleric-epic-1-0/) ·
  [Druid](https://www.eqprogression.com/druid-1-0-epic-quest/) ·
  [Enchanter](https://www.eqprogression.com/enchanter-1-0-epic-quest/) ·
  [Magician](https://www.eqprogression.com/magician-1-0-epic-quest/) ·
  [Monk](https://www.eqprogression.com/monk-1-0-epic-quest/) ·
  [Necromancer](https://www.eqprogression.com/necromancer-1-0-epic-quest/) ·
  [Paladin](https://www.eqprogression.com/paladin-1-0-epic-quest/) ·
  [Fiery Avenger](https://www.eqprogression.com/paladin-1-0-epic-quest/fiery-avenger/) ·
  [Ranger](https://www.eqprogression.com/ranger-1-0-epic-quest/) ·
  [Rogue](https://www.eqprogression.com/rogue-1-0-epic-quest/) ·
  [Shadow Knight](https://www.eqprogression.com/shadow-knight-1-0-epic-quest/) ·
  [Shaman](https://www.eqprogression.com/shaman-1-0-epic-quest/) ·
  [Warrior](https://www.eqprogression.com/warrior-1-0-epic-quest/) ·
  [Wizard](https://www.eqprogression.com/wizard-1-0-epic-quest/)
- EQL wiki data: `src/main/data/items.json`, `scripts/sources/cache/quests/`, era mapping in `src/shared/planner/era.ts`
