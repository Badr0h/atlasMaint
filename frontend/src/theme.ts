import { createTheme } from '@mui/material/styles';

const condensed = '"IBM Plex Sans Condensed", "IBM Plex Sans", sans-serif';

export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#27348B', dark: '#1B245F', contrastText: '#fff' },
    secondary: { main: '#169BC4' },
    info: { main: '#169BC4' },
    warning: { main: '#C77700' },
    error: { main: '#C62E2E' },
    success: { main: '#1E8E5A' },
    text: { primary: '#1A2238', secondary: '#4E5872' },
    background: { default: '#F4F6FA', paper: '#FFFFFF' },
    divider: '#D5DCEA',
  },
  typography: {
    fontFamily: '"IBM Plex Sans", system-ui, sans-serif',
    h4: { fontFamily: condensed, fontWeight: 600, letterSpacing: '-0.02em' },
    h5: { fontFamily: condensed, fontWeight: 600, letterSpacing: '-0.015em' },
    h6: { fontFamily: condensed, fontWeight: 600 },
    button: { textTransform: 'none', fontWeight: 600 },
    overline: { letterSpacing: '0.01em', textTransform: 'none', fontWeight: 600 },
  },
  shape: { borderRadius: 8 },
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
          border: '1px solid #D5DCEA',
          backgroundImage: 'none',
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: { borderRadius: 8 },
        contained: { boxShadow: 'none', '&:hover': { boxShadow: 'none' } },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        head: {
          fontSize: '0.75rem',
          fontWeight: 600,
          color: '#4E5872',
          backgroundColor: '#F7F8FC',
          borderBottomColor: '#D5DCEA',
          position: 'sticky',
          top: 0,
          zIndex: 1,
        },
        body: { borderBottomColor: '#EEF1F6' },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { borderRadius: 6, fontWeight: 600 },
      },
    },
    MuiAlert: {
      styleOverrides: {
        root: { borderRadius: 8 },
      },
    },
  },
});
