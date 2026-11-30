import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#1565A8', dark: '#0D3F6B', contrastText: '#fff' },
    secondary: { main: '#1F7A4C' },
    warning: { main: '#B86E00' },
    error: { main: '#B42318' },
    success: { main: '#1F7A4C' },
    text: { primary: '#0D2137', secondary: '#4A6075' },
    background: { default: '#F3F6F9', paper: '#FFFFFF' },
    divider: '#D7E0EA',
  },
  typography: {
    fontFamily: '"Outfit", system-ui, sans-serif',
    h4: { fontWeight: 700, letterSpacing: '-0.02em' },
    h5: { fontWeight: 650, letterSpacing: '-0.015em' },
    h6: { fontWeight: 600 },
    button: { textTransform: 'none', fontWeight: 600 },
    overline: { letterSpacing: '0.04em', textTransform: 'none', fontWeight: 600 },
  },
  shape: { borderRadius: 6 },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { backgroundColor: 'transparent' },
      },
    },
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          border: '1px solid #D7E0EA',
          backgroundImage: 'none',
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: { borderRadius: 6 },
        contained: { boxShadow: 'none', '&:hover': { boxShadow: 'none' } },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        head: {
          fontFamily: '"IBM Plex Mono", monospace',
          fontSize: '0.75rem',
          fontWeight: 600,
          color: '#4A6075',
          borderBottomColor: '#D7E0EA',
        },
        body: { borderBottomColor: '#E6EDF4' },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { borderRadius: 4, fontWeight: 600 },
      },
    },
    MuiAlert: {
      styleOverrides: {
        root: { borderRadius: 6 },
      },
    },
  },
});
