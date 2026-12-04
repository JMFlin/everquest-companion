// The epic pre-farm table (shared/epics.ts) against the wiki catalog, and the progress rules the
// Epics tab and overlay share.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import itemsJson from '../src/main/data/items.json' with { type: 'json' }
import { EPIC_CLASSES, EPIC_PLANS, stepEra, stepId, type EpicStep } from '../src/shared/epics'
import { zoneEra } from '../src/shared/planner/era'
import { epicClassRows, type EpicClassRow, epicZones, inZone, inCurrentZone, stepGroups, withItem } from '../src/renderer/src/features/epics/epicProgress'

const catalog = itemsJson.items as Record<string, { eraTag?: string } | undefined>

/** Items the epic needs that the wiki catalog has no page for. */
const NOT_IN_CATALOG = new Set(['broom', 'resurrection', 'gather shadows', "jonthan's whistling warsong", "lhranc's token"])

const items: EpicStep[] = EPIC_PLANS.flatMap((p) => p.steps).filter((s) => s.kind !== 'task')

test('every item is spelled as the wiki catalog spells it', () => {
  const missing = items.map((s) => s.name.toLowerCase()).filter((n) => !NOT_IN_CATALOG.has(n) && catalog[n] === undefined)
  assert.deepEqual(missing, [])
})

test('every zone is one the zone table knows, so its era is a fact rather than a guess', () => {
  const unknown = EPIC_PLANS.flatMap((p) => p.steps.flatMap((s) => s.zones)).filter((z) => zoneEra(z) === null)
  assert.deepEqual([...new Set(unknown)], [])
})

test('the era is where you farm it: classic if any zone is classic', () => {
  const step = (cls: string, name: string): EpicStep | undefined =>
    EPIC_PLANS.find((p) => p.cls === cls)?.steps.find((s) => s.name === name)
  const era = (cls: string, name: string): string => {
    const s = step(cls, name)
    assert.ok(s, name)
    return stepEra(s)
  }
  assert.equal(era('BRD', 'Kedge Backbone'), 'classic')
  assert.equal(era('BRD', 'Red Dragon Scales'), 'classic')
  assert.equal(era('BRD', 'Chromodrac Gut'), 'kunark')
  assert.equal(era('MAG', 'Power of Wind'), 'classic')
  assert.equal(era('MAG', 'Power of Water'), 'kunark')
  assert.equal(era('ROG', 'Robe of the Ishva'), 'classic')
})

test('one plan per class, no step listed twice in a class', () => {
  assert.equal(new Set(EPIC_CLASSES).size, EPIC_CLASSES.length)
  for (const p of EPIC_PLANS) {
    const ids = p.steps.map((s) => stepId(p.cls, s))
    assert.equal(new Set(ids).size, ids.length, p.cls)
  }
})

test('a drop is done when the log counts enough, or when ticked', () => {
  const [war] = epicClassRows(['WAR'], { diamond: 1, 'red dragon scales': 1 }, new Set(['WAR:jacinth']))
  const done = war.steps.filter((r) => r.done).map((r) => r.step.name)
  assert.deepEqual(done, ['Red Dragon Scales', 'Diamond', 'Jacinth'])
  // A vendor buy prints no loot line, so the log never counts it.
  assert.equal(war.steps.find((r) => r.step.name === 'Keg of Vox Tail Ale')?.held, null)
})

test('a step needing several copies waits for all of them', () => {
  const [shd] = epicClassRows(['SHD'], {}, new Set())
  const [rog] = epicClassRows(['ROG'], { 'bottle of milk': 1 }, new Set())
  assert.equal(rog.steps.find((r) => r.step.name === 'Bottle of Milk')?.done, false)
  assert.equal(shd.steps.find((r) => r.step.name === 'Enchanted Platinum Bar')?.need, 3)
})

test('optional and Kunark steps do not count toward progress; a piece with routes counts once', () => {
  const [mnk] = epicClassRows(['MNK'], {}, new Set())
  const plain = mnk.steps.filter((r) => r.step.route === undefined && r.step.optional !== true && r.era === 'classic').map((r) => r.step.name)
  assert.equal(mnk.countedTotal, plain.length + 1, 'the Robe of the Lost Circle counts once')
  assert.ok(plain.includes('Charred Scale'))
  assert.ok(!plain.includes('Immortals'), 'Skyfire is Kunark')
  const [rog] = epicClassRows(['ROG'], {}, new Set())
  assert.ok(rog.steps.some((r) => r.step.name === "Stanos' Pouch" && r.step.optional === true))
})

