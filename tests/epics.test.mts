// The epic pre-farm table (shared/epics.ts) against the wiki catalog, and the progress rules the
// Epics tab and overlay share.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import itemsJson from '../src/main/data/items.json' with { type: 'json' }
import { EPIC_CLASSES, EPIC_PLANS, stepEra, stepId, type EpicStep } from '../src/shared/epics'
import { zoneEra } from '../src/shared/planner/era'
import { epicClassRows, epicZones, inZone, stillToFarm } from '../src/renderer/src/features/epics/epicProgress'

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

test('optional and Kunark steps neither count toward progress nor appear as still to farm', () => {
  const [mnk] = epicClassRows(['MNK'], {}, new Set())
  const left = stillToFarm(mnk).map((r) => r.step.name)
  assert.equal(mnk.countedTotal, left.length)
  assert.ok(left.includes('Charred Scale'))
  assert.ok(!left.includes('The Idol'), 'optional')
  assert.ok(!left.includes('Immortals'), 'Skyfire is Kunark')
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
