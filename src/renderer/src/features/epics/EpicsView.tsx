// EpicsView — the epic 1.0 pieces each class can farm before Kunark, one accordion per class like
// the Sky tab's quests. Rows and stored state come from useEpics (shared with the Epics overlay);
// the data and its sources live in shared/epics.ts.

import { Fragment, useEffect, useState, type JSX } from 'react'
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Autocomplete,
  Box,
  Checkbox,
  Chip,
  FormControlLabel,
  LinearProgress,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Typography
} from '@mui/material'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import { EPIC_CLASSES, type EpicEra, type EpicStepKind } from '@shared/epics'
import { classDisplayName } from '@shared/spellLevels'
import { losesItem, type LootFilter, type LootFilterAction } from '@shared/lootFilter'
import type { View } from '../../appViews'
import { useProgress } from '../posky/useProgress'
import { InventorySource } from '../posky/QuestFilterBar'
import { useCurrentComboClasses } from '../leveling/useLevelUnlocks'
import { epicZones, inZone, stepGroups, withItem, type EpicChoice, type EpicClassRow, type EpicQuestRow, type EpicStepRow } from './epicProgress'
import { useEpics, type EpicsState } from './useEpics'
import { EpicItems } from './EpicItems'

const ERA_CHIP: Record<EpicEra, { label: string; color: 'success' | 'warning' }> = {
  classic: { label: 'Classic', color: 'success' },
  kunark: { label: 'Kunark', color: 'warning' }
}