test('finishing either route settles the piece and skips the other route', () => {
  const blade = (ticks: string[]): EpicClassRow => epicClassRows(['WAR'], {}, new Set(ticks))[0]
  const none = blade([])
  assert.equal(none.doneCount, 0)
  assert.ok(none.steps.every((r) => !r.skipped))
  const killed = blade(['WAR:ancient sword blade'])
  assert.equal(killed.doneCount, 1)
  assert.deepEqual(killed.steps.filter((r) => r.skipped).map((r) => r.step.name), ['Rebreather', 'Aqualung', 'Block of Permafrost', 'Keg of Vox Tail Ale'])
  const partly = blade(['WAR:rebreather', 'WAR:aqualung', 'WAR:block of permafrost'])
  assert.equal(partly.doneCount, 0, 'a route is finished only when every step is')
  const turnedIn = blade(['WAR:rebreather', 'WAR:aqualung', 'WAR:block of permafrost', 'WAR:keg of vox tail ale'])
  assert.equal(turnedIn.doneCount, 1)
  assert.deepEqual(turnedIn.steps.filter((r) => r.skipped).map((r) => r.step.name), ['Ancient Sword Blade'])
  assert.equal(turnedIn.countedTotal, none.countedTotal)
})

test('step groups gather the routes of a piece where its first step stood', () => {
  const [mnk] = epicClassRows(['MNK'], {}, new Set())
  const groups = stepGroups(mnk.steps)
  assert.equal(groups[0].kind, 'choice')
  const first = groups[0]
  assert.ok(first.kind === 'choice')
  assert.equal(first.choice.of, 'Robe of the Lost Circle')
  assert.deepEqual(first.choice.routes.map((r) => [r.name, r.steps.length]), [['Kill Brother Zephyl or Brother Qwinn', 1], ['Robe sub-quest', 8]])
  assert.equal(groups.length, mnk.steps.length - 8, 'nine routed steps fold into one group')
  const [war] = epicClassRows(['WAR'], {}, new Set())
  const names = stepGroups(war.steps).map((g) => (g.kind === 'step' ? g.row.step.name : g.choice.of))
  assert.equal(names.indexOf('Ancient Sword Blade'), names.indexOf('Spiroc Wingblade') + 1)
})

test('every route belongs to a piece with at least two routes', () => {
  for (const p of EPIC_PLANS) {
    const routes = new Map<string, Set<string>>()
    for (const s of p.steps) if (s.route) routes.set(s.route.of, (routes.get(s.route.of) ?? new Set()).add(s.route.name))
    for (const [of, names] of routes) assert.ok(names.size >= 2, `${p.cls} ${of}`)
  }
})

test('no classes chosen lists every plan in table order', () => {
  assert.deepEqual(epicClassRows([], {}, new Set()).map((r) => r.plan.cls), EPIC_CLASSES)
})

test('the zone filter keeps only steps farmed there and drops classes with none', () => {
  const all = epicClassRows([], {}, new Set())
  const zones = epicZones(all)
  assert.ok(zones.includes('Permafrost Keep') && zones.includes('Lower Guk'))
  assert.deepEqual(zones, [...zones].sort((a, b) => a.localeCompare(b)))
  assert.equal(new Set(zones).size, zones.length)
  const guk = inZone(all, 'Lower Guk')
  assert.ok(guk.length > 0 && guk.length < all.length)
  for (const r of guk) for (const s of r.steps) assert.ok(s.step.zones.includes('Lower Guk'), s.id)
  assert.ok(guk.some((r) => r.plan.cls === 'MNK' && r.steps.some((s) => s.step.name === 'The Idol')))
  assert.deepEqual(inZone(all, null), all)
})

test('the item search keeps steps whose name contains it, any case, and drops classes with none', () => {
  const all = epicClassRows([], {}, new Set())
  const idol = withItem(all, '  the IDOL ')
  assert.ok(idol.length > 0 && idol.length < all.length)
  for (const r of idol) for (const s of r.steps) assert.ok(s.step.name.toLowerCase().includes('the idol'), s.id)
  assert.ok(idol.some((r) => r.plan.cls === 'MNK'))
  assert.deepEqual(withItem(all, ' '), all)
  assert.deepEqual(withItem(all, 'no such item anywhere'), [])
})

test('the current zone keeps its pieces, folding the raw log name onto the table', () => {
  const all = epicClassRows([], {}, new Set())
  const caverns = inCurrentZone(all, 'The Permafrost Caverns - Solo 2', false)
  assert.ok(caverns.some((r) => r.plan.cls === 'WAR' && r.steps.some((s) => s.step.name === 'Heart of Frost')))
  for (const r of caverns) for (const s of r.steps) assert.ok(s.step.zones.includes('Permafrost Keep'), s.id)
  const guk = inCurrentZone(all, 'The Ruins of Old Guk 3 (Awakened)', false)
  assert.ok(guk.some((r) => r.plan.cls === 'MNK' && r.steps.some((s) => s.step.name === 'The Idol')), 'route steps stay')
  const done = epicClassRows(['WAR'], {}, new Set(['WAR:heart of frost']))
  const frost = (rows: EpicClassRow[]): boolean => rows.some((r) => r.steps.some((s) => s.step.name === 'Heart of Frost'))
  assert.ok(frost(inCurrentZone(done, 'Permafrost Keep', false)), 'done steps stay by default')
  assert.ok(!frost(inCurrentZone(done, 'Permafrost Keep', true)), 'done steps go when hidden')
  assert.deepEqual(inCurrentZone(all, undefined, false), [])
  assert.deepEqual(inCurrentZone(all, 'Nowhere Known', false), [])
})
