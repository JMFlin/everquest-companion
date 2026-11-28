// useEpics — the chosen classes, the hand ticks and the two hide toggles, for the Epics tab and
// overlay alike.
//
// All four are localStorage keys, so the tab and the overlay (separate windows, same origin) stay in
// step: a `storage` event fires in the other window on every change. A stored value that no longer
// parses reads as empty rather than throwing. Held counts are the loot log's (the same fold the Sky
// tab uses); the caller passes the loot history its window can read.

import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ClassAbbr } from '@shared/classCombo'
import { EPIC_CLASSES } from '@shared/epics'
import type { LootEvent } from '@shared/types'
import { computeHeldCounts } from '../posky/heldCounts'
import { epicClassRows, type EpicClassRow } from './epicProgress'

const CLASSES_KEY = 'epics.classes'
const TICKED_KEY = 'epics.ticked'
const HIDE_DONE_KEY = 'epics.hideDone'
const HIDE_OUT_OF_ERA_KEY = 'epics.hideOutOfEra'

function readList(key: string): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

function readClasses(): ClassAbbr[] {
  return readList(CLASSES_KEY).filter((c): c is ClassAbbr => (EPIC_CLASSES as readonly string[]).includes(c))
}

/** One localStorage-backed value, followed across windows. */
function useStored<T>(key: string, read: () => T, write: (v: T) => string): [T, (v: T) => void] {
  const [value, setValue] = useState<T>(read)
  useEffect(() => {
    const onStorage = (e: StorageEvent): void => {
      if (e.key === key) setValue(read())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [key, read])
  const set = useCallback(
    (v: T) => {
      localStorage.setItem(key, write(v))
      setValue(v)
    },
    [key, write]
  )
  return [value, set]
}

const readTicked = (): string[] => readList(TICKED_KEY)
const readHideDone = (): boolean => localStorage.getItem(HIDE_DONE_KEY) === '1'
const readHideOutOfEra = (): boolean => localStorage.getItem(HIDE_OUT_OF_ERA_KEY) === '1'
const writeFlag = (v: boolean): string => (v ? '1' : '0')

export interface EpicsState {
  /** the chosen classes; empty means every class */
  classes: ClassAbbr[]
  setClasses: (classes: ClassAbbr[]) => void
  toggleClass: (cls: ClassAbbr) => void
  toggleTick: (id: string) => void
  hideDone: boolean
  setHideDone: (v: boolean) => void
  hideOutOfEra: boolean
  setHideOutOfEra: (v: boolean) => void
  rows: EpicClassRow[]
}

export function useEpics(loot: readonly LootEvent[]): EpicsState {
  const [classes, setClasses] = useStored<ClassAbbr[]>(CLASSES_KEY, readClasses, JSON.stringify)
  const [tickedList, setTicked] = useStored<string[]>(TICKED_KEY, readTicked, JSON.stringify)
  const [hideDone, setHideDone] = useStored(HIDE_DONE_KEY, readHideDone, writeFlag)
  const [hideOutOfEra, setHideOutOfEra] = useStored(HIDE_OUT_OF_ERA_KEY, readHideOutOfEra, writeFlag)

  const toggleClass = useCallback(
    (cls: ClassAbbr) => setClasses(classes.includes(cls) ? classes.filter((c) => c !== cls) : [...classes, cls]),
    [classes, setClasses]
  )
  const toggleTick = useCallback(
    (id: string) => setTicked(tickedList.includes(id) ? tickedList.filter((t) => t !== id) : [...tickedList, id]),
    [tickedList, setTicked]
  )

  const held = useMemo(() => computeHeldCounts(loot), [loot])
  const ticked = useMemo(() => new Set(tickedList), [tickedList])
  const rows = useMemo(() => epicClassRows(classes, held, ticked), [classes, held, ticked])

  return { classes, setClasses, toggleClass, toggleTick, hideDone, setHideDone, hideOutOfEra, setHideOutOfEra, rows }
}
