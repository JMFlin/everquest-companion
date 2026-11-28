// Writes src/shared/epicSteps.json from the cached wiki epic pages (see scripts/epicSteps.mts).
// Run: npx tsx scripts/gen-epic-steps.mts
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { epicQuestSteps } from './epicSteps.mjs'

const out = join(import.meta.dirname, '..', 'src', 'shared', 'epicSteps.json')
writeFileSync(out, `${JSON.stringify(epicQuestSteps(), null, 2)}\n`)
console.log(`wrote ${out}`)
