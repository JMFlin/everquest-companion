// MotesView — held motes, the currency-window scan, and the upgrade planner. Held counts come from
// heldMotes (the motes overlay uses the same rule); the planner state from usePlanner (also shared
// with the overlay). Runes are scanned and saved for the Sky tracker, but not shown here.

import type { JSX, ReactNode } from 'react'
import { useEffect, useMemo, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  FormControlLabel,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableRow,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography
} from '@mui/material'
import type { CurrencyScanResult } from '@shared/currencyScan'
import type { CurrencyUse } from '@shared/planner/motes'
import { FRAGMENTS, MOTES, UPGRADE_CURRENCIES, stepGroups, type SectionPlan } from '@shared/planner/motes'
import { useProgress } from '../posky/useProgress'
import { ScanPreview } from './ScanPreview'
import { GearExtras, ProgressField } from './GearExtras'
import { heldMotes } from './heldMotes'
import { useAutoRescan } from './useAutoRescan'
import { CURRENCY_USES, RANKS, gradeName, groupTitle, inPick, outcomeText, pickLabel, shortMote, stepText, usePlanner, type Planner, type RankPick } from './usePlanner'

function RankPicker(props: { label: string; pick: RankPick; onPick: (n: number) => void; children?: ReactNode }): JSX.Element {
  return (
    <Stack direction="row" spacing={1} alignItems="center">
      <Typography sx={{ width: 64 }}>{props.label}</Typography>
      <ToggleButtonGroup size="small" data-testid={`motes-pick-${props.label.toLowerCase()}`}>
        {RANKS.map((n) => (
          <ToggleButton key={n} value={n} selected={inPick(props.pick, n)} onClick={() => props.onPick(n)}>
            {n}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
      <Typography variant="body2" color="text.secondary">
        {pickLabel(props.pick)}
      </Typography>
      {props.children}
    </Stack>
  )
}

function UsePicker(props: { use: CurrencyUse; onUse: (use: CurrencyUse) => void; testId: string }): JSX.Element {
  return (
    <ToggleButtonGroup
      size="small"
      exclusive
      value={props.use}
      onChange={(_, v: CurrencyUse | null) => v && props.onUse(v)}
      data-testid={props.testId}
    >
      {CURRENCY_USES.map((u) => (
        <ToggleButton key={u.value} value={u.value}>
          {u.label}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  )
}

function PlanSteps({ plan }: { plan: SectionPlan }): JSX.Element {
  const outcome = outcomeText(plan)
  return (
    <Box sx={{ pl: 9 }}>
      {stepGroups(plan.steps).map((g, gi) => (
        <Box
          key={gi}
          data-testid="motes-step-group"
          sx={g.kind === 'all' ? undefined : { borderLeft: 2, borderColor: g.kind === 'main' ? 'primary.main' : 'divider', pl: 1, mb: 1 }}
        >
          {g.kind !== 'all' && (
            <Typography variant="subtitle2" color={g.kind === 'main' ? 'primary.main' : 'text.secondary'}>
              {groupTitle(g)}
            </Typography>
          )}
          {g.steps.map((s, i) => (
            <Typography key={i} variant="body2">
              {stepText(s)}
            </Typography>
          ))}
        </Box>
      ))}
      <Typography variant="body2" color={outcome.ok ? 'success.main' : 'warning.main'}>
        {outcome.text}
      </Typography>
    </Box>
  )
}

function PlannerPanel({ p }: { p: Planner }): JSX.Element {
  return (
    <Paper sx={{ p: 2 }}>
      <Typography variant="h6" sx={{ mb: 1 }}>
        Upgrade planner
      </Typography>
      <Stack spacing={2}>
        <RankPicker label="Spell" pick={p.spell} onPick={p.pickSpell}>
          <UsePicker use={p.spellUse} onUse={p.setSpellUse} testId="motes-spell-use" />
        </RankPicker>
        {p.spell.sel && (
          <Box sx={{ pl: 9 }}>
            <ProgressField
              from={p.spell.sel.from}
              fraction={p.spellFraction}
              onFraction={p.setSpellFraction}
              testId="motes-spell-fraction"
            />
          </Box>
        )}
        {p.plan.spell && <PlanSteps plan={p.plan.spell} />}
        <RankPicker label="Gear" pick={p.gear} onPick={p.pickGear}>
          <UsePicker use={p.gearUse} onUse={p.setGearUse} testId="motes-gear-use" />
        </RankPicker>
        {p.gear.sel && (
          <GearExtras
            from={p.gear.sel.from}
            fraction={p.fraction}
            onFraction={p.setFraction}
            spares={p.spares}
            onSpares={p.setSpares}
          />
        )}
        {p.plan.gear && <PlanSteps plan={p.plan.gear} />}
        {(p.plan.spell ?? p.plan.gear) && (
          <Typography variant="body2" color="text.secondary">
            Left over: {UPGRADE_CURRENCIES.map((m) => `${p.plan.remaining[m.name]} ${shortMote(m.name)}`).join(', ')}
          </Typography>
        )}
      </Stack>
    </Paper>
  )
}

export default function MotesView(): JSX.Element {
  const { lootHistory, itemOverrides } = useProgress()
  const held = useMemo(() => heldMotes(lootHistory, itemOverrides), [lootHistory, itemOverrides])
  const p = usePlanner(held)
  const scannedAt = itemOverrides.find((o) => o.key === MOTES[0].name.toLowerCase())?.setAt

  useEffect(() => {
    void window.eq.warmCurrencyScan()
  }, [])
  const auto = useAutoRescan(window.eq)
  const [scan, setScan] = useState<CurrencyScanResult | null>(null)
  const [scanning, setScanning] = useState(false)
  const runScan = async (): Promise<void> => {
    setScanning(true)
    try {
      setScan(await window.eq.scanCurrency())
    } finally {
      setScanning(false)
    }
  }

  return (
    <Stack spacing={2} sx={{ p: 2 }} data-testid="motes-view">
      <Paper sx={{ p: 2 }}>
        <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 1 }}>
          <Typography variant="h6">Held</Typography>
          {scannedAt !== undefined && (
            <Chip size="small" label={`scanned ${new Date(scannedAt).toLocaleString()}, loot counted since`} />
          )}
          <Button variant="contained" size="small" disabled={scanning} onClick={() => void runScan()}>
            {scanning ? 'Scanning…' : 'Scan currency window'}
          </Button>
          {scanning && (
            <Button size="small" color="warning" onClick={() => void window.eq.cancelCurrencyScan()}>
              Stop
            </Button>
          )}
          <FormControlLabel
            control={
              <Checkbox
                size="small"
                checked={auto.enabled}
                onChange={(e) => auto.setEnabled(e.target.checked)}
                data-testid="motes-auto-rescan"
              />
            }
            label="Auto rescan"
          />
          {auto.countdown && (
            <Typography variant="body2" color="text.secondary" data-testid="motes-auto-rescan-countdown">
              {auto.countdown}
            </Typography>
          )}
          {auto.note && <Typography variant="body2" color="success.main">{auto.note}</Typography>}
          <FormControlLabel
            control={
              <Checkbox
                size="small"
                checked={p.condense}
                onChange={(e) => p.setCondense(e.target.checked)}
                data-testid="motes-condense"
              />
            }
            label="Condense motes"
          />
          <TextField
            select
            size="small"
            label="Use grades up to"
            value={p.maxMote}
            onChange={(e) => p.setMaxMote(Number(e.target.value))}
            sx={{ minWidth: 180 }}
            data-testid="motes-max-mote"
          >
            {MOTES.map((m, i) => (
              <MenuItem key={m.name} value={i}>{gradeName(m.name)}</MenuItem>
            ))}
          </TextField>
        </Stack>
        {scan && <ScanPreview result={scan} onClose={() => setScan(null)} />}
        <Alert severity="info" sx={{ my: 1 }}>The log never says which mote or fragment went into an upgrade. Rescan after upgrading.</Alert>
        <Table size="small" sx={{ width: 'auto' }}>
          <TableBody>
            <TableRow>
              <TableCell>Grade</TableCell><TableCell align="right">Motes</TableCell><TableCell align="right">Fragments</TableCell>
            </TableRow>
            {MOTES.map((m, i) => (
              <TableRow key={m.name}>
                <TableCell>{gradeName(m.name)}</TableCell>
                <TableCell align="right">{held[m.name]}</TableCell>
                <TableCell align="right" data-testid={`motes-fragments-${i}`}>{held[FRAGMENTS[i].name]}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>

      <PlannerPanel p={p} />
    </Stack>
  )
}
