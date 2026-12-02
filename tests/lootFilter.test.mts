// The advanced loot filter file (shared/lootFilter.ts): line shape, action ids, refusal of the unknown.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { losesItem, parseLootFilter } from '../src/shared/lootFilter'

const FILE = [
  '#ITEM_ID^FILTER_ID^ICON_ID^ITEM_NAME',
  '10014^1^943^Gargoyle Eye',
  '148594^2^10306^Mote of Major Potential',
  '177854^3^1166^Headsplitter',
  '13318^4^564^Crushbone Belt',
  ''
].join('\r\n')

test('each line maps its lowercased item name to the window column it was set in', () => {
  assert.deepEqual(parseLootFilter(FILE), {
    'gargoyle eye': 'loot',
    'mote of major potential': 'merge',
    headsplitter: 'store',
    'crushbone belt': 'sell'
  })
})

test('an unknown filter id fails loudly', () => {
  assert.throws(() => parseLootFilter('1^9^1^Thing'), /Unreadable loot filter line/)
})

test('merge and sell take the item away; loot, store and no filter do not', () => {
  assert.deepEqual(
    (['loot', 'merge', 'store', 'sell', undefined] as const).map(losesItem),
    [false, true, false, true, false]
  )
})
