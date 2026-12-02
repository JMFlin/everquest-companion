// EverQuest's advanced loot filters (fork): `<eqRoot>/userdata/LF_<Character>_<server>.ini`.
//
// The game writes one line per filtered item, `ITEM_ID^FILTER_ID^ICON_ID^ITEM_NAME`, under a
// `#`-prefixed header. FILTER_ID follows the Loot Filters window's column order (Loot, Merge,
// Store, Sell); the observed file agrees: gems are Loot, stackables (motes, fish) Merge, gear for
// the item hoard Store, vendor trash Sell.

export type LootFilterAction = 'loot' | 'store' | 'merge' | 'sell'

/** Lowercased item name -> the action the game takes on it. */
export type LootFilter = Record<string, LootFilterAction>

const ACTIONS: Record<string, LootFilterAction> = { '1': 'loot', '2': 'merge', '3': 'store', '4': 'sell' }

export function parseLootFilter(text: string): LootFilter {
  const filter: LootFilter = {}
  for (const line of text.split(/\r?\n/)) {
    if (line === '' || line.startsWith('#')) continue
    const [, id, , name] = line.split('^')
    const action = id === undefined ? undefined : ACTIONS[id]
    if (action === undefined || name === undefined) throw new Error(`Unreadable loot filter line: ${line}`)
    filter[name.toLowerCase()] = action
  }
  return filter
}

/** The actions that take an item away before it reaches the bags. */
export function losesItem(action: LootFilterAction | undefined): action is 'merge' | 'sell' {
  return action === 'merge' || action === 'sell'
}
