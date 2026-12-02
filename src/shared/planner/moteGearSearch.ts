// planner/moteGearSearch.ts — which motes go onto a gear piece and onto each spare copy of it.
//
// The search behind planGear in motes.ts (see ALLOCATION there): a DP over the pool, the piece
// and every copy, currency by currency, exact while it stays under KEEP states per step.

import { GEAR_CURRENCIES, MAX_XP, MOTES, UPGRADE_CURRENCIES, condensesInto, cumXp, mergeXp, startXp, stateAt } from './moteXp'
import type { GearSelection } from './motes'

type Op =
  | { kind: 'apply'; mote: number; count: number }
  /** Motes onto one spare copy that was at `xp` when the tier started. */
  | { kind: 'level'; mote: number; xp: number; itemXp: number; count: number }
  | { kind: 'merge'; tier: number; count: number }

interface DpNode {
  value: number
  /** Σ count × spellXp² of the motes spent: at equal value, spend lower tiers and keep higher ones. */
  tierCost: number
  /** Spare-copy XP merged so far (the last tie-break: keep copies when motes do the same job). */
  spareXp: number
  /** The operation that led here; null at the start. */
  from: { prev: DpNode; op: Op } | null
}

/** Strictly better on (value, tier cost, spare XP), in that order. */
function cheaper(a: DpNode, b: DpNode): boolean {
  if (a.value !== b.value) return a.value < b.value
  if (a.tierCost !== b.tierCost) return a.tierCost < b.tierCost
  return a.spareXp < b.spareXp
}

type Cost = Pick<DpNode, 'value' | 'tierCost' | 'spareXp'>

function extend(node: DpNode, op: Op, cost: Cost): DpNode {
  return {
    value: node.value + cost.value,
    tierCost: node.tierCost + cost.tierCost,
    spareXp: node.spareXp + cost.spareXp,
    from: { prev: node, op }
  }
}

/** The cost of applying `count` of tier `mote`. */
function spent(mote: number, count: number): Cost {
  const { spellXp } = UPGRADE_CURRENCIES[mote]
  return { value: count * spellXp, tierCost: count * spellXp ** 2, spareXp: 0 }
}

/** How many motes of `itemXp` an item can still take from `xp`: none once at `stop`, never past `limit`. */
function room(xp: number, stop: number, limit: number, itemXp: number): number {
  return xp >= stop ? 0 : Math.min(Math.ceil((stop - xp) / itemXp), Math.floor((limit - xp) / itemXp))
}

/**
 * A DP state. Spare XPs are sorted at each tier's start (copies at the same XP are
 * interchangeable) and take the tier in that order. `prevStart`/`prevUsed` are the previous
 * copy's XP at the tier's start and the motes it took: a copy that starts level with the one
 * before it takes no more than it did, which drops the reorderings of the same assignment.
 */
interface Entry {
  pool: number
  carry: number
  piece: number
  spares: number[]
  prevStart: number
  prevUsed: number
  node: DpNode
}

/**
 * Adds `entry` to its state unless one already there has at least its pool and costs no more;
 * drops the ones it beats the same way. A bigger pool is never worse: what a tier leaves only
 * condenses, and an unused mote costs nothing.
 */
function keepBetter(layer: Map<string, Entry[]>, entry: Entry): void {
  const key = `${entry.piece}|${entry.spares.join(',')}|${entry.prevStart}|${entry.prevUsed}|${entry.carry}`
  const front = layer.get(key) ?? []
  if (front.some((e) => e.pool >= entry.pool && !cheaper(entry.node, e.node))) return
  layer.set(key, [...front.filter((e) => !(entry.pool >= e.pool && !cheaper(e.node, entry.node))), entry])
}

/**
 * States kept after each step. Every exhaustive-search test runs below it, where the DP is exact;
 * past it (several copies and a deep pool) the states holding the most XP survive.
 */
const KEEP = 300

/** How many units of currency `i` one item can ever take: its cap window, or the 1023 horizon. */
function applications(i: number): number {
  const m = UPGRADE_CURRENCIES[i]
  return Math.min(Math.ceil(cumXp(m.itemCap + 1) / m.itemXp), Math.floor(MAX_XP / m.itemXp))
}

