import { createTheme, type Theme } from '@mui/material/styles';
import { c, font, type ColorMode } from './tokens';

export function createAppTheme(mode: ColorMode): Theme {
  const dark = mode === 'dark';
  return createTheme({
    palette: {
      mode,
      primary: { main: c.petrol, dark: c.petrolDeep, light: c.petrolTint, contrastText: '#fff' },
      secondary: { main: c.graphite },
      info: { main: c.maint },
      warning: { main: c.warn },
      error: { main: c.crit },
      success: { main: c.ok },
      text: { primary: c.ink, secondary: c.muted, disabled: c.off },
      background: { default: c.canvas, paper: c.surface },
      divider: c.line,
      action: { hover: c.hover, selected: c.petrolTint },
    },
    typography: {
      fontFamily: font.sans,
      fontSize: 14,
      h4: { fontSize: '1.5rem', fontWeight: 600, letterSpacing: '-0.01em', lineHeight: 1.25 },
      h5: { fontSize: '1.25rem', fontWeight: 600, letterSpacing: '-0.01em' },
      h6: { fontSize: '0.95rem', fontWeight: 600, lineHeight: 1.4 },
      body1: { fontSize: '0.9375rem' },
      body2: { fontSize: '0.875rem' },
      caption: { fontSize: '0.78rem', lineHeight: 1.45 },
      button: { textTransform: 'none', fontWeight: 600, letterSpacing: 0 },
      overline: { letterSpacing: 0, textTransform: 'none', fontWeight: 600 },
    },
    shape: { borderRadius: 4 },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: { backgroundColor: c.canvas, color: c.ink },
        },
      },
      MuiPaper: {
        defaultProps: { elevation: 0 },
        styleOverrides: {
          root: {
            border: `1px solid ${c.line}`,
            borderRadius: 6,
            backgroundImage: 'none',
          },
        },
      },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: { borderRadius: 4, paddingInline: 14 },
          outlined: {
            borderColor: c.line,
            color: c.ink,
            '&:hover': { borderColor: c.muted, backgroundColor: c.hover },
          },
        },
      },
      MuiToggleButton: {
        styleOverrides: {
          root: {
            textTransform: 'none',
            fontWeight: 600,
            color: c.muted,
            borderColor: c.line,
            paddingInline: 12,
            '&.Mui-selected': { color: '#fff', backgroundColor: dark ? c.petrol : c.graphite },
            '&.Mui-selected:hover': { backgroundColor: dark ? c.petrolDeep : c.graphiteSoft },
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: 4,
            '& .MuiOutlinedInput-notchedOutline': { borderColor: c.line },
            '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: c.muted },
          },
        },
      },
      MuiTableCell: {
        styleOverrides: {
          head: {
            fontSize: '0.78rem',
            fontWeight: 600,
            color: c.muted,
            backgroundColor: c.subtle,
            borderBottomColor: c.line,
            paddingTop: 9,
            paddingBottom: 9,
            whiteSpace: 'nowrap',
            position: 'sticky',
            top: 0,
            zIndex: 1,
          },
          body: {
            borderBottomColor: c.lineSoft,
            paddingTop: 9,
            paddingBottom: 9,
            fontVariantNumeric: 'tabular-nums',
          },
        },
      },
      MuiTableRow: {
        styleOverrides: {
          root: {
            '&.MuiTableRow-hover:hover': { backgroundColor: c.hover },
            '&:last-child td': { borderBottom: 0 },
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: { borderRadius: 4, fontWeight: 600 },
        },
      },
      MuiAlert: {
        styleOverrides: {
          root: { borderRadius: 6, alignItems: 'center' },
        },
        variants: dark
          ? [
              {
                props: { variant: 'standard', severity: 'success' },
                style: { backgroundColor: '#1A2E22', border: '1px solid #2F5A3A', color: '#B7DFC0' },
              },
              {
                props: { variant: 'standard', severity: 'warning' },
                style: { backgroundColor: '#2E2416', border: '1px solid #6B4E1E', color: '#E8C98A' },
              },
              {
                props: { variant: 'standard', severity: 'error' },
                style: { backgroundColor: '#2E1A16', border: '1px solid #6B2E22', color: '#E8A898' },
              },
              {
                props: { variant: 'standard', severity: 'info' },
                style: { backgroundColor: c.subtle, border: `1px solid ${c.line}`, color: c.ink },
              },
            ]
          : [
              {
                props: { variant: 'standard', severity: 'success' },
                style: { backgroundColor: '#EEF4EF', border: '1px solid #CFE0D2', color: '#24502D' },
              },
              {
                props: { variant: 'standard', severity: 'warning' },
                style: { backgroundColor: '#F8F1E6', border: '1px solid #E8D4B3', color: '#6B430A' },
              },
              {
                props: { variant: 'standard', severity: 'error' },
                style: { backgroundColor: '#F7ECEA', border: '1px solid #E6C7C1', color: '#6E2013' },
              },
              {
                props: { variant: 'standard', severity: 'info' },
                style: { backgroundColor: c.subtle, border: `1px solid ${c.line}`, color: c.ink },
              },
            ],
      },
      MuiTooltip: {
        styleOverrides: {
          tooltip: {
            backgroundColor: dark ? '#0E1314' : c.graphite,
            fontSize: '0.78rem',
            fontWeight: 500,
            borderRadius: 4,
            padding: '6px 10px',
          },
        },
      },
      MuiDialog: {
        styleOverrides: { paper: { borderRadius: 6 } },
      },
      MuiTab: {
        styleOverrides: { root: { textTransform: 'none', fontWeight: 600, minHeight: 44 } },
      },
      MuiTabs: {
        styleOverrides: { root: { minHeight: 44 }, indicator: { height: 2 } },
      },
    },
  });
}
