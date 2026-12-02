// EpicsOverlay — the Epics tab on top of the game, cut to the zone the log says you are in: every epic
// piece there for the classes chosen in the tab (every class when none is), and who drops it. Pieces
// you have show in green, or drop out when the tab hides what you have. Same rows and stored
// state as the tab (features/epics/useEpics), plain divs per the overlay bundle's rule. A locked
// overlay is click-through, so its tick boxes only work unlocked.

import { useMemo, type JSX } from 'react'
import { classDisplayName } from '@shared/spellLevels'
import type { CharacterSnap, LootSnap } from '@shared/types'
import { zonePlace } from '@shared/zones'
import { computeHeldCounts } from '../features/posky/heldCounts'
import { inCurrentZone, type EpicClassRow } from '../features/epics/epicProgress'
import { useEpics, type EpicsState } from '../features/epics/useEpics'
import { useOverlayChrome } from './useOverlayChrome'
import { useOverlayModule } from './useOverlayModule'
import { OverlayHeader } from './OverlayHeader'

const GOLD = '#d9b25f'
const DIM = 'rgba(255,255,255,0.6)'
const DONE = '#7bc67e'
const NO_LOOT: LootSnap = []
const NO_CHARACTER: CharacterSnap = { character: null }

function ClassBlock({ row, state }: { row: EpicClassRow; state: EpicsState }): JSX.Element {
  return (
    <div style={{ marginBottom: 8 }} data-testid={`epics-overlay-class-${row.plan.cls}`}>
      <div style={{ color: GOLD, fontWeight: 600 }}>{classDisplayName(row.plan.cls)}</div>
      {row.steps.map((r) => (
        <label key={r.id} style={{ display: 'flex', gap: 4, alignItems: 'flex-start', marginTop: 3 }} data-testid={`epics-overlay-step-${r.id}`} data-done={r.done ? 'true' : 'false'}>
          <input type="checkbox" checked={r.ticked} onChange={() => state.toggleTick(r.id)} style={{ margin: '1px 0 0' }} />
          <span>
            <span style={{ fontWeight: 600, color: r.done ? DONE : undefined }}>{r.step.name}</span>
            {r.held !== null && r.need > 1 && <span style={{ color: DIM }}> {r.held}/{r.need}</span>}
            {r.step.optional === true && <span style={{ color: DIM }}> (optional)</span>}
            <span style={{ color: DIM }}> · {r.step.source}</span>
          </span>
        </label>
      ))}
    </div>
  )
}

function Body({ state, zone }: { state: EpicsState; zone: string | undefined }): JSX.Element {
  if (zone === undefined) return <Note testId="epics-overlay-no-zone" text="Waiting for a zone line." />
  const rows = inCurrentZone(state.rows, zone, state.hideDone)
  if (rows.length === 0) {
    const text = state.hideDone ? `Nothing left for your epics in ${zonePlace(zone)}.` : `No epic piece drops in ${zonePlace(zone)}.`
    return <Note testId="epics-overlay-none-here" text={text} />
  }
  return <>{rows.map((row) => <ClassBlock key={row.plan.cls} row={row} state={state} />)}</>
}

function Note({ testId, text }: { testId: string; text: string }): JSX.Element {
  return (
    <div style={{ color: DIM }} data-testid={testId}>
      {text}
    </div>
  )
}

export default function EpicsOverlay(): JSX.Element {
  const { locked, bgAlpha, hovering, toggleLock, onEnter, onLeave, dragRegion, noDrag } = useOverlayChrome()
  const loot = useOverlayModule<LootSnap>('loot', NO_LOOT)
  const state = useEpics(useMemo(() => computeHeldCounts(loot), [loot]))
  const zone = useOverlayModule<CharacterSnap>('character', NO_CHARACTER).zone

  return (
    <div
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: 'Inter, "Segoe UI", Roboto, system-ui, sans-serif',
        color: '#f2f2f2',
        background: `rgba(14,17,21,${bgAlpha})`,
        border: locked ? '1px solid rgba(255,255,255,0.04)' : `1px solid rgba(217,178,95,0.4)`,
        borderRadius: 8,
        boxSizing: 'border-box',
        overflow: 'hidden'
      }}
    >
      <OverlayHeader tag="EPICS" title={zone === undefined ? 'Epics' : zonePlace(zone)} titleColor={GOLD} chrome={{ locked, hovering, dragRegion, noDrag, toggleLock }} />
      <div style={{ padding: 8, fontSize: 11, overflowY: 'auto', ...noDrag }}>
        <Body state={state} zone={zone} />
      </div>
    </div>
  )
}
