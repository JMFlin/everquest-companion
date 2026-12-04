/**
 * Headless Electron integration test for THE EPICS TAB AND OVERLAY (src/shared/epics.ts).
 *
 * The table and progress rules are unit-tested (tests/epics.test.mts); this spec pins the chain a
 * real app has: the tab lists every class, a class chip narrows it, a loot line the harness plays
 * into the tailed log marks a drop done, the zone picker narrows the farm table to what drops there, the item search to the pieces it names,
 * an item the character's advanced loot filter sells is flagged red, and the overlay follows the
 * zone line the log prints, the tab's class choice and its ticks. The Items pane counts each class's pieces
 * and survives a trip to another tab, and an item only the inventory export holds counts as held,
 * the way the Sky tab reconciles.
 */
import { mkdirSync, writeFileSync } from 'fs'
import { basename, join } from 'path'
import type { ElectronApplication, Page } from 'playwright-core'
import { buildIfStale, check, countOf, dumpArtifacts, failures, reportRun, settleCount } from './appHarness.mjs'
import { mainWindow, overlayWindow } from './appWindow.mjs'
import { launchOnFixture, stageFixture, type FixtureLog } from './logFixture.mjs'
import { settle, settleGone } from './settle.mjs'

const ROWS = '[data-testid^="epics-class-row-"]'

async function answerNotice(page: Page): Promise<void> {
  const notice = '[data-testid="telemetry-notice"]'
  if ((await countOf(page, notice)) === 0) return
  await page.click('[data-testid="telemetry-notice-off"]')
  await settleGone(page, notice, { timeoutMs: 8_000 })
}

function doneAttr(page: Page, id: string): Promise<string | null> {
  return page.getAttribute(`[data-testid="epics-step-${id}"]`, 'data-done').catch(() => null)
}

/** Put Diamond on Sell in the tailed character's loot filter file, as the game would write it. */
function writeLootFilter(log: FixtureLog): void {
  const character = basename(log.logPath, '.txt').replace(/^eqlog_/, '')
  mkdirSync(join(log.installDir, 'userdata'), { recursive: true })
  writeFileSync(join(log.installDir, 'userdata', `LF_${character}.ini`), ['#ITEM_ID^FILTER_ID^ICON_ID^ITEM_NAME', '10037^4^509^Diamond', ''].join('\r\n'))
}

async function stepTab(page: Page, log: FixtureLog): Promise<void> {
  writeLootFilter(log)
  await page.click('[data-testid="nav-epics"]', { timeout: 60_000 })
  const all = await settleCount(page, ROWS, 14, { timeoutMs: 20_000 })
  check('with no class chosen the tab lists all fourteen epics', all === 14, `${String(all)} rows`)
  await page.click('[data-testid="epics-class-WAR"]')
  const one = await settleCount(page, ROWS, 1, { timeoutMs: 10_000 })
  check('a class chip narrows the list to that class', one === 1, `${String(one)} rows`)
  await page.click('[data-testid="epics-class-row-WAR"] .MuiAccordionSummary-root')
  const quest = await settleCount(page, '[data-testid^="epics-quest-WAR:q:"]', 10, { timeoutMs: 10_000 })
  check('the expanded class lists its full quest steps', quest >= 10, `${String(quest)} steps`)
  const caption = (await page.textContent('[data-testid="epics-quest-count-WAR"]')) ?? ''
  check('the summary counts quest steps', /^\d+\/\d+ steps done$/.test(caption), caption)
  const frost = (await page.textContent('[data-testid="epics-step-WAR:heart of frost"]')) ?? ''
  check('a row names the zone it drops in', frost.includes('Permafrost Keep'), frost.slice(0, 120))
  const choice = (await page.textContent('[data-testid="epics-choice-ancient sword blade"]')) ?? ''
  check('a piece with two routes gets one heading', choice.includes('pick one route'), choice)
  const routes = await countOf(page, '[data-testid^="epics-route-ancient sword blade-"]')
  check('each route is listed under it', routes === 2, String(routes))
  await page.click('[data-testid="epics-step-WAR:ancient sword blade"] input[type="checkbox"]')
  const skipped = await settle(
    () => page.getAttribute('[data-testid="epics-step-WAR:rebreather"]', 'data-skipped'),
    (v) => v === 'true',
    { timeoutMs: 10_000 }
  )
  check('ticking one route marks the other route skipped', skipped === 'true', String(skipped))
  await page.click('[data-testid="epics-step-WAR:ancient sword blade"] input[type="checkbox"]')
  check('Diamond starts not done', (await doneAttr(page, 'WAR:diamond')) === 'false')
  const filtered = await settle(
    () => page.getAttribute('[data-testid="epics-step-WAR:diamond"]', 'data-loot-filter').catch(() => null),
    (v) => v === 'sell',
    { timeoutMs: 10_000 }
  )
  check('an item the loot filter sells is flagged', filtered === 'sell', String(filtered))
  log.append("--You have looted a Diamond from a goblin warlock's corpse.--")
  const done = await settle(() => doneAttr(page, 'WAR:diamond'), (v) => v === 'true', { timeoutMs: 20_000 })
  check('a looted Diamond marks the step done', done === 'true', String(done))
}

