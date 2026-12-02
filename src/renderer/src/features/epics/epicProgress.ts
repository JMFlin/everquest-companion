// epicProgress.ts — the epic pre-farm table joined with what you hold.
//
// A step is done when you tick it, or when the held counts reach what it needs. Optional steps
// and Kunark steps never count against a class's progress: one is a route you may skip, the other
// cannot be farmed yet. The full quest (the wiki checklist) rides beside it: a quest step is done
// when ticked, or for a "loot X" step when you hold an X. Pure, so the Epics tab and overlay draw the same numbers; value
// imports are relative for the node test.

import type { ClassAbbr } from '../../../../shared/classCombo'
import { EPIC_PLANS, stepCountable, stepEra, stepId, type EpicEra, type EpicPlan, type EpicQuestStep, type EpicQuestSteps, type EpicStep } from '../../../../shared/epics'
import epicStepsJson from '../../../../shared/epicSteps.json'
import { zoneEntryFor } from '../../../../shared/zones'
import { itemCountKey } from '../../lib/itemName'

export interface EpicStepRow {
  id: string
  step: EpicStep
  /** where it can be farmed */
  era: EpicEra
  need: number
  /** held count; null when no count can see this step */
  held: number | null
  ticked: boolean
  done: boolean
}

export interface EpicQuestRow {
  id: string
  step: EpicQuestStep
  ticked: boolean
  done: boolean
}

export interface EpicClassRow {
  plan: EpicPlan
  steps: EpicStepRow[]
  /** every step of the full quest, in checklist order */
  quest: EpicQuestRow[]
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
  return { id, step, era: stepEra(step), need, held: count, ticked: isTicked, done: isTicked || (count !== null && count >= need) }
}

const QUEST_STEPS = epicStepsJson as EpicQuestSteps

/** Ticks key on the step's text; a text repeated within one quest gets its occurrence appended. */
function questRows(cls: ClassAbbr, held: Readonly<Record<string, number>>, ticked: ReadonlySet<string>): EpicQuestRow[] {
  const seen = new Map<string, number>()
  return (QUEST_STEPS[cls] ?? []).map((step) => {
    const base = `${cls}:q:${step.text.toLowerCase()}`
    const n = (seen.get(base) ?? 0) + 1
    seen.set(base, n)
    const id = n === 1 ? base : `${base}#${String(n)}`
    const isTicked = ticked.has(id)
    const looted = step.loot !== undefined && (held[itemCountKey(step.loot)] ?? 0) > 0
    return { id, step, ticked: isTicked, done: isTicked || looted }
  })
}

function counts(r: EpicStepRow): boolean {
  return r.step.optional !== true && r.era === 'classic'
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
    const counted = steps.filter(counts)
    out.push({ plan, steps, quest: questRows(plan.cls, held, ticked), doneCount: counted.filter((r) => r.done).length, countedTotal: counted.length })
  }
  return out
}

/** Every zone a farm step in `rows` names, sorted. */
export function epicZones(rows: readonly EpicClassRow[]): string[] {
  return [...new Set(rows.flatMap((r) => r.steps.flatMap((s) => s.step.zones)))].sort((a, b) => a.localeCompare(b))
}

/** `rows` narrowed to the farm steps found in `zone`; a class with none drops out. Null keeps everything. */
export function inZone(rows: readonly EpicClassRow[], zone: string | null): EpicClassRow[] {
  if (zone === null) return [...rows]
  return rows
    .map((r) => ({ ...r, steps: r.steps.filter((s) => s.step.zones.includes(zone)) }))
    .filter((r) => r.steps.length > 0)
}

/** `rows` narrowed to the farm steps whose name contains `query`, case-insensitive; a class with none drops out. Blank keeps everything. */
export function withItem(rows: readonly EpicClassRow[], query: string): EpicClassRow[] {
  const q = query.trim().toLowerCase()
  if (q === '') return [...rows]
  return rows
    .map((r) => ({ ...r, steps: r.steps.filter((s) => s.step.name.toLowerCase().includes(q)) }))
    .filter((r) => r.steps.length > 0)
}

/**
 * `rows` in the zone the log says you are in: farm steps whose zones include it, optional and
 * Kunark ones too (standing there, you can get them), done ones only unless `hideDone`. `raw` is
 * `CharacterSnap.zone` as printed, instance and tier included; the zone table folds both sides,
 * so an unknown zone matches nothing. A class with none drops out.
 */
export function inCurrentZone(rows: readonly EpicClassRow[], raw: string | undefined, hideDone: boolean): EpicClassRow[] {
  const here = zoneEntryFor(raw)
  if (here === null) return []
  return rows
    .map((r) => ({ ...r, steps: r.steps.filter((s) => !(hideDone && s.done) && s.step.zones.some((z) => zoneEntryFor(z) === here)) }))
    .filter((r) => r.steps.length > 0)
}
