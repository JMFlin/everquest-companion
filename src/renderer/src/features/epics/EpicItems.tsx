// EpicItems — the Epics tab's Items view: one card per class listing every item its epic needs and how
// many you hold, each with who drops it and where. Same rows as the Steps view (class, zone and hide filters already applied); tasks are
// not items and drop out.

import type { JSX } from 'react'
import { Box, Paper, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material'
import { classDisplayName } from '@shared/spellLevels'
import type { EpicClassRow, EpicStepRow } from './epicProgress'

/** What the Have column prints: the held count, or for a piece the log cannot see, whether you ticked it. */
function haveText(r: EpicStepRow): string {
  if (r.held !== null) return String(r.held)
  return r.ticked ? 'ticked' : '-'
}

function ClassCard({ row, hideDone }: { row: EpicClassRow; hideDone: boolean }): JSX.Element {
  const items = row.steps.filter((r) => r.step.kind !== 'task')
  const shown = items.filter((r) => !(hideDone && (r.done || r.skipped)))
  const have = items.filter((r) => r.done).length
  return (
    <Paper variant="outlined" sx={{ p: 1.5 }} data-testid={`epics-items-${row.plan.cls}`}>
      <Stack direction="row" justifyContent="space-between" alignItems="baseline" sx={{ mb: 0.5 }}>
        <Typography variant="subtitle2" color="secondary">
          {classDisplayName(row.plan.cls)}
        </Typography>
        <Typography variant="caption" color="text.secondary" data-testid={`epics-items-count-${row.plan.cls}`}>
          {have}/{items.length} items
        </Typography>
      </Stack>
      {shown.length === 0 ? (
        <Typography variant="body2" color="text.secondary">
          You have every item.
        </Typography>
      ) : (
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Item</TableCell>
              <TableCell>Zone</TableCell>
              <TableCell align="right">Have</TableCell>
              <TableCell align="right">Need</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {shown.map((r) => (
              <TableRow key={r.id} data-testid={`epics-item-${r.id}`} data-done={r.done ? 'true' : 'false'}>
                <TableCell>
                  <Typography variant="body2" sx={{ color: r.done ? 'success.main' : undefined }}>
                    {r.step.name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" data-testid={`epics-item-source-${r.id}`}>
                    {r.step.source}
                  </Typography>
                </TableCell>
                <TableCell data-testid={`epics-item-zone-${r.id}`}>{r.step.zones.join(', ')}</TableCell>
                <TableCell align="right">{haveText(r)}</TableCell>
                <TableCell align="right">{r.need}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Paper>
  )
}

export function EpicItems({ rows, hideDone }: { rows: readonly EpicClassRow[]; hideDone: boolean }): JSX.Element {
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 1.5 }} data-testid="epics-items">
      {rows.map((row) => (
        <ClassCard key={row.plan.cls} row={row} hideDone={hideDone} />
      ))}
    </Box>
  )
}
