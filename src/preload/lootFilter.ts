// preload/lootFilter.ts — the active character's advanced loot filters (src/shared/lootFilter.ts),
// spread into `window.eq`.

import { ipcRenderer } from 'electron'
import { IPC } from '../shared/ipc'
import type { LootFilter } from '../shared/lootFilter'

export const lootFilterBridge = {
  /** The active character's loot filters by lowercased item name; empty when they have none. */
  getLootFilter: (): Promise<LootFilter> => ipcRenderer.invoke(IPC.lootFilterGet)
}
