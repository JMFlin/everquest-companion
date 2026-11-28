// EpicsView — the epic 1.0 pieces each class can farm before Kunark, one accordion per class like
// the Sky tab's quests. Rows and stored state come from useEpics (shared with the Epics overlay);
// the data and its sources live in shared/epics.ts.

import type { JSX } from 'react'
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Checkbox,
  Chip,
  FormControlLabel,
  LinearProgress,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography
} from '@mui/material'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import { EPIC_CLASSES, type EpicStepKind } from '@shared/epics'
import { classDisplayName } from '@shared/spellLevels'
import type { View } from '../../appViews'
import { useLootHistory } from '../loot/useLootHistory'
import { useCurrentComboClasses } from '../leveling/useLevelUnlocks'
import type { EpicClassRow, EpicStepRow } from './epicProgress'
import { useEpics, type EpicsState } from './useEpics'

const KIND_LABEL: Record<Exclude<EpicStepKind, 'drop'>, string> = {
  ground: 'ground spawn',
  vendor: 'vendor',
  craft: 'tradeskill',
  pickpocket: 'pickpocket',
  quest: 'quest',
  task: 'to do'
}

function ClassPicker({ state }: { state: EpicsState }): JSX.Element {
  const combo = useCurrentComboClasses()
  const mine = combo.resolved.filter((c) => EPIC_CLASSES.includes(c))
  const isMine = mine.length > 0 && mine.length === state.classes.length && mine.every((c) => state.classes.includes(c))
  return (
    <Stack direction="row" spacing={0.5} useFlexGap flexWrap="wrap" data-testid="epics-class-picker">
      <Chip
        label="All classes"
        size="small"
        color={state.classes.length === 0 ? 'primary' : 'default'}
        onClick={() => state.setClasses([])}
      />
      {mine.length > 0 && (
        <Chip
          label="My loadout"
          size="small"
          color={isMine ? 'primary' : 'default'}
          onClick={() => state.setClasses(mine)}
          data-testid="epics-my-loadout"
        />
      )}
      {EPIC_CLASSES.map((c) => (
        <Chip
          key={c}
          label={classDisplayName(c)}
          size="small"
          variant={state.classes.includes(c) ? 'filled' : 'outlined'}
          color={state.classes.includes(c) ? 'secondary' : 'default'}
          onClick={() => state.toggleClass(c)}
          data-testid={`epics-class-${c}`}
        />
      ))}
    </Stack>
  )
}

function Progress({ row }: { row: EpicClassRow }): JSX.Element {
  const pct = row.countedTotal === 0 ? 100 : Math.round((row.doneCount / row.countedTotal) * 100)
  return (
    <Box sx={{ minWidth: 160 }}>
      <Stack direction="row" justifyContent="space-between">
        <Typography variant="caption" color="text.secondary">
          {row.doneCount}/{row.countedTotal} farmable now
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {pct}%
        </Typography>
      </Stack>
      <LinearProgress variant="determinate" value={pct} color={pct >= 100 ? 'success' : 'primary'} />
    </Box>
  )
}

function ItemName({ r, onOpenLoot }: { r: EpicStepRow; onOpenLoot: (item: string) => void }): JSX.Element {
  if (r.step.kind === 'task') return <>{r.step.name}</>
  return (
    <Box
      component="span"
      onClick={() => onOpenLoot(r.step.name)}
      sx={{ cursor: 'pointer', textDecoration: 'underline dotted', textUnderlineOffset: 3 }}
    >
      {r.step.name}
    </Box>
  )
}