/** Write an `/outputfile inventory` dump holding a Hand of the Maestro, which the log never looted. */
async function stepInventory(page: Page, log: FixtureLog): Promise<void> {
  check('Hand of the Maestro starts not done', (await doneAttr(page, 'WAR:hand of the maestro')) === 'false')
  const character = basename(log.logPath, '.txt').replace(/^eqlog_/, '')
  const rows = ['Location', 'Name', 'ID', 'Count', 'Slots'].join('\t') + '\r\n' + ['General1', 'Hand of the Maestro', '0', '1', '0'].join('\t') + '\r\n'
  writeFileSync(join(log.installDir, `${character}-Inventory.txt`), rows)
  const done = await settle(() => doneAttr(page, 'WAR:hand of the maestro'), (v) => v === 'true', { timeoutMs: 20_000 })
  check('a Hand of the Maestro only the inventory export holds marks the step done', done === 'true', String(done))
}

async function stepZone(page: Page): Promise<void> {
  await page.click('[data-testid="epics-class-picker"] >> text=All classes')
  await settleCount(page, ROWS, 14, { timeoutMs: 10_000 })
  await page.fill('[data-testid="epics-zone-picker"] input', 'Permafrost Keep')
  await page.keyboard.press('Enter')
  const rows = await settle(() => countOf(page, ROWS), (n) => n < 14, { timeoutMs: 10_000 })
  check('a zone narrows the list to classes farming there', rows > 0 && rows < 14, `${String(rows)} rows`)
  check('a step from that zone stays', (await countOf(page, '[data-testid="epics-step-WAR:heart of frost"]')) === 1)
  check('a step from elsewhere is hidden', (await countOf(page, '[data-testid="epics-step-WAR:diamond"]')) === 0)
  await page.click('[data-testid="epics-zone-picker"] button[aria-label="Clear"]', { force: true })
  await settle(() => countOf(page, ROWS), (n) => n === 14, { timeoutMs: 10_000 })
  await page.fill('[data-testid="epics-item-search"]', 'heart of frost')
  const found = await settle(() => countOf(page, ROWS), (n) => n < 14, { timeoutMs: 10_000 })
  check('an item search narrows the list to classes needing it', found > 0 && found < 14, `${String(found)} rows`)
  check('the searched item stays', (await countOf(page, '[data-testid="epics-step-WAR:heart of frost"]')) === 1)
  check('other items are hidden', (await countOf(page, '[data-testid="epics-step-WAR:diamond"]')) === 0)
  await page.fill('[data-testid="epics-item-search"]', '')
  await settle(() => countOf(page, ROWS), (n) => n === 14, { timeoutMs: 10_000 })
  await page.click('[data-testid="epics-class-WAR"]')
  await settle(() => countOf(page, ROWS), (n) => n === 1, { timeoutMs: 10_000 })
}