const KIND_LABEL: Record<Exclude<EpicStepKind, 'drop'>, string> = {
  ground: 'ground spawn',
  forage: 'forage',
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

/** Narrows the farm tables to one zone, offering every zone the chosen classes farm in. */
function ZonePicker({ state }: { state: EpicsState }): JSX.Element {
  const zones = epicZones(state.rows)
  return (
    <Autocomplete
      size="small"
      autoHighlight
      sx={{ width: 280 }}
      options={state.zone === null || zones.includes(state.zone) ? zones : [state.zone, ...zones]}
      value={state.zone}
      onChange={(_e, next: string | null) => state.setZone(next)}
      renderInput={(params) => <TextField {...params} placeholder="All zones" />}
      data-testid="epics-zone-picker"
    />
  )
}

function Progress({ row }: { row: EpicClassRow }): JSX.Element {
  const done = row.quest.filter((r) => r.done).length
  const total = row.quest.length
  const pct = total === 0 ? 100 : Math.round((done / total) * 100)
  return (
    <Box sx={{ minWidth: 160 }}>
      <Stack direction="row" justifyContent="space-between">
        <Typography variant="caption" color="text.secondary" data-testid={`epics-quest-count-${row.plan.cls}`}>
          {done}/{total} steps done
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {pct}%
        </Typography>
      </Stack>
      <LinearProgress variant="determinate" value={pct} color={pct >= 100 ? 'success' : 'primary'} />
    </Box>
  )
}

/** The active character's advanced loot filters, read once per mount (a tab switch re-reads). */
function useLootFilter(): LootFilter {
  const [filter, setFilter] = useState<LootFilter>({})
  useEffect(() => {
    void window.eq.getLootFilter().then(setFilter)
  }, [])
  return filter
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

interface StepRowProps {
  r: EpicStepRow
  state: EpicsState
  filter: LootFilter
  onOpenLoot: (item: string) => void
}

function StepChips({ r, action }: { r: EpicStepRow; action: LootFilterAction | undefined }): JSX.Element {
  const kind = r.step.kind ?? 'drop'
  const era = ERA_CHIP[r.era]
  return (
    <Stack direction="row" spacing={0.5} useFlexGap flexWrap="wrap">
      <Chip size="small" color={era.color} variant="outlined" label={era.label} />
      {losesItem(action) && <Chip size="small" color="error" label={`loot filter: ${action}`} />}
      {r.step.optional && <Chip size="small" variant="outlined" label="optional" />}
      {r.skipped && <Chip size="small" variant="outlined" label="other route done" />}
      {kind !== 'drop' && <Chip size="small" variant="outlined" label={KIND_LABEL[kind]} />}
    </Stack>
  )
}

function StepRow({ r, state, filter, onOpenLoot }: StepRowProps): JSX.Element {
  const action = r.step.kind === 'task' ? undefined : filter[r.step.name.toLowerCase()]
  const lost = losesItem(action)
  return (
    <TableRow
      data-testid={`epics-step-${r.id}`}
      data-done={r.done ? 'true' : 'false'}
      data-skipped={r.skipped ? 'true' : 'false'}
      data-loot-filter={action}
      sx={{ opacity: r.skipped ? 0.5 : undefined }}
    >
      <TableCell padding="checkbox" sx={r.step.route === undefined ? undefined : { borderLeft: 3, borderLeftColor: 'secondary.main' }}>
        <Checkbox size="small" checked={r.ticked} onChange={() => state.toggleTick(r.id)} slotProps={{ input: { 'aria-label': `I have ${r.step.name}` } }} />
      </TableCell>
      <TableCell sx={{ color: lost ? 'error.main' : r.done ? 'success.main' : undefined, fontWeight: 600 }}>
        <ItemName r={r} onOpenLoot={onOpenLoot} />
      </TableCell>
      <TableCell>{r.held === null ? (r.need > 1 ? `x${String(r.need)}` : '') : `${String(r.held)}/${String(r.need)}`}</TableCell>
      <TableCell>{r.step.source}</TableCell>
      <TableCell>{r.step.zones.join(', ')}</TableCell>
      <TableCell>
        <StepChips r={r} action={action} />
      </TableCell>
    </TableRow>
  )
}

function QuestStep({ r, state }: { r: EpicQuestRow; state: EpicsState }): JSX.Element {
  const era = ERA_CHIP[r.step.era]
  return (
    <Stack
      direction="row"
      spacing={1}
      alignItems="flex-start"
      sx={{ pl: r.step.depth * 3, py: 0.25 }}
      data-testid={`epics-quest-${r.id}`}
      data-done={r.done ? 'true' : 'false'}
    >
      <Checkbox
        size="small"
        checked={r.done}
        disabled={r.done && !r.ticked}
        onChange={() => state.toggleTick(r.id)}
        sx={{ p: 0.25 }}
        slotProps={{ input: { 'aria-label': r.step.text } }}
      />
      <Typography variant="body2" sx={{ flexGrow: 1, pt: 0.25, color: r.done ? 'success.main' : undefined }}>
        {r.step.text}
      </Typography>
      <Chip size="small" color={era.color} variant="outlined" label={era.label} />
    </Stack>
  )
}

/** The full quest, grouped under the checklist's own part names. */
function QuestSteps({ rows, state }: { rows: EpicQuestRow[]; state: EpicsState }): JSX.Element {
  const shown = rows.filter((r) => !(state.hideDone && r.done))
  return (
    <Box sx={{ mt: 2 }}>
      <Typography variant="subtitle2" sx={{ mb: 0.5 }}>
        Quest steps
      </Typography>
      {shown.length === 0 && <Typography color="text.secondary">Every step is done.</Typography>}
      {shown.map((r, i) => (
        <Box key={r.id}>
          {r.step.part !== null && r.step.part !== shown[i - 1]?.step.part && (
            <Typography variant="caption" color="secondary" sx={{ display: 'block', mt: 1, fontWeight: 600 }}>
              {r.step.part}
            </Typography>
          )}
          <QuestStep r={r} state={state} />
        </Box>
      ))}
    </Box>
  )
}

const STEP_COLUMNS = 6
const ROUTE_LETTERS = 'ABCDEFGH'

/** A piece you can get more than one way: a heading, then each route's steps, split by "or". */
function ChoiceRows({ choice, ...rest }: { choice: EpicChoice } & Omit<StepRowProps, 'r'>): JSX.Element {
  return (
    <>
      <TableRow data-testid={`epics-choice-${choice.of.toLowerCase()}`}>
        <TableCell colSpan={STEP_COLUMNS} sx={{ bgcolor: 'action.hover', py: 0.5 }}>
          <Typography variant="subtitle2" color="secondary">
            {choice.of} · pick one route
          </Typography>
        </TableCell>
      </TableRow>
      {choice.routes.map((route, i) => (
        <Fragment key={route.name}>
          {i > 0 && (
            <TableRow>
              <TableCell colSpan={STEP_COLUMNS} sx={{ py: 0.25, textAlign: 'center' }}>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, letterSpacing: 2 }}>
                  OR
                </Typography>
              </TableCell>
            </TableRow>
          )}
          <TableRow data-testid={`epics-route-${choice.of.toLowerCase()}-${String(i)}`}>
            <TableCell colSpan={STEP_COLUMNS} sx={{ py: 0.25, borderLeft: 3, borderLeftColor: 'secondary.main' }}>
              <Typography variant="caption" sx={{ fontWeight: 600 }}>
                Route {ROUTE_LETTERS[i]}: {route.name}
              </Typography>
            </TableCell>
          </TableRow>
          {route.steps.map((r) => (
            <StepRow key={r.id} r={r} {...rest} />
          ))}
        </Fragment>
      ))}
    </>
  )
}

interface ClassAccordionProps {
  row: EpicClassRow
  state: EpicsState
  filter: LootFilter
  onOpenLoot: (item: string) => void
}

