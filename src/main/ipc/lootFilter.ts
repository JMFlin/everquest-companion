// IPC: the active character's advanced loot filters (src/shared/lootFilter.ts states the format).
//
// The game keeps them in `<eqRoot>/userdata/LF_<Character>_<server>.ini`. No file means the
// character never set a filter, so it answers empty; any other read failure rejects.

import { ipcMain } from 'electron'
import { existsSync, readFileSync } from 'fs'
import { join } from 'path'
import { IPC } from '../../shared/ipc'
import { parseLootFilter, type LootFilter } from '../../shared/lootFilter'
import { effectiveEqRoot } from '../log/config'
import { getActiveCharacter } from '../session'

export function registerLootFilterIpc(): void {
  ipcMain.handle(IPC.lootFilterGet, (): LootFilter => {
    const character = getActiveCharacter()
    if (character === null) return {}
    const path = join(effectiveEqRoot(), 'userdata', `LF_${character.name}_${character.server}.ini`)
    return existsSync(path) ? parseLootFilter(readFileSync(path, 'utf8')) : {}
  })
}