/**
 * Per currency: how many held units can ever be used, and how many pairs condensing into the
 * next grade of its family can. `items` items take a currency at most `items × applications`
 * times. An optimum spends held units before condensed ones, so grade n+1 draws at most
 * max(0, useful(n+1) - held(n+1)) pairs from grade n. Clamping to these bounds changes no optimum.
 */
function usefulBounds(counts: number[], condense: boolean, items: number): { held: number[]; pairs: number[] } {
  const useful: number[] = UPGRADE_CURRENCIES.map(() => 0)
  const pairs: number[] = UPGRADE_CURRENCIES.map(() => 0)
  for (let i = UPGRADE_CURRENCIES.length - 1; i >= 0; i--) {
    const into = condensesInto(i)
    pairs[i] = condense && into !== null ? Math.max(0, useful[into] - counts[into]) : 0
    useful[i] = items * applications(i) + 2 * pairs[i]
  }
  return { held: counts.map((c, i) => Math.min(c, useful[i])), pairs }
}

/** The fewest condenses that cover applying `used` per currency out of `counts`, top grade down. */
export function fewestPairs(counts: number[], used: number[]): number[] {
  const pairs: number[] = UPGRADE_CURRENCIES.map(() => 0)
  for (let i = UPGRADE_CURRENCIES.length - 1; i >= 0; i--) {
    const into = condensesInto(i)
    if (into !== null) pairs[i] = Math.max(0, used[into] + 2 * pairs[into] - counts[into])
  }
  return pairs
}

/**
 * Ends stage `stage`: what it leaves condenses into its family's next grade and waits in `carry`,
 * while the other family's condensed units become the next stage's pool (the stages alternate
 * mote, fragment, mote, ...).
 */
function advanceCurrency(e: Entry, stage: number, pairs: readonly number[]): Entry {
  const condensed = Math.min(Math.floor(e.pool / 2), pairs[GEAR_CURRENCIES[stage].index])
  return {
    ...e,
    pool: e.carry,
    carry: condensed,
    spares: [...e.spares].sort((a, b) => a - b),
    prevStart: -1,
    prevUsed: 0
  }
}

export interface GearDp {
  /** Motes applied per tier to the piece, and to each spare copy (by index into the selection's spares). */
  piece: number[]
  spare: number[][]
  /** Indices of the spare copies merged. */
  merged: number[]
}

type Bounds = ReturnType<typeof usefulBounds>

interface Offer {
  xp: number
  cost: number
  units: number
}

/** Least fractional value that covers `gap` XP from `offers`, cheapest value per XP first. */
function fill(offers: Offer[], gap: number): number {
  let value = 0
  let rest = gap
  for (const o of offers.sort((x, y) => x.cost / x.xp - y.cost / y.xp)) {
    if (rest <= 0) break
    const xp = Math.min(rest, o.units * o.xp)
    value += (xp / o.xp) * o.cost
    rest -= xp
  }
  return value
}

/** XP the state already holds: the piece plus every copy merged at its whole tier, capped at the target. */
function realized(e: Entry, target: number): number {
  return Math.min(target, e.piece + e.spares.reduce((n, xp) => n + mergeXp(stateAt(xp).full), 0))
}

/**
 * Optimistic [reach, value] from `e` at stage `at.t` once slots before `at.slot` (0 the piece, k
 * the k-th copy) have taken it; `at.fresh`: before that stage starts. A copy at XP x merges for
 * at most x + 1, every unit still available pours in up to the room the items have now, and the
 * value is the cheapest fractional fill of what is still missing.
 */
