import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
  palette: {
    primary: { main: '#1F3864' },
    secondary: { main: '#C55A11' },
    background: { default: '#F4F7FB' },
  },
  typography: {
    fontFamily: '"Segoe UI", Calibri, Arial, sans-serif',
  },
  shape: { borderRadius: 8 },
});
