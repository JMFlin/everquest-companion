// epicProgress.ts — the epic pre-farm table joined with what you hold.
//
// A step is done when you tick it, or when the loot log counts as many as it needs. Optional steps
// and Kunark steps never count against a class's progress: one is a route you may skip, the other
// cannot be farmed yet. Pure, so the Epics tab and overlay draw the same numbers; value
// imports are relative for the node test.

import type { ClassAbbr } from '../../../../shared/classCombo'
import { EPIC_PLANS, stepCountable, stepId, type EpicPlan, type EpicStep } from '../../../../shared/epics'
import { itemCountKey } from '../../lib/itemName'

export interface EpicStepRow {
  id: string
  step: EpicStep
  need: number
  /** loot-log count; null when the log cannot see this step */
  held: number | null
  ticked: boolean
  done: boolean
}

export interface EpicClassRow {
  plan: EpicPlan
  steps: EpicStepRow[]
  /** done steps among those that count */
  doneCount: number
  /** steps that count: farmable now and not optional */
  countedTotal: number
}

function stepRow(cls: ClassAbbr, step: EpicStep, held: Readonly<Record<string, number>>, ticked: ReadonlySet<string>): EpicStepRow {
  const id = stepId(cls, step)
  const need = step.need ?? 1
  const count = stepCountable(step) ? (held[itemCountKey(step.name)] ?? 0) : null
  const isTicked = ticked.has(id)
  return { id, step, need, held: count, ticked: isTicked, done: isTicked || (count !== null && count >= need) }
}

function counts(step: EpicStep): boolean {
  return step.optional !== true && (step.era ?? 'classic') === 'classic'
}

/** Every plan for `classes` (all plans when empty), in table order. */
export function epicClassRows(
  classes: readonly ClassAbbr[],
  held: Readonly<Record<string, number>>,
  ticked: ReadonlySet<string>
): EpicClassRow[] {
  const out: EpicClassRow[] = []
  for (const plan of EPIC_PLANS) {
    if (classes.length > 0 && !classes.includes(plan.cls)) continue
    const steps = plan.steps.map((s) => stepRow(plan.cls, s, held, ticked))
    const counted = steps.filter((r) => counts(r.step))
    out.push({ plan, steps, doneCount: counted.filter((r) => r.done).length, countedTotal: counted.length })
  }
  return out
}

/** What is left to farm now: not done, not optional, not Kunark. */
export function stillToFarm(row: EpicClassRow): EpicStepRow[] {
  return row.steps.filter((r) => !r.done && counts(r.step))
}