function outlook(e: Entry, at: { t: number; slot: number; fresh: boolean }, b: Bounds, target: number): [number, number] {
  const { t, slot, fresh } = at
  const have = e.piece + e.spares.reduce((n, xp) => n + xp + 1, 0)
  const offers: Offer[] = []
  let reach = have
  for (let u = t; u < GEAR_CURRENCIES.length && reach < target; u++) {
    const m = GEAR_CURRENCIES[u]
    const capLimit = cumXp(m.itemCap + 1)
    const now = u === t && !fresh
    const into = m.index % MOTES.length > 0 ? b.pairs[m.index - 1] : 0
    const own = now ? e.pool : b.held[m.index] + into + (u === t ? e.pool : 0)
    let fits = !now || slot === 0 ? room(e.piece, Math.min(capLimit, target), MAX_XP, m.itemXp) : 0
    for (let k = now ? Math.max(0, slot - 1) : 0; k < e.spares.length; k++) fits += room(e.spares[k], capLimit, MAX_XP - 1, m.itemXp)
    const units = Math.min(own, fits)
    if (units === 0) continue
    offers.push({ xp: m.itemXp, cost: m.spellXp, units })
    reach += units * m.itemXp
  }
  const reached = Math.min(reach, target)
  return [reached, e.node.value + fill(offers, reached - have)]
}

/**
 * The DP over (pool, the piece's XP, every spare copy's XP), currency by currency, the piece then
 * each copy taking it in turn. A copy stays below +10, which merges for nothing; every copy may
 * merge at the end. The piece takes no unit once at the target: that only adds value and
 * overshoot. Whatever a currency leaves condenses into its family's next grade: a condensed unit
 * nobody applies costs nothing, and planGear keeps only the condenses the applied units need.
 * Pools are clamped to what the rest of the currency's slots can take. Past KEEP states a step
 * keeps those holding the most XP already (whole tiers only, for copies), then those with the
 * best outlook.
 */
export function gearDp(counts: number[], sel: GearSelection, spares: readonly number[]): GearDp {
  const target = cumXp(sel.to)
  const b = usefulBounds(counts, sel.condense ?? false, 1 + spares.length)
  const prune = (layer: Map<string, Entry[]>, t: number, slot: number, fresh = false): Map<string, Entry[]> => {
    const all = [...layer.values()].flat()
    if (all.length <= KEEP) return layer
    const scored = all.map((e) => ({ e, now: realized(e, target), p: outlook(e, { t, slot, fresh }, b, target) }))
    scored.sort((x, y) => y.now - x.now || y.p[0] - x.p[0] || x.p[1] - y.p[1])
    const kept = new Map<string, Entry[]>()
    for (const { e } of scored.slice(0, KEEP)) keepBetter(kept, e)
    return kept
  }

  let layer = new Map<string, Entry[]>()
  const start = { value: 0, tierCost: 0, spareXp: 0, from: null }
  const sorted = spares.map(cumXp).sort((x, y) => x - y)
  keepBetter(layer, {
    pool: 0,
    carry: 0,
    piece: startXp(sel),
    spares: sorted,
    prevStart: -1,
    prevUsed: 0,
    node: start
  })
  GEAR_CURRENCIES.forEach((mote, stage) => {
    const i = mote.index
    const capLimit = cumXp(mote.itemCap + 1)
    const condensing = 2 * b.pairs[i]
    const spareRoom = (xp: number): number => room(xp, capLimit, MAX_XP - 1, mote.itemXp)
    let next = new Map<string, Entry[]>()
    for (const e of [...layer.values()].flat()) {
      const later = e.spares.reduce((n, xp) => n + spareRoom(xp), condensing)
      const pool = e.pool + b.held[i]
      for (let u = 0; u <= Math.min(pool, room(e.piece, Math.min(capLimit, target), MAX_XP, mote.itemXp)); u++) {
        const op: Op = { kind: 'apply', mote: i, count: u }
        const node = u === 0 ? e.node : extend(e.node, op, spent(i, u))
        keepBetter(next, {
          ...e,
          pool: Math.min(pool - u, later),
          piece: e.piece + u * mote.itemXp,
          node
        })
      }
    }
    layer = prune(next, stage, 1)
    for (let k = 0; k < spares.length; k++) {
      next = new Map()
      for (const e of [...layer.values()].flat()) {
        const xp = e.spares[k]
        const later = e.spares.slice(k + 1).reduce((n, x) => n + spareRoom(x), condensing)
        const twin = xp === e.prevStart ? e.prevUsed : Infinity
        for (let u = 0; u <= Math.min(e.pool, spareRoom(xp), twin); u++) {
          const op: Op = { kind: 'level', mote: i, xp, itemXp: mote.itemXp, count: u }
          const levelled = [...e.spares]
          levelled[k] = xp + u * mote.itemXp
          const node = u === 0 ? e.node : extend(e.node, op, spent(i, u))
          keepBetter(next, {
            pool: Math.min(e.pool - u, later),
            carry: e.carry,
            piece: e.piece,
            spares: levelled,
            prevStart: xp,
            prevUsed: u,
            node
          })
        }
      }
      layer = prune(next, stage, k + 2)
    }
    next = new Map()
    for (const e of [...layer.values()].flat()) {
      keepBetter(next, advanceCurrency(e, stage, b.pairs))
    }
    layer = prune(next, stage + 1, 0, true)
  })

  return assign(cheapestMerge([...layer.values()].flat(), target), spares)
}

