// epicProgress.ts — the epic pre-farm table joined with what you hold.
//
// A step is done when you tick it, or when the held counts reach what it needs. Optional steps
// and Kunark steps never count against a class's progress: one is a route you may skip, the other
// cannot be farmed yet. A piece with alternative routes counts once, done when any route is. The full quest (the wiki checklist) rides beside it: a quest step is done
// when ticked, or for a "loot X" step when you hold an X. Pure, so the Epics tab and overlay draw the same numbers; value
// imports are relative for the node test.

import type { ClassAbbr } from '../../../../shared/classCombo'
import { EPIC_PLANS, stepCountable, stepEra, stepId, type EpicEra, type EpicPlan, type EpicQuestStep, type EpicQuestSteps, type EpicRoute, type EpicStep } from '../../../../shared/epics'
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
  /** on a route another route to the same piece has already finished, so nothing left to get */
  skipped: boolean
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
  /** steps that count: farmable now and not optional, a piece with routes counting once */
  countedTotal: number
}

function stepRow(cls: ClassAbbr, step: EpicStep, held: Readonly<Record<string, number>>, ticked: ReadonlySet<string>): EpicStepRow {
  const id = stepId(cls, step)
  const need = step.need ?? 1
  const count = stepCountable(step) ? (held[itemCountKey(step.name)] ?? 0) : null
  const isTicked = ticked.has(id)
  return { id, step, era: stepEra(step), need, held: count, ticked: isTicked, done: isTicked || (count !== null && count >= need), skipped: false }
}

const routeKey = (r: EpicRoute): string => `${r.of}
${r.name}`

/** Every route with all its steps done. */
function finishedRoutes(rows: readonly EpicStepRow[]): Set<string> {
  const all = new Set<string>()
  const open = new Set<string>()
  for (const r of rows) {
    if (r.step.route === undefined) continue
    all.add(routeKey(r.step.route))
    if (!r.done) open.add(routeKey(r.step.route))
  }
  return new Set([...all].filter((k) => !open.has(k)))
}

/** Marks the steps of routes made moot by a finished sibling route. */
function withSkips(rows: EpicStepRow[]): EpicStepRow[] {
  const finished = finishedRoutes(rows)
  const settled = new Set(rows.flatMap((r) => (r.step.route !== undefined && finished.has(routeKey(r.step.route)) ? [r.step.route.of] : [])))
  return rows.map((r) => {
    const route = r.step.route
    return route !== undefined && settled.has(route.of) && !finished.has(routeKey(route)) ? { ...r, skipped: true } : r
  })
}

/** Done and counted steps: plain steps that count, plus one per piece with a route farmable now. */
function progress(rows: readonly EpicStepRow[]): { doneCount: number; countedTotal: number } {
  const plain = rows.filter(counts)
  const finished = finishedRoutes(rows)
  const pieces = new Map<string, { farmable: boolean; done: boolean }>()
  for (const r of rows) {
    const route = r.step.route
    if (route === undefined) continue
    const key = routeKey(route)
    const piece = pieces.get(route.of) ?? { farmable: false, done: false }
    piece.farmable ||= rows.every((o) => o.step.route === undefined || routeKey(o.step.route) !== key || o.era === 'classic')
    piece.done ||= finished.has(key)
    pieces.set(route.of, piece)
  }
  const counted = [...pieces.values()].filter((p) => p.farmable)
  return {
    doneCount: plain.filter((r) => r.done).length + counted.filter((p) => p.done).length,
    countedTotal: plain.length + counted.length
  }
}

/** A piece with alternative routes, each route's steps in table order. */
export interface EpicChoice {
  of: string
  routes: { name: string; steps: EpicStepRow[] }[]
}

export type EpicStepGroup = { kind: 'step'; row: EpicStepRow } | { kind: 'choice'; choice: EpicChoice }

/** `rows` with every piece's routes gathered into one choice, placed where its first step was. */
export function stepGroups(rows: readonly EpicStepRow[]): EpicStepGroup[] {
  const out: EpicStepGroup[] = []
  const choices = new Map<string, EpicChoice>()
  for (const row of rows) {
    const route = row.step.route
    if (route === undefined) {
      out.push({ kind: 'step', row })
      continue
    }
    let choice = choices.get(route.of)
    if (choice === undefined) {
      choice = { of: route.of, routes: [] }
      choices.set(route.of, choice)
      out.push({ kind: 'choice', choice })
    }
    const named = choice.routes.find((r) => r.name === route.name)
    if (named === undefined) choice.routes.push({ name: route.name, steps: [row] })
    else named.steps.push(row)
  }
  return out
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
  return r.step.optional !== true && r.step.route === undefined && r.era === 'classic'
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
    const steps = withSkips(plan.steps.map((s) => stepRow(plan.cls, s, held, ticked)))
    out.push({ plan, steps, quest: questRows(plan.cls, held, ticked), ...progress(steps) })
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
 * Kunark ones too (standing there, you can get them), done and skipped ones only unless `hideDone`. `raw` is
 * `CharacterSnap.zone` as printed, instance and tier included; the zone table folds both sides,
 * so an unknown zone matches nothing. A class with none drops out.
 */
export function inCurrentZone(rows: readonly EpicClassRow[], raw: string | undefined, hideDone: boolean): EpicClassRow[] {
  const here = zoneEntryFor(raw)
  if (here === null) return []
  return rows
    .map((r) => ({ ...r, steps: r.steps.filter((s) => !(hideDone && (s.done || s.skipped)) && s.step.zones.some((z) => zoneEntryFor(z) === here)) }))
    .filter((r) => r.steps.length > 0)
}
