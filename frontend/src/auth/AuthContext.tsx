import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  loginRequest,
  meRequest,
  UNAUTHORIZED_EVENT,
  updateProfileRequest,
  type AuthUser,
  type Profile,
  type UpdateProfilePayload,
} from '../api/client';

const STORAGE_KEY = 'atlasmaint.auth';

type AuthContextValue = {
  user: AuthUser | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  hasAnyRole: (...roles: string[]) => boolean;
  refreshProfile: () => Promise<Profile | null>;
  updateProfile: (payload: UpdateProfilePayload) => Promise<Profile>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function loadStoredUser(): AuthUser | null {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as AuthUser;
    return {
      ...parsed,
      theme: parsed.theme === 'DARK' ? 'DARK' : 'LIGHT',
    };
  } catch {
    return null;
  }
}

function persist(user: AuthUser | null) {
  if (user) localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
  else localStorage.removeItem(STORAGE_KEY);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => loadStoredUser());

  const applyProfile = useCallback((current: AuthUser, profile: Profile): AuthUser => {
    const next: AuthUser = {
      ...current,
      id: profile.id,
      email: profile.email,
      fullName: profile.fullName,
      roles: profile.roles,
      theme: profile.theme === 'DARK' ? 'DARK' : 'LIGHT',
    };
    persist(next);
    setUser(next);
    return next;
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const authUser = await loginRequest(email, password);
    const profile = await meRequest(authUser.token);
    const next: AuthUser = {
      ...authUser,
      id: profile.id,
      fullName: profile.fullName,
      roles: profile.roles,
      theme: profile.theme === 'DARK' ? 'DARK' : 'LIGHT',
    };
    persist(next);
    setUser(next);
  }, []);

  const logout = useCallback(() => {
    persist(null);
    setUser(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!user?.token) return null;
    const profile = await meRequest(user.token);
    applyProfile(user, profile);
    return profile;
  }, [user, applyProfile]);

  const updateProfile = useCallback(
    async (payload: UpdateProfilePayload) => {
      if (!user?.token) {
        throw new Error('Non connecté');
      }
      const profile = await updateProfileRequest(user.token, payload);
      applyProfile(user, profile);
      return profile;
    },
    [user, applyProfile],
  );

  useEffect(() => {
    window.addEventListener(UNAUTHORIZED_EVENT, logout);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, logout);
  }, [logout]);

  useEffect(() => {
    if (!user?.token) return;
    let cancelled = false;
    meRequest(user.token)
      .then((profile) => {
        if (!cancelled) applyProfile(user, profile);
      })
      .catch(() => {
        /* token expiré : l'événement 401 gère la déconnexion */
      });
    return () => {
      cancelled = true;
    };
    // Une seule hydratation au montage de session.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.token]);

  const hasAnyRole = useCallback(
    (...roles: string[]) => {
      if (!user) return false;
      return roles.some((role) => user.roles.includes(role));
    },
    [user],
  );

  const value = useMemo(
    () => ({ user, login, logout, hasAnyRole, refreshProfile, updateProfile }),
    [user, login, logout, hasAnyRole, refreshProfile, updateProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
