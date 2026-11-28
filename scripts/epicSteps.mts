// epicSteps.mts — every step of each class epic, read out of the wiki quest pages this repo has
// already cached (scripts/sources/cache/quests). gen-epic-steps.mts writes the result to
// src/shared/epicSteps.json; tests/epicSteps.test.mts re-runs this and fails when the two differ.
//
// Each epic page carries a checklist section (named per page below) that ends at `{{End}}`, or for
// a page without one at its next walkthrough heading. Inside it a bullet is a step, its `*` / `:`
// prefix length its depth, and a heading or a bold-only line names the part that follows. A step
// is Kunark when it names a Kunark zone: a linked zone, a linked mob whose catalog zones are all
// Kunark, or a Kunark zone written out in its text.

import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { ClassAbbr } from '../src/shared/classCombo'
import type { EpicEra, EpicQuestStep, EpicQuestSteps } from '../src/shared/epics'
import { zoneEra } from '../src/shared/planner/era'
import { ZONES, zoneKey } from '../src/shared/zones'
import mobsJson from '../src/renderer/src/data/eqlegends/mobs.json' with { type: 'json' }

const CACHE = join(import.meta.dirname, 'sources', 'cache', 'quests')

/**
 * Each class epic's cached pages and the heading of each checklist section. A class with several
 * pages (the Paladin's three quests) names each, and that name heads its steps.
 */
const PAGES: readonly (readonly [ClassAbbr, number, string, string?])[] = [
  ['BRD', 15165, 'Checklist'],
  ['CLR', 15166, 'Checklist'],
  ['DRU', 15164, 'Checklist'],
  ['ENC', 15167, 'Checklist'],
  ['MAG', 15194, 'Checklist'],
  ['MNK', 15741, 'Short Walkthrough/Checklist'],
  ['NEC', 15171, 'Checklist'],
  ['PAL', 15206, 'Checklist', 'SoulFire'],
  ['PAL', 15209, 'Checklist', 'Fiery Avenger'],
  ['PAL', 15195, 'Checklist', 'Fiery Defender'],
  ['RNG', 15200, 'Checklist'],
  ['ROG', 15202, 'High-level Checklist'],
  ['SHD', 56658, 'Checklist'],
  ['SHM', 15208, 'Checklist'],
  ['WAR', 15168, 'Checklist'],
  // The revamped quest: the pre-revamp checklist below it is the old route.
  ['WIZ', 15214, 'Post-Revamp Checklist']
]

/** Where a checklist without an `{{End}}` stops. */
const SECTION_END = /^==\s*[^=].*(walkthrough|dialogue|resources|guides|references|related)/i

/** Short forms the wiki writes for Kunark zones whose catalog names are longer. */
const KUNARK_SHORT = ['Skyfire', 'Overthere', 'Karnor', 'Cabilis', 'Sebilis', 'Firiona']

const LINK = /\[\[([^\]|]+)(?:\|([^\]]*))?\]\]/g

const mobZones = new Map<string, readonly string[]>()
for (const m of mobsJson.mobs as { name: string; zones?: string[] }[]) mobZones.set(m.name.toLowerCase(), m.zones ?? [])

const kunarkWords: RegExp[] = [
  ...ZONES.filter((z) => z.era === 'kunark').flatMap((z) => [z.name, ...(z.aliases ?? [])].map(zoneKey)),
  ...KUNARK_SHORT.map((s) => s.toLowerCase())
].map((w) => new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\']/g, (c) => (c === "'" ? "['`’]" : `\\${c}`))}\\b`, 'i'))

function plain(wiki: string): string {
  return wiki
    // `[Name]]` is a link with its first bracket missing; `[[:Page]]` links without embedding it.
    .replace(/(^|[^[])\[([^\][]+)\]\]/g, '$1[[$2]]')
    .replace(LINK, (_m, target: string, label?: string) => (label ?? target).replace(/^:/, ''))
    .replace(/\{\{[^}]*\}\}/g, '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/'{2,}/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s*(?:-{2,}|[-–—]*[–—][-–—]*)\s*/g, ' - ')
    .replace(/\s+/g, ' ')
    .trim()
}

function linkedEra(target: string): EpicEra | null {
  const zone = zoneEra(target)
  if (zone === 'kunark') return 'kunark'
  const zones = mobZones.get(target.toLowerCase())
  if (zones && zones.length > 0 && zones.every((z) => zoneEra(z) === 'kunark')) return 'kunark'
  return null
}

function stepEra(raw: string, text: string): EpicEra {
  for (const m of raw.matchAll(LINK)) if (linkedEra(m[1].trim()) === 'kunark') return 'kunark'
  return kunarkWords.some((w) => w.test(text)) ? 'kunark' : 'classic'
}

function lootOf(raw: string): string | undefined {
  return /\bloot(?:s|ed)?\s+(?:the\s+|a\s+|an\s+|his\s+|her\s+)?\[\[([^\]|]+)/i.exec(raw)?.[1].trim()
}

/** The checklist lines of one page: from its heading to `{{End}}` or the next walkthrough heading. */
function section(page: string, heading: string): string[] {
  const lines = page.split(/\r?\n/)
  const start = lines.findIndex((l) => l.trim().replace(/^==\s*|\s*==$/g, '') === heading)
  if (start < 0) throw new Error(`no "${heading}" section`)
  const out: string[] = []
  for (const line of lines.slice(start + 1)) {
    if (/\{\{end\}\}/i.test(line) || SECTION_END.test(line.trim())) break
    out.push(line)
  }
  return out
}

/** One page's checklist as steps. */
export function parseChecklist(lines: readonly string[], title: string | null = null): EpicQuestStep[] {
  const steps: EpicQuestStep[] = []
  let part = title
  for (const line of lines) {
    const t = line.trim()
    const heading = /^=+\s*(.*?)\s*=+$/.exec(t)
    if (heading) {
      part = plain(heading[1]) || part
      continue
    }
    const bullet = /^([*:]+)\s*(.*)$/.exec(t)
    // An indented line that is all italics is an editor's aside (`: ''See also: ...''`), not a step.
    if (bullet && !(/^:+$/.test(bullet[1]) && /^''[^']/.test(bullet[2]) && /[^']''$/.test(bullet[2]))) {
      const text = plain(bullet[2])
      if (text === '') continue
      const step: EpicQuestStep = { part, depth: bullet[1].length - 1, text, era: stepEra(bullet[2], text) }
      const loot = lootOf(bullet[2])
      if (loot) step.loot = loot
      steps.push(step)
      continue
    }
    // A bold-only line names a part (`'''Orb of Frozen Water'''`).
    if (/^'''[^']+'''$/.test(t)) part = plain(t)
  }
  return steps
}

/** Every class epic's steps, read from the committed cache. */
export function epicQuestSteps(): EpicQuestSteps {
  const out: EpicQuestSteps = {}
  for (const [cls, id, heading, title] of PAGES) {
    const page = readFileSync(join(CACHE, `page-${String(id)}.wikitext`), 'utf8')
    out[cls] = [...(out[cls] ?? []), ...parseChecklist(section(page, heading), title ?? null)]
  }
  return out
}
