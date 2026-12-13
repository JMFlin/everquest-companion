// planner/motes.ts — which held motes to spend on a spell rank-up and a gear tier-up.
//
// Source for the catalog: eqlwiki.com/Mote_Guide. Rules below are owner-confirmed.
//
// RULES
// - Spell ranks and gear tiers run 0..10. Going r -> r+1 costs 2^r XP (`expToNextTier`, the one
//   home of that curve), so reaching r takes 2^r - 1 cumulative XP and 10 sits at 1023. XP past
//   1023 is impossible: no plan ever applies a mote that would push the total over it.
// - XP overflow carries into the next rank, for spells and gear alike.
// - Spells: any mote at any rank, worth `spellXp`.
// - Gear: a mote applies only while the item's CURRENT tier <= `itemCap`, worth `itemXp`.
// - Fragments share mote caps and give double spell XP; their gear XP is its own table (2, 3, 4,
//   6, 8, 11, 16, 22, 32, 45 by grade). An Infinite fragment (1024 spell XP) never fits a spell.
// - Gear merge: a spare copy of the same item at tier t merges in for 2^t XP (eqlwiki
//   Item_Upgrade_System, Gear Merge Experience: +0 -> 1 ... +9 -> 512), with no tier cap.
// - Condense: 2 of grade n -> 1 of grade n+1 in the same family (motes into motes, fragments into
//   fragments), producing at most Ascendant. Spell value is conserved by condensing (spellXp
//   doubles per grade); gear XP is lost or kept, never gained — condensing only ever helps gear
//   by raising the cap. Off unless the gear selection opts in.
// - Mote cap: `maxMote` (an index into MOTES) excludes both currency families above that grade; they
//   stay in `remaining`. Condensing may still build higher tiers out of the motes below it.
// - Currency choice: each section may use motes, fragments or both (`use`, default both). A
//   section never sees the families it excludes; they stay in the pool for the other section.
//
// ALLOCATION (one shared pool)
// 1. Gear first (`moteGearSearch.ts`). DP over (pool, the piece's XP, every spare copy's XP)
//    currency by currency, applying in ascending itemCap order on each item — a lower-cap mote is only harder
//    to place later, so this order never strands a mote another order could use. Spare copies
//    take motes before they merge (they open the low-cap windows again), then merge at the end,
//    where they have no cap to pass. Lexicographic objective: reach `to` (else most XP), then
//    least spell value consumed, then least overshoot, then lower tiers spent (Σ spellXp²), then
//    fewest condenses, then least spare-copy XP merged. Counts are first clamped to what can ever
//    be used (`usefulBounds`). Exact while each step stays under KEEP states; past that (several
//    copies and a deep pool) it keeps the states already holding the most XP.
// 2. Spell takes what remains: the least XP that reaches the goal without passing 1023, else the
//    most XP short of it. Spell XP values are powers of two, so a sum is reachable exactly when
//    largest-first greedy reaches it, and greedy uses the fewest units. Never condenses: that
//    keeps value and only removes ways to split it.

import type { ItemUpgradeState } from '../itemUpgrade'
import { ITEM_MAX_TIER, expToNextTier } from '../itemStats'
import { fewestPairs, gearDp } from './moteGearSearch'
import { GEAR_CURRENCIES, MAX_XP, MOTES, UPGRADE_CURRENCIES, SPARE_MAX_TIER, condensesInto, cumXp, mergeXp, startXp, stateAt, type UpgradeCurrencyName } from './moteXp'

export { MOTES, FRAGMENTS, UPGRADE_CURRENCIES, SPARE_MAX_TIER, mergeXp, type MoteName, type FragmentName, type UpgradeCurrencyName } from './moteXp'

export interface Selection {
  from: number
  to: number
  /** XP already banked toward `from + 1` (the in-game "x / y" x), 0 <= fraction < 2^from. */
  fraction?: number
  /** Which currency families the section may spend (default both). */
  use?: CurrencyUse
}

export type CurrencyUse = 'motes' | 'fragments' | 'both'

function allows(use: CurrencyUse, i: number): boolean {
  return i < MOTES.length ? use !== 'fragments' : use !== 'motes'
}

/** Runs `plan` over only the families `use` allows; the excluded ones stay in `counts`. */
function within<T>(counts: number[], use: CurrencyUse = 'both', plan: (usable: number[]) => T): T {
  const usable = counts.map((n, i) => (allows(use, i) ? n : 0))
  const result = plan(usable)
  usable.forEach((n, i) => {
    if (allows(use, i)) counts[i] = n
  })
  return result
}

/** The gear section's selection, plus the tiers of spare copies of the same item to merge. */
export interface GearSelection extends Selection {
  spares?: number[]
  /** Whether the plan may condense motes to unlock higher caps (default off). */
  condense?: boolean
}

