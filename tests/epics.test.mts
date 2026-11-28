// The epic pre-farm table (shared/epics.ts) against the wiki catalog, and the progress rules the
// Epics tab and overlay share.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import itemsJson from '../src/main/data/items.json' with { type: 'json' }
import { EPIC_CLASSES, EPIC_PLANS, stepId, type EpicStep } from '../src/shared/epics'
import { eraFromTag } from '../src/shared/planner/era'
import { epicClassRows, stillToFarm } from '../src/renderer/src/features/epics/epicProgress'

const catalog = itemsJson.items as Record<string, { eraTag?: string } | undefined>

/** Items the epic needs that the wiki catalog has no page for. */
const NOT_IN_CATALOG = new Set(['broom', 'inte akera'])

const items: EpicStep[] = EPIC_PLANS.flatMap((p) => p.steps).filter((s) => s.kind !== 'task')

test('every item is spelled as the wiki catalog spells it', () => {
  const missing = items.map((s) => s.name.toLowerCase()).filter((n) => !NOT_IN_CATALOG.has(n) && catalog[n] === undefined)
  assert.deepEqual(missing, [])
})

test('the era is the expansion the wiki tags the item with, untagged reading Classic', () => {
  const drift = items
    .filter((s) => catalog[s.name.toLowerCase()] !== undefined)
    .filter((s) => {
      const tag = catalog[s.name.toLowerCase()]?.eraTag
      const wiki = tag === undefined ? 'classic' : (eraFromTag(tag) ?? 'classic')
      return wiki !== (s.era ?? 'classic')
    })
    .map((s) => s.name)
  assert.deepEqual(drift, [])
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
  assert.deepEqual(done, ['Diamond', 'Jacinth', 'Red Dragon Scales'])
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
  assert.equal(mnk.countedTotal, 1)
  assert.deepEqual(stillToFarm(mnk).map((r) => r.step.name), ['Robe of the Lost Circle'])
})

test('no classes chosen lists every plan in table order', () => {
  assert.deepEqual(epicClassRows([], {}, new Set()).map((r) => r.plan.cls), EPIC_CLASSES)
})
