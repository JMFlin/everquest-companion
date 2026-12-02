// planner/moteXp.ts — the mote catalog and the XP curve the mote planner counts in.
//
// Source for the catalog: eqlwiki.com/Mote_Guide. The rules these encode are listed in motes.ts.

import type { ItemUpgradeState } from '../itemUpgrade'
import { ITEM_MAX_TIER, expToNextTier } from '../itemStats'
import type { Selection } from './motes'

export const MOTES = [
  {
    name: 'Mote of Infinitesimal Potential',
    itemXp: 1,
    itemCap: 0,
    spellXp: 1
  },
  { name: 'Mote of Minor Potential', itemXp: 1, itemCap: 1, spellXp: 2 },
  { name: 'Mote of Lesser Potential', itemXp: 2, itemCap: 2, spellXp: 4 },
  { name: 'Mote of Potential', itemXp: 4, itemCap: 3, spellXp: 8 },
  { name: 'Mote of Major Potential', itemXp: 5, itemCap: 4, spellXp: 16 },
  { name: 'Mote of Greater Potential', itemXp: 6, itemCap: 5, spellXp: 32 },
  { name: 'Mote of Superior Potential', itemXp: 7, itemCap: 6, spellXp: 64 },
  { name: 'Mote of Grand Potential', itemXp: 8, itemCap: 7, spellXp: 128 },
  { name: 'Mote of Ascendant Potential', itemXp: 9, itemCap: 8, spellXp: 256 },
  { name: 'Mote of Infinite Potential', itemXp: 10, itemCap: 9, spellXp: 512 }
] as const

export type MoteName = (typeof MOTES)[number]['name']
export type FragmentName = MoteName extends `Mote of ${infer Grade}` ? `Fragment of ${Grade}` : never
export type UpgradeCurrencyName = MoteName | FragmentName

/** Fragment item XP per grade (eqlwiki Mote_Guide, Fragments of Potential Tiers). */
const FRAGMENT_ITEM_XP = [2, 3, 4, 6, 8, 11, 16, 22, 32, 45] as const

export const FRAGMENTS = MOTES.map((m, i) => ({
  name: m.name.replace(/^Mote of /, 'Fragment of ') as FragmentName,
  itemXp: FRAGMENT_ITEM_XP[i],
  itemCap: m.itemCap,
  spellXp: m.spellXp * 2
}))

export const UPGRADE_CURRENCIES = [...MOTES, ...FRAGMENTS]

/** Every currency in the order gear applies them: by cap, each mote before its fragment. */
export const GEAR_CURRENCIES = MOTES.flatMap((m, i) => [
  { ...m, index: i },
  { ...FRAGMENTS[i], index: MOTES.length + i }
])

/** Highest grade (index into MOTES) condensing may produce: Ascendant, for motes and fragments alike. */
export const CONDENSE_MAX_INDEX = 8

/** The currency two of `i` condense into (same family, next grade), or null past Grand. */
export function condensesInto(i: number): number | null {
  return i % MOTES.length < CONDENSE_MAX_INDEX ? i + 1 : null
}

/** XP a spare copy at `tier` merges in for. */
export function mergeXp(tier: number): number {
  return 2 ** tier
}

/** Highest tier a spare copy can be for merging (the wiki lists no merge XP for +10). */
export const SPARE_MAX_TIER = ITEM_MAX_TIER - 1

/** Cumulative XP to reach `rank`. */
export function cumXp(rank: number): number {
  let total = 0
  for (let r = 0, step = expToNextTier(r); r < rank && step !== null; step = expToNextTier(++r)) total += step
  return total
}

export const MAX_XP = cumXp(ITEM_MAX_TIER)

export function stateAt(xp: number): ItemUpgradeState {
  let full = 0
  let rest = xp
  for (let step = expToNextTier(full); step !== null && rest >= step; step = expToNextTier(full)) {
    rest -= step
    full++
  }
  return { full, fraction: rest }
}

/** Cumulative XP of a selection's starting state. */
export function startXp(sel: Selection): number {
  return cumXp(sel.from) + (sel.fraction ?? 0)
}