export type Step =
  | { kind: 'condense'; mote: UpgradeCurrencyName; pairs: number; into: UpgradeCurrencyName }
  | { kind: 'apply'; mote: UpgradeCurrencyName; count: number; after: ItemUpgradeState }
  /** Motes onto spare copy `spare` (index into the gear selection's spares, at tier `from`) before it merges. */
  | {
      kind: 'level'
      spare: number
      from: number
      mote: UpgradeCurrencyName
      count: number
      after: ItemUpgradeState
    }
  | { kind: 'merge'; tier: number; count: number; after: ItemUpgradeState }

/** A plan's steps by the copy they act on; 'all' is a plan with no spare copies in it. */
export type StepGroup =
  | { kind: 'all' | 'condense' | 'main'; steps: Step[] }
  | { kind: 'spare'; spare: number; from: number; steps: Step[] }

export interface SectionPlan {
  from: number
  to: number
  steps: Step[]
  reached: ItemUpgradeState
  /** XP still missing to reach `to`; 0 when reached. */
  shortfallXp: number
  /** XP past `to`, carrying toward the next rank. */
  overshootXp: number
}

export interface MotePlan {
  spell?: SectionPlan
  gear?: SectionPlan
  remaining: Record<UpgradeCurrencyName, number>
}

function validateSelection(sel: Selection, label: string): void {
  const { from, to } = sel
  if (!Number.isInteger(from) || from < 0 || from > ITEM_MAX_TIER - 1) {
    throw new Error(`${label}.from must be an integer 0..${ITEM_MAX_TIER - 1}, got ${from}`)
  }
  if (!Number.isInteger(to) || to <= from || to > ITEM_MAX_TIER) {
    throw new Error(`${label}.to must be an integer ${from + 1}..${ITEM_MAX_TIER}, got ${to}`)
  }
  const fraction = sel.fraction ?? 0
  const step = expToNextTier(from) ?? 0
  if (!Number.isInteger(fraction) || fraction < 0 || fraction >= step) {
    throw new Error(`${label}.fraction must be an integer 0..${step - 1}, got ${fraction}`)
  }
}

function validateSpares(spares: readonly number[]): void {
  for (const t of spares) {
    if (!Number.isInteger(t) || t < 0 || t > SPARE_MAX_TIER) {
      throw new Error(`gear.spares tiers must be integers 0..${SPARE_MAX_TIER}, got ${t}`)
    }
  }
}

/** Applies `used` per currency out of `counts` (mutated), after the fewest condenses that cover it. */
function spend(steps: Step[], counts: number[], used: number[]): void {
  const pairs = fewestPairs(counts, used)
  UPGRADE_CURRENCIES.forEach((currency, i) => {
    const into = condensesInto(i)
    if (into === null || pairs[i] === 0) return
    steps.push({ kind: 'condense', mote: currency.name, pairs: pairs[i], into: UPGRADE_CURRENCIES[into].name })
    counts[i] -= 2 * pairs[i]
    counts[into] += pairs[i]
  })
  counts.forEach((_, i) => (counts[i] -= used[i]))
}

/** Spare `j`'s levelling steps from tier `from`; returns the tier it reaches. */
function levelSteps(steps: Step[], j: number, from: number, used: number[]): number {
  let xp = cumXp(from)
  GEAR_CURRENCIES.forEach((mote) => {
    const i = mote.index
    if (used[i] === 0) return
    xp += used[i] * mote.itemXp
    steps.push({
      kind: 'level',
      spare: j,
      from,
      mote: mote.name,
      count: used[i],
      after: stateAt(xp)
    })
  })
  return stateAt(xp).full
}

/** Gear plan over `counts` (mutated to what remains). */
function planGear(counts: number[], sel: GearSelection): SectionPlan {
  const spares = sel.spares ?? []
  const dp = gearDp(counts, sel, spares)
  const steps: Step[] = []
  spend(
    steps,
    counts,
    UPGRADE_CURRENCIES.map((_, i) => dp.spare.reduce((n, used) => n + used[i], dp.piece[i]))
  )
  const tiers = spares.map((t, j) => levelSteps(steps, j, t, dp.spare[j]))
  let xp = startXp(sel)
  GEAR_CURRENCIES.forEach((mote) => {
    const i = mote.index
    if (dp.piece[i] === 0) return
    xp += dp.piece[i] * mote.itemXp
    steps.push({
      kind: 'apply',
      mote: mote.name,
      count: dp.piece[i],
      after: stateAt(xp)
    })
  })
  const gains = dp.merged.map((j) => mergeXp(tiers[j]))
  for (const gain of [...new Set(gains)].sort((a, b) => a - b)) {
    const count = gains.filter((g) => g === gain).length
    xp += count * gain
    steps.push({
      kind: 'merge',
      tier: Math.log2(gain),
      count,
      after: stateAt(xp)
    })
  }
  return section(sel, steps, xp, cumXp(sel.to))
}

