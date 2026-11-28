// EpicsOverlay — the Epics tab on top of the game, cut to what is still to farm now for the classes
// chosen in the tab. Same rows and stored state as the tab (features/epics/useEpics), plain divs per
// the overlay bundle's rule. A locked overlay is click-through, so its tick boxes only work unlocked.

import type { JSX } from 'react'
import { classDisplayName } from '@shared/spellLevels'
import type { LootSnap } from '@shared/types'
import { stillToFarm, type EpicClassRow } from '../features/epics/epicProgress'
import { useEpics, type EpicsState } from '../features/epics/useEpics'
import { useOverlayChrome } from './useOverlayChrome'
import { useOverlayModule } from './useOverlayModule'
import { OverlayHeader } from './OverlayHeader'

const GOLD = '#d9b25f'
const DIM = 'rgba(255,255,255,0.6)'
const NO_LOOT: LootSnap = []

function ClassBlock({ row, state }: { row: EpicClassRow; state: EpicsState }): JSX.Element {
  const left = stillToFarm(row)
  return (
    <div style={{ marginBottom: 8 }} data-testid={`epics-overlay-class-${row.plan.cls}`}>
      <div style={{ display: 'flex', justifyContent: 'space-between', color: GOLD, fontWeight: 600 }}>
        <span>{classDisplayName(row.plan.cls)}</span>
        <span>
          {row.doneCount}/{row.countedTotal}
        </span>
      </div>
      {left.length === 0 && <div style={{ color: '#8fd18f' }}>Everything farmable now is done.</div>}
      {left.map((r) => (
        <label key={r.id} style={{ display: 'flex', gap: 4, alignItems: 'flex-start', marginTop: 3 }} data-testid={`epics-overlay-step-${r.id}`}>
          <input type="checkbox" checked={r.ticked} onChange={() => state.toggleTick(r.id)} style={{ margin: '1px 0 0' }} />
          <span>
            <span style={{ fontWeight: 600 }}>{r.step.name}</span>
            {r.held !== null && r.need > 1 && <span style={{ color: DIM }}> {r.held}/{r.need}</span>}
            <span style={{ color: DIM }}> · {r.step.source}</span>
          </span>
        </label>
      ))}
    </div>
  )
}

export default function EpicsOverlay(): JSX.Element {
  const { locked, bgAlpha, hovering, toggleLock, onEnter, onLeave, dragRegion, noDrag } = useOverlayChrome()
  const state = useEpics(useOverlayModule<LootSnap>('loot', NO_LOOT))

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
      <OverlayHeader tag="EPICS" title="Epics" titleColor={GOLD} chrome={{ locked, hovering, dragRegion, noDrag, toggleLock }} />
      <div style={{ padding: 8, fontSize: 11, overflowY: 'auto', ...noDrag }}>
        {state.classes.length === 0 ? (
          <div style={{ color: DIM }} data-testid="epics-overlay-empty">
            Pick your classes in the Epics tab.
          </div>
        ) : (
          state.rows.map((row) => <ClassBlock key={row.plan.cls} row={row} state={state} />)
        )}
      </div>
    </div>
  )
}
