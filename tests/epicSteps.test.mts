// The full epic quests (src/shared/epicSteps.json) against the wiki pages they are read from, and
// how the Epics tab ticks them.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import committed from '../src/shared/epicSteps.json' with { type: 'json' }
import { epicQuestSteps } from '../scripts/epicSteps.mts'
import { EPIC_CLASSES } from '../src/shared/epics'
import { epicClassRows } from '../src/renderer/src/features/epics/epicProgress'

const steps = epicQuestSteps()

test('the committed steps are what the cached wiki pages say (run scripts/gen-epic-steps.mts)', () => {
  assert.deepEqual(committed, JSON.parse(JSON.stringify(steps)))
})

test('every class with a pre-farm plan has its quest steps', () => {
  for (const cls of EPIC_CLASSES) assert.ok((steps[cls]?.length ?? 0) > 5, cls)
})

test('a step naming a Kunark zone is Kunark, one naming only classic zones is Classic', () => {
  const clr = steps.CLR ?? []
  const era = (needle: string): string | undefined => clr.find((s) => s.text.includes(needle))?.era
  assert.equal(era('Omat Vastsea in Timorous Deep'), 'kunark')
  assert.equal(era('Overking Bathezid in Chardok'), 'kunark')
  assert.equal(era('Naxot Deepwater in Burning Woods'), 'kunark')
  assert.equal(era('Lord Bergurgle in Lake Rathetear'), 'classic')
  const mnk = steps.MNK ?? []
  assert.equal(mnk.find((s) => s.text.includes('named mob in Skyfire'))?.era, 'kunark')
})

test('step text is plain: no wiki markup and no em or en dashes', () => {
  const bad = Object.values(steps)
    .flat()
    .filter((s) => /\[\[|\]\]|\{\{|'''|[–—]/.test(s.text))
    .map((s) => s.text)
  assert.deepEqual(bad, [])
})

test('a "loot X" step is done once the log holds an X, any other step only when ticked', () => {
  const [clr] = epicClassRows(['CLR'], { "lord bergurgle's crown": 1 }, new Set())
  const crown = clr.quest.find((r) => r.step.loot === "Lord Bergurgle's Crown")
  assert.equal(crown?.done, true)
  const give = clr.quest.find((r) => r.step.text.startsWith("Give Lord Bergurgle's Crown"))
  assert.equal(give?.done, false)
  const [ticked] = epicClassRows(['CLR'], {}, new Set([give?.id ?? '']))
  assert.equal(ticked.quest.find((r) => r.id === give?.id)?.done, true)
})

test('quest step ids are unique within a class', () => {
  for (const row of epicClassRows([], {}, new Set())) {
    const ids = row.quest.map((r) => r.id)
    assert.equal(new Set(ids).size, ids.length, row.plan.cls)
  }
})

test('the Paladin carries SoulFire, then Fiery Avenger, then Fiery Defender', () => {
  const firsts: string[] = []
  for (const s of steps.PAL ?? []) if (s.part !== null && !firsts.includes(s.part)) firsts.push(s.part)
  const order = ['SoulFire', 'Fiery Avenger', 'Fiery Defender'].map((p) => firsts.indexOf(p))
  assert.ok(order.every((i) => i >= 0), firsts.join(', '))
  assert.deepEqual([...order].sort((a, b) => a - b), order)
})

test('an editor aside is not a step, and a link missing a bracket still reads as text', () => {
  const pal = (steps.PAL ?? []).map((s) => s.text)
  assert.ok(!pal.some((t) => t.startsWith('See also')))
  assert.ok(pal.some((t) => t.includes('give Dason Goldblade 500pp')))
})