async function stepOverlay(app: ElectronApplication, page: Page, log: FixtureLog): Promise<void> {
  await page.evaluate(() =>
    (window as unknown as { eq: { toggleOverlay: (k: string) => Promise<boolean> } }).eq.toggleOverlay('epics')
  )
  const overlay = await overlayWindow(app, 'epics', 20_000)
  if (overlay === null) {
    check('the epics overlay opens', false)
    return
  }
  const none = await settleCount(overlay, '[data-testid="epics-overlay-none-here"]', 1, { timeoutMs: 20_000 })
  check('in a zone with nothing for the epic the overlay says so', none === 1)
  log.append('You have entered The Permafrost Caverns - Solo 2.')
  const blocks = await settleCount(overlay, '[data-testid^="epics-overlay-class-"]', 1, { timeoutMs: 20_000 })
  check('a zone line shows the tab’s class farming there', blocks === 1 && (await countOf(overlay, '[data-testid="epics-overlay-class-WAR"]')) === 1)
  const frost = (await overlay.textContent('[data-testid="epics-overlay-step-WAR:heart of frost"]').catch(() => null)) ?? ''
  check('a piece dropping there is listed with who drops it', frost.includes('Heart of Frost') && frost.includes('Goblin wizards'), frost)
  check('a piece from elsewhere is not listed', (await countOf(overlay, '[data-testid="epics-overlay-step-WAR:diamond"]')) === 0)
  const title = (await overlay.textContent('body')) ?? ''
  check('the header names the zone', title.includes('Permafrost Keep'), title.slice(0, 80))
  await page.click('[data-testid="epics-step-WAR:heart of frost"] input[type="checkbox"]')
  const ticked = await settle(
    () => overlay.getAttribute('[data-testid="epics-overlay-step-WAR:heart of frost"]', 'data-done').catch(() => null),
    (v) => v === 'true',
    { timeoutMs: 10_000 }
  )
  check('ticking it in the tab shows it as had in the overlay', ticked === 'true', String(ticked))
  await page.click('[data-testid="epics-hide-done"]')
  const gone = await settle(
    () => countOf(overlay, '[data-testid="epics-overlay-step-WAR:heart of frost"]'),
    (n) => n === 0,
    { timeoutMs: 10_000 }
  )
  check('hiding what you have in the tab removes it from the overlay', gone === 0, String(gone))
  await page.click('[data-testid="epics-hide-done"]')
  await page.click('[data-testid="epics-class-picker"] >> text=All classes')
  const all = await settle(() => countOf(overlay, '[data-testid^="epics-overlay-class-"]'), (n) => n > 1, { timeoutMs: 10_000 })
  check('with no class chosen the overlay lists every class farming there', all > 1, `${String(all)} classes`)
  await page.click('[data-testid="epics-class-WAR"]')
  await settleCount(page, ROWS, 1, { timeoutMs: 10_000 })
}

async function stepItems(page: Page): Promise<void> {
  await page.click('[data-testid="epics-pane-items"]')
  await settleCount(page, '[data-testid="epics-items-WAR"]', 1, { timeoutMs: 10_000 })
  const have = (await page.textContent('[data-testid="epics-item-WAR:diamond"] td:nth-child(3)')) ?? ''
  check('the Items pane counts the looted Diamond', have === '1', have)
  const from = (await page.textContent('[data-testid="epics-item-source-WAR:heart of frost"]')) ?? ''
  check('the Items pane names who drops a piece', from.includes('Goblin wizards'), from)
  const zone = (await page.textContent('[data-testid="epics-item-zone-WAR:heart of frost"]')) ?? ''
  check('the Items pane names where a piece drops', zone === 'Permafrost Keep', zone)
  const caption = (await page.textContent('[data-testid="epics-items-count-WAR"]')) ?? ''
  check('the class card counts items held', /^\d+\/\d+ items$/.test(caption), caption)
  await page.click('[data-testid="nav-overview"]')
  await settleGone(page, '[data-testid="epics-view"]', { timeoutMs: 10_000 })
  await page.click('[data-testid="nav-epics"]')
  const kept = await settleCount(page, '[data-testid="epics-items"]', 1, { timeoutMs: 10_000 })
  check('the Items pane is still chosen after a tab switch', kept === 1, String(kept))
}

async function main(): Promise<void> {
  buildIfStale()
  const log = stageFixture('e2e-planner.log')
  const { app, close } = await launchOnFixture(log)
  let page: Page | null = null
  try {
    page = await mainWindow(app)
    const consoleErrors: string[] = []
    page.on('console', (m) => {
      if (m.type() === 'error') consoleErrors.push(m.text())
    })
    page.on('pageerror', (e) => consoleErrors.push(String(e)))
    await page.waitForSelector('[data-testid="nav-overview"]', { timeout: 60_000 })
    await answerNotice(page)
    await stepTab(page, log)
    await stepInventory(page, log)
    await stepZone(page)
    await stepOverlay(app, page, log)
    await stepItems(page)
    check('no renderer console errors', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | '))
    if (failures.length) await dumpArtifacts(page, 'epics-FAIL')
  } finally {
    await close()
  }
  reportRun()
}

main().catch((err: unknown) => {
  console.error('e2e: harness error —', err)
  process.exitCode = 1
})