function StepRow({ r, state, onOpenLoot }: { r: EpicStepRow; state: EpicsState; onOpenLoot: (item: string) => void }): JSX.Element {
  const kind = r.step.kind ?? 'drop'
  return (
    <TableRow data-testid={`epics-step-${r.id}`} data-done={r.done ? 'true' : 'false'} sx={{ opacity: r.step.outOfEra ? 0.6 : 1 }}>
      <TableCell padding="checkbox">
        <Checkbox size="small" checked={r.ticked} onChange={() => state.toggleTick(r.id)} slotProps={{ input: { 'aria-label': `I have ${r.step.name}` } }} />
      </TableCell>
      <TableCell sx={{ color: r.done ? 'success.main' : undefined, fontWeight: 600 }}>
        <ItemName r={r} onOpenLoot={onOpenLoot} />
      </TableCell>
      <TableCell>{r.held === null ? (r.need > 1 ? `x${String(r.need)}` : '') : `${String(Math.min(r.held, r.need))}/${String(r.need)}`}</TableCell>
      <TableCell>{r.step.source}</TableCell>
      <TableCell>
        <Stack direction="row" spacing={0.5} useFlexGap flexWrap="wrap">
          {r.step.outOfEra && <Chip size="small" color="error" variant="outlined" label="out of era" />}
          {r.step.optional && <Chip size="small" variant="outlined" label="optional" />}
          {kind !== 'drop' && <Chip size="small" variant="outlined" label={KIND_LABEL[kind]} />}
        </Stack>
      </TableCell>
    </TableRow>
  )
}

function ClassAccordion({ row, state, onOpenLoot }: { row: EpicClassRow; state: EpicsState; onOpenLoot: (item: string) => void }): JSX.Element {
  const steps = row.steps.filter((r) => !(state.hideDone && r.done) && !(state.hideOutOfEra && r.step.outOfEra))
  return (
    <Accordion disableGutters data-testid={`epics-class-row-${row.plan.cls}`}>
      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
        <Stack direction="row" spacing={2} alignItems="center" sx={{ width: '100%', pr: 2 }}>
          <Chip label={classDisplayName(row.plan.cls)} size="small" color="secondary" variant="outlined" sx={{ minWidth: 110 }} />
          <Typography sx={{ flexGrow: 1 }}>{row.plan.epic}</Typography>
          <Progress row={row} />
        </Stack>
      </AccordionSummary>
      <AccordionDetails>
        {row.plan.notes.map((n) => (
          <Alert key={n} severity="info" sx={{ mb: 1 }}>
            {n}
          </Alert>
        ))}
        {steps.length === 0 ? (
          <Typography color="text.secondary">Nothing left to show for this class.</Typography>
        ) : (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell padding="checkbox">Have</TableCell>
                <TableCell>Item</TableCell>
                <TableCell>Count</TableCell>
                <TableCell>Where</TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {steps.map((r) => (
                <StepRow key={r.id} r={r} state={state} onOpenLoot={onOpenLoot} />
              ))}
            </TableBody>
          </Table>
        )}
      </AccordionDetails>
    </Accordion>
  )
}

export default function EpicsView({ onOpenLoot }: { onOpenLoot: (item: string) => void }): JSX.Element {
  const state = useEpics(useLootHistory())
  return (
    <Stack spacing={2} data-testid="epics-view">
      <Typography variant="h5">Epics</Typography>
      <Typography variant="body2" color="text.secondary">
        Epic 1.0 pieces you can farm before Kunark. Drops count from your loot log; tick anything you
        bought, crafted, handed in or already held.
      </Typography>
      <ClassPicker state={state} />
      <Stack direction="row" spacing={2}>
        <FormControlLabel
          control={<Checkbox checked={state.hideDone} onChange={(e) => state.setHideDone(e.target.checked)} data-testid="epics-hide-done" />}
          label="Hide what I have"
        />
        <FormControlLabel
          control={<Checkbox checked={state.hideOutOfEra} onChange={(e) => state.setHideOutOfEra(e.target.checked)} data-testid="epics-hide-out-of-era" />}
          label="Hide out of era"
        />
      </Stack>
      <Box>
        {state.rows.map((row) => (
          <ClassAccordion key={row.plan.cls} row={row} state={state} onOpenLoot={onOpenLoot} />
        ))}
      </Box>
    </Stack>
  )
}

/** The view check lives here, the BuildsTab rule: one more branch in App's switch crosses its complexity ceiling. */
export function EpicsTab({ view, viewKey, onOpenLoot }: { view: View; viewKey: string; onOpenLoot: (item: string) => void }): JSX.Element | null {
  return view === 'epics' ? <EpicsView key={viewKey} onOpenLoot={onOpenLoot} /> : null
}