/**
 * After the last currency the pool is spent. Each copy then merges in for its tier's XP or
 * stays a copy; merging any earlier would only raise the piece past caps. Returns the best end.
 */
function cheapestMerge(entries: Entry[], target: number): DpNode {
  const final = new Map<number, DpNode>()
  for (const e of entries) {
    const byTier = new Map<number, number>()
    for (const xp of e.spares) {
      const t = stateAt(xp).full
      byTier.set(t, (byTier.get(t) ?? 0) + 1)
    }
    const tiers = [...byTier]
    const visit = (g: number, piece: number, node: DpNode): void => {
      if (g === tiers.length) {
        const prev = final.get(piece)
        if (!prev || cheaper(node, prev)) final.set(piece, node)
        return
      }
      const [tier, copies] = tiers[g]
      for (let n = 0; n <= copies && piece + n * mergeXp(tier) <= MAX_XP; n++) {
        const gain = n * mergeXp(tier)
        visit(
          g + 1,
          piece + gain,
          n === 0 ? node : extend(node, { kind: 'merge', tier, count: n }, { value: 0, tierCost: 0, spareXp: gain })
        )
      }
    }
    visit(0, e.piece, e.node)
  }
  return [...final].reduce((a, b) => {
    const better =
      Math.min(b[0], target) - Math.min(a[0], target) ||
      a[1].value - b[1].value ||
      Math.max(0, a[0] - target) - Math.max(0, b[0] - target) ||
      a[1].tierCost - b[1].tierCost ||
      a[1].spareXp - b[1].spareXp
    return better > 0 ? b : a
  })[1]
}

/** The per-copy plan the DP's path from the start to `best` describes. */
function assign(best: DpNode, spares: readonly number[]): GearDp {
  const ops: Op[] = []
  for (let n = best; n.from; n = n.from.prev) ops.unshift(n.from.op)
  // Replay to hand each levelling to a concrete copy: one at that XP when the tier started and not
  // yet given this tier. Merges take the levelled copies of a tier first.
  const dp: GearDp = {
    piece: UPGRADE_CURRENCIES.map(() => 0),
    spare: spares.map(() => UPGRADE_CURRENCIES.map(() => 0)),
    merged: []
  }
  const xp = spares.map(cumXp)
  let tier = -1
  let tierStart: number[] = []
  const given = new Set<number>()
  for (const op of ops) {
    if (op.kind === 'merge') {
      const levelled = (j: number): boolean => dp.spare[j].some((n) => n > 0)
      const pick = spares
        .map((_, j) => j)
        .filter((j) => stateAt(xp[j]).full === op.tier && !dp.merged.includes(j))
        .sort((a, b) => Number(levelled(b)) - Number(levelled(a)) || a - b)
      dp.merged.push(...pick.slice(0, op.count))
      continue
    }
    if (op.mote !== tier) {
      tier = op.mote
      tierStart = [...xp]
      given.clear()
    }
    if (op.kind === 'apply') {
      dp.piece[op.mote] = op.count
      continue
    }
    const j = spares.findIndex((_, c) => tierStart[c] === op.xp && !given.has(c))
    given.add(j)
    dp.spare[j][op.mote] = op.count
    xp[j] += op.count * op.itemXp
  }
  return dp
}