function ClassAccordion({ row, state, filter, onOpenLoot }: ClassAccordionProps): JSX.Element {
  const steps = row.steps.filter((r) => !(state.hideDone && (r.done || r.skipped)))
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
          <Typography color="text.secondary">Nothing left to farm for this class.</Typography>
        ) : (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell padding="checkbox">Have</TableCell>
                <TableCell>Item</TableCell>
                <TableCell>Count</TableCell>
                <TableCell>Where</TableCell>
                <TableCell>Zone</TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {stepGroups(steps).map((g) =>
                g.kind === 'step' ? (
                  <StepRow key={g.row.id} r={g.row} state={state} filter={filter} onOpenLoot={onOpenLoot} />
                ) : (
                  <ChoiceRows key={g.choice.of} choice={g.choice} state={state} filter={filter} onOpenLoot={onOpenLoot} />
                )
              )}
            </TableBody>
          </Table>
        )}
        <QuestSteps rows={row.quest} state={state} />
      </AccordionDetails>
    </Accordion>
  )
}

type EpicsPane = 'steps' | 'items'
const PANE_KEY = 'epics.pane'
const ITEM_KEY = 'epics.item'

/** The item search, kept in localStorage because the view unmounts on every tab switch. */
function useItemQuery(): [string, (q: string) => void] {
  const [query, setQuery] = useState(() => localStorage.getItem(ITEM_KEY) ?? '')
  const set = (q: string): void => {
    localStorage.setItem(ITEM_KEY, q)
    setQuery(q)
  }
  return [query, set]
}

/** The Steps/Items choice, kept in localStorage because the view unmounts on every tab switch. */
function usePane(): [EpicsPane, (p: EpicsPane) => void] {
  const [pane, setPane] = useState<EpicsPane>(() => (localStorage.getItem(PANE_KEY) === 'items' ? 'items' : 'steps'))
  const set = (p: EpicsPane): void => {
    localStorage.setItem(PANE_KEY, p)
    setPane(p)
  }
  return [pane, set]
}

export default function EpicsView({ onOpenLoot }: { onOpenLoot: (item: string) => void }): JSX.Element {
  const progress = useProgress()
  const state = useEpics(progress.heldCounts)
  const [item, setItem] = useItemQuery()
  const rows = withItem(inZone(state.rows, state.zone), item)
  const filter = useLootFilter()
  const [pane, setPane] = usePane()
  return (
    <Stack spacing={2} data-testid="epics-view">
      <Typography variant="h5">Epics</Typography>
      <Typography variant="body2" color="text.secondary">
        Epic 1.0 pieces to farm and every quest step, by class, tagged Classic (farm now) or Kunark (wait). Held counts reconcile your loot
        log and inventory export the way the Sky tab does; tick anything they cannot see.
      </Typography>
      <ClassPicker state={state} />
      <Stack direction="row" spacing={2} alignItems="center">
        <ZonePicker state={state} />
        <TextField
          size="small"
          sx={{ width: 240 }}
          placeholder="Search items"
          value={item}
          onChange={(e) => setItem(e.target.value)}
          slotProps={{ htmlInput: { 'data-testid': 'epics-item-search' } }}
        />
        <FormControlLabel
          control={<Checkbox checked={state.hideDone} onChange={(e) => state.setHideDone(e.target.checked)} data-testid="epics-hide-done" />}
          label="Hide what I have"
        />
        <Box sx={{ flexGrow: 1 }} />
        <InventorySource
          countSource={progress.countSource}
          onCountSource={progress.setCountSource}
          inventoryLoadedAt={progress.inventoryInfo?.readAt ?? null}
        />
      </Stack>
      <Tabs value={pane} onChange={(_e, v: EpicsPane) => setPane(v)} data-testid="epics-pane-tabs">
        <Tab value="steps" label="Steps" data-testid="epics-pane-steps" />
        <Tab value="items" label="Items" data-testid="epics-pane-items" />
      </Tabs>
      {rows.length === 0 && (state.zone !== null || item.trim() !== '') && (
        <Typography color="text.secondary">No epic piece for these classes matches the zone and item search.</Typography>
      )}
      {pane === 'items' ? (
        <EpicItems rows={rows} hideDone={state.hideDone} />
      ) : (
        <Box>
          {rows.map((row) => (
            <ClassAccordion key={row.plan.cls} row={row} state={state} filter={filter} onOpenLoot={onOpenLoot} />
          ))}
        </Box>
      )}
    </Stack>
  )
}

/** The view check lives here, the BuildsTab rule: one more branch in App's switch crosses its complexity ceiling. */
export function EpicsTab({ view, viewKey, onOpenLoot }: { view: View; viewKey: string; onOpenLoot: (item: string) => void }): JSX.Element | null {
  return view === 'epics' ? <EpicsView key={viewKey} onOpenLoot={onOpenLoot} /> : null
}