/** Units per currency that sum to exactly `xp` (largest first), or null when none do. */
function exactFill(counts: readonly number[], order: readonly number[], xp: number): number[] | null {
  const used = counts.map(() => 0)
  let rest = xp
  for (const i of [...order].reverse()) {
    used[i] = Math.min(counts[i], Math.floor(rest / UPGRADE_CURRENCIES[i].spellXp))
    rest -= used[i] * UPGRADE_CURRENCIES[i].spellXp
  }
  return rest === 0 ? used : null
}

/** Spell plan over `counts` (mutated to what remains). */
function planSpell(counts: number[], sel: Selection): SectionPlan {
  const start = startXp(sel)
  const target = cumXp(sel.to)
  const order = UPGRADE_CURRENCIES.map((_, i) => i).sort(
    (a, b) => UPGRADE_CURRENCIES[a].spellXp - UPGRADE_CURRENCIES[b].spellXp || a - b
  )
  // The least sum that reaches the goal, else the most that falls short; 0 always fills.
  let used: number[] = counts.map(() => 0)
  let gain = 0
  for (let xp = target - start; xp <= MAX_XP - start; xp++) {
    const fill = exactFill(counts, order, xp)
    if (fill) {
      used = fill
      gain = xp
      break
    }
  }
  for (let xp = target - start - 1; gain === 0 && xp > 0; xp--) {
    const fill = exactFill(counts, order, xp)
    if (fill) {
      used = fill
      gain = xp
    }
  }

  // Listed smallest first, like gear's (whose order the tier caps force); a spell's order is free.
  const steps: Step[] = []
  let running = start
  for (const i of order) {
    if (used[i] === 0) continue
    counts[i] -= used[i]
    running += used[i] * UPGRADE_CURRENCIES[i].spellXp
    steps.push({
      kind: 'apply',
      mote: UPGRADE_CURRENCIES[i].name,
      count: used[i],
      after: stateAt(running)
    })
  }
  return section(sel, steps, start + gain, target)
}

function section(sel: Selection, steps: Step[], xp: number, target: number): SectionPlan {
  return {
    from: sel.from,
    to: sel.to,
    steps,
    reached: stateAt(xp),
    shortfallXp: Math.max(0, target - xp),
    overshootXp: Math.max(0, xp - target)
  }
}

export function planMotes(
  held: Partial<Record<UpgradeCurrencyName, number>>,
  sel: { spell?: Selection; gear?: GearSelection },
  maxMote: number = MOTES.length - 1
): MotePlan {
  if (sel.spell) validateSelection(sel.spell, 'spell')
  if (sel.gear) {
    validateSelection(sel.gear, 'gear')
    validateSpares(sel.gear.spares ?? [])
  }
  if (!Number.isInteger(maxMote) || maxMote < 0 || maxMote >= MOTES.length) {
    throw new Error(`maxMote must be an integer 0..${MOTES.length - 1}, got ${maxMote}`)
  }
  const counts = UPGRADE_CURRENCIES.map((m) => (m.itemCap <= maxMote ? (held[m.name] ?? 0) : 0))
  const { gear: gearSel, spell: spellSel } = sel
  const gear = gearSel ? within(counts, gearSel.use, (c) => planGear(c, gearSel)) : undefined
  const spell = spellSel ? within(counts, spellSel.use, (c) => planSpell(c, spellSel)) : undefined
  const remaining = Object.fromEntries(
    UPGRADE_CURRENCIES.map((m, i) => [m.name, counts[i] + (m.itemCap > maxMote ? (held[m.name] ?? 0) : 0)])
  ) as Record<UpgradeCurrencyName, number>
  return { ...(spell ? { spell } : {}), ...(gear ? { gear } : {}), remaining }
}

/**
 * `steps` by the copy they act on, in the order to do them: condensing first, then each levelled
 * spare copy, then the main item (its own motes and every merge into it). A plan without spare
 * copies stays one 'all' group.
 */
export function stepGroups(steps: readonly Step[]): StepGroup[] {
  if (!steps.some((s) => s.kind === 'level' || s.kind === 'merge')) return [{ kind: 'all', steps: [...steps] }]
  const groups: StepGroup[] = []
  const condense = steps.filter((s) => s.kind === 'condense')
  if (condense.length > 0) groups.push({ kind: 'condense', steps: condense })
  const spares = new Map<number, Extract<StepGroup, { kind: 'spare' }>>()
  for (const s of steps) {
    if (s.kind !== 'level') continue
    const group = spares.get(s.spare) ?? { kind: 'spare', spare: s.spare, from: s.from, steps: [] }
    group.steps.push(s)
    spares.set(s.spare, group)
  }
  groups.push(...spares.values())
  groups.push({ kind: 'main', steps: steps.filter((s) => s.kind === 'apply' || s.kind === 'merge') })
  return groups
}
