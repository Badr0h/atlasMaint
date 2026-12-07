import { CssBaseline, ThemeProvider } from '@mui/material';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useAuth } from '../auth/AuthContext';
import { createAppTheme } from '../theme';
import { setColorMode, type ColorMode } from '../tokens';

const STORAGE_KEY = 'atlasmaint.theme';

type ThemeModeContextValue = {
  mode: ColorMode;
  setMode: (mode: ColorMode) => Promise<void>;
  toggleMode: () => Promise<void>;
};

const ThemeModeContext = createContext<ThemeModeContextValue | undefined>(undefined);

function readStoredMode(): ColorMode {
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw === 'dark' ? 'dark' : 'light';
}

function toMode(theme: string | undefined | null): ColorMode {
  return theme === 'DARK' ? 'dark' : 'light';
}

export function ThemeModeProvider({ children }: { children: ReactNode }) {
  const { user, updateProfile } = useAuth();
  const [mode, setModeState] = useState<ColorMode>(() =>
    user?.theme ? toMode(user.theme) : readStoredMode(),
  );

  useEffect(() => {
    if (user?.theme) {
      setModeState(toMode(user.theme));
    }
  }, [user?.theme]);

  useEffect(() => {
    setColorMode(mode);
    localStorage.setItem(STORAGE_KEY, mode);
  }, [mode]);

  const setMode = useCallback(
    async (next: ColorMode) => {
      setModeState(next);
      setColorMode(next);
      localStorage.setItem(STORAGE_KEY, next);
      if (user) {
        try {
          await updateProfile({ theme: next === 'dark' ? 'DARK' : 'LIGHT' });
        } catch {
          /* le choix local reste appliqué même si l'API échoue */
        }
      }
    },
    [user, updateProfile],
  );

  const toggleMode = useCallback(async () => {
    await setMode(mode === 'dark' ? 'light' : 'dark');
  }, [mode, setMode]);

  setColorMode(mode);
  const theme = useMemo(() => createAppTheme(mode), [mode]);
  const value = useMemo(() => ({ mode, setMode, toggleMode }), [mode, setMode, toggleMode]);

  return (
    <ThemeModeContext.Provider value={value}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </ThemeModeContext.Provider>
  );
}

export function useThemeMode() {
  const ctx = useContext(ThemeModeContext);
  if (!ctx) {
    throw new Error('useThemeMode must be used within ThemeModeProvider');
  }
  return ctx;
}
