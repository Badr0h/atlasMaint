import { Box, IconButton, Table, TableBody, TableCell, TableHead, TableRow, TableSortLabel, Typography } from '@mui/material';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { Fragment, useMemo, useState, type ReactNode } from 'react';
import { c } from '../../tokens';

export type MatrixColumn<T> = {
  key: string;
  label: string;
  align?: 'left' | 'right';
  /** Valeur numérique : sert au tri, au total, aux barres et aux couleurs. */
  value?: (row: T) => number | null;
  render?: (row: T) => ReactNode;
  format?: (v: number) => string;
  /** Barre de données dans la cellule, proportionnelle au maximum de la colonne. */
  bar?: string;
  /** Couleur conditionnelle du texte selon la valeur. */
  tone?: (v: number) => string | undefined;
  total?: 'sum' | ((rows: T[]) => ReactNode);
  width?: number | string;
};

export function MatrixTable<T>({
  rows,
  columns,
  rowKey,
  defaultSort,
  totalLabel = 'Total',
  expand,
  empty = 'Aucune donnée sur la période.',
  maxHeight,
}: {
  rows: T[];
  columns: MatrixColumn<T>[];
  rowKey: (row: T) => string;
  defaultSort?: { key: string; dir: 'asc' | 'desc' };
  totalLabel?: string;
  expand?: (row: T) => ReactNode;
  empty?: ReactNode;
  maxHeight?: number;
}) {
  const [sort, setSort] = useState(defaultSort);
  const [open, setOpen] = useState<string | null>(null);

  const sorted = useMemo(() => {
    const col = columns.find((x) => x.key === sort?.key);
    if (!sort || !col?.value) return rows;
    const get = col.value;
    return [...rows].sort((a, b) => {
      const d = (get(a) ?? -Infinity) - (get(b) ?? -Infinity);
      return sort.dir === 'asc' ? d : -d;
    });
  }, [rows, columns, sort]);

  const maxima = useMemo(
    () =>
      Object.fromEntries(
        columns.filter((x) => x.bar && x.value).map((x) => [x.key, Math.max(0, ...rows.map((r) => x.value!(r) ?? 0))]),
      ) as Record<string, number>,
    [rows, columns],
  );

  const hasTotal = columns.some((x) => x.total);
  const span = columns.length + (expand ? 1 : 0);

  return (
    <Box sx={{ maxHeight, overflow: 'auto' }}>
      <Table size="small" stickyHeader>
        <TableHead>
          <TableRow>
            {expand && <TableCell sx={{ width: 36, p: 0 }} />}
            {columns.map((col) => (
              <TableCell key={col.key} align={col.align ?? 'left'} sx={{ width: col.width }} sortDirection={sort?.key === col.key ? sort.dir : false}>
                {col.value ? (
                  <TableSortLabel
                    active={sort?.key === col.key}
                    direction={sort?.key === col.key ? sort.dir : 'desc'}
                    onClick={() => setSort((s) => ({ key: col.key, dir: s?.key === col.key && s.dir === 'desc' ? 'asc' : 'desc' }))}
                  >
                    {col.label}
                  </TableSortLabel>
                ) : (
                  col.label
                )}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {sorted.map((row) => {
            const k = rowKey(row);
            const isOpen = open === k;
            return (
              <Fragment key={k}>
                <TableRow hover sx={expand ? { cursor: 'pointer', '& > td': isOpen ? { borderBottom: 0 } : {} } : undefined} onClick={expand ? () => setOpen(isOpen ? null : k) : undefined}>
                  {expand && (
                    <TableCell sx={{ p: 0, pl: 1 }}>
                      <IconButton size="small" aria-label={isOpen ? 'Replier' : 'Déplier'} aria-expanded={isOpen}>
                        {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                      </IconButton>
                    </TableCell>
                  )}
                  {columns.map((col) => (
                    <TableCell key={col.key} align={col.align ?? 'left'}>
                      <Cell row={row} col={col} max={maxima[col.key]} />
                    </TableCell>
                  ))}
                </TableRow>
                {expand && isOpen && (
                  <TableRow>
                    <TableCell colSpan={span} sx={{ bgcolor: c.subtle, py: 1.5, pl: 6 }}>
                      {expand(row)}
                    </TableCell>
                  </TableRow>
                )}
              </Fragment>
            );
          })}
          {rows.length === 0 && (
            <TableRow>
              <TableCell colSpan={span}>
                <Typography variant="body2" color="text.secondary" sx={{ py: 2, textAlign: 'center' }}>
                  {empty}
                </Typography>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
        {hasTotal && rows.length > 0 && (
          <TableBody>
            <TableRow sx={{ '& td': { fontWeight: 700, bgcolor: c.subtle, borderTop: `2px solid ${c.line}`, borderBottom: 0 } }}>
              {expand && <TableCell />}
              {columns.map((col, i) => (
                <TableCell key={col.key} align={col.align ?? 'left'}>
                  {col.total === 'sum' && col.value
                    ? (col.format ?? String)(rows.reduce((s, r) => s + (col.value!(r) ?? 0), 0))
                    : typeof col.total === 'function'
                      ? col.total(rows)
                      : i === 0
                        ? totalLabel
                        : ''}
                </TableCell>
              ))}
            </TableRow>
          </TableBody>
        )}
      </Table>
    </Box>
  );
}

function Cell<T>({ row, col, max }: { row: T; col: MatrixColumn<T>; max?: number }) {
  if (col.render) return <>{col.render(row)}</>;
  const v = col.value?.(row);
  if (v == null) return <>—</>;
  const text = (col.format ?? String)(v);
  const color = col.tone?.(v);
  if (!col.bar) {
    return (
      <Box component="span" sx={{ color, fontWeight: color ? 600 : undefined, whiteSpace: 'nowrap' }}>
        {text}
      </Box>
    );
  }
  const pct = max ? Math.max(0, (v / max) * 100) : 0;
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, justifyContent: 'flex-end', minWidth: 150 }}>
      <Box sx={{ flex: 1, height: 14, bgcolor: 'transparent', display: 'flex', justifyContent: 'flex-start' }}>
        <Box sx={{ width: `${pct}%`, bgcolor: col.bar, opacity: 0.85, borderRadius: '1px' }} />
      </Box>
      <Box component="span" sx={{ minWidth: 64, textAlign: 'right', whiteSpace: 'nowrap', color, fontWeight: color ? 600 : undefined }}>
        {text}
      </Box>
    </Box>
  );
}
