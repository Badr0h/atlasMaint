import {
  Alert,
  Box,
  Button,
  Paper,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import { Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ApiError } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { fmt, Mono, PageHeader, Section } from '../components/ui';
import { useThemeMode } from '../theme/ThemeModeContext';
import { c } from '../tokens';

const ROLE_LABELS: Record<string, string> = {
  TECHNICIAN: 'Technicien',
  MAINTENANCE_MANAGER: 'Responsable maintenance',
  ADMIN: 'Administrateur',
  DIRECTION: 'Direction',
};

export function ProfilePage() {
  const { user, updateProfile, refreshProfile } = useAuth();
  const { mode, setMode } = useThemeMode();
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [createdAt, setCreatedAt] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [flash, setFlash] = useState<{ text: string; severity: 'success' | 'error' } | null>(null);

  useEffect(() => {
    setFullName(user?.fullName ?? '');
  }, [user?.fullName]);

  useEffect(() => {
    let cancelled = false;
    refreshProfile()
      .then((profile) => {
        if (!cancelled && profile) setCreatedAt(profile.createdAt);
      })
      .catch(() => {
        /* ignore */
      });
    return () => {
      cancelled = true;
    };
  }, [refreshProfile]);

  async function saveName() {
    setFlash(null);
    setSavingProfile(true);
    try {
      await updateProfile({ fullName: fullName.trim() });
      setFlash({ text: 'Nom enregistré.', severity: 'success' });
    } catch (e) {
      setFlash({ text: e instanceof ApiError ? e.message : (e as Error).message, severity: 'error' });
    } finally {
      setSavingProfile(false);
    }
  }

  async function savePassword() {
    setFlash(null);
    if (newPassword !== confirmPassword) {
      setFlash({ text: 'La confirmation ne correspond pas au nouveau mot de passe.', severity: 'error' });
      return;
    }
    setSavingPassword(true);
    try {
      await updateProfile({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setFlash({ text: 'Mot de passe modifié.', severity: 'success' });
    } catch (e) {
      setFlash({ text: e instanceof ApiError ? e.message : (e as Error).message, severity: 'error' });
    } finally {
      setSavingPassword(false);
    }
  }

  const nameDirty = fullName.trim() !== (user?.fullName ?? '') && fullName.trim().length >= 2;
  const passwordReady =
    currentPassword.length > 0 && newPassword.length >= 8 && newPassword === confirmPassword;

  return (
    <Stack spacing={2.5}>
      <PageHeader
        title="Mon profil"
        subtitle="Vos informations de compte et la préférence d'affichage (clair ou sombre)."
      />

      {flash && (
        <Alert severity={flash.severity} onClose={() => setFlash(null)}>
          {flash.text}
        </Alert>
      )}

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' } }}>
        <Section title="Compte" padded>
          <Stack spacing={2}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box
                aria-hidden
                sx={{
                  width: 48,
                  height: 48,
                  borderRadius: '50%',
                  bgcolor: c.petrol,
                  color: '#fff',
                  display: 'grid',
                  placeItems: 'center',
                  fontWeight: 600,
                }}
              >
                {initials(user?.fullName)}
              </Box>
              <Box>
                <Typography variant="h6">{user?.fullName}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {(user?.roles ?? []).map((r) => ROLE_LABELS[r] ?? r).join(', ')}
                </Typography>
              </Box>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">
                Email
              </Typography>
              <Typography>
                <Mono>{user?.email}</Mono>
              </Typography>
            </Box>
            {createdAt && (
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Compte créé
                </Typography>
                <Typography variant="body2">{fmt.dateTime(createdAt)}</Typography>
              </Box>
            )}
            <TextField
              label="Nom complet"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              fullWidth
            />
            <Box>
              <Button variant="contained" disabled={!nameDirty || savingProfile} onClick={saveName}>
                Enregistrer le nom
              </Button>
            </Box>
          </Stack>
        </Section>

        <Stack spacing={2}>
          <Section title="Apparence" padded>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
              Le choix est enregistré sur votre compte et repris à la prochaine connexion.
            </Typography>
            <ToggleButtonGroup
              exclusive
              size="small"
              value={mode}
              onChange={(_, value: 'light' | 'dark' | null) => value && void setMode(value)}
              aria-label="Thème d'interface"
            >
              <ToggleButton value="light">
                <Sun size={16} strokeWidth={1.75} style={{ marginRight: 8 }} />
                Clair
              </ToggleButton>
              <ToggleButton value="dark">
                <Moon size={16} strokeWidth={1.75} style={{ marginRight: 8 }} />
                Sombre
              </ToggleButton>
            </ToggleButtonGroup>
          </Section>

          <Section title="Mot de passe" padded>
            <Stack spacing={2}>
              <TextField
                label="Mot de passe actuel"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
                fullWidth
              />
              <TextField
                label="Nouveau mot de passe"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                helperText="8 caractères minimum"
                autoComplete="new-password"
                fullWidth
              />
              <TextField
                label="Confirmer le nouveau mot de passe"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                fullWidth
              />
              <Box>
                <Button
                  variant="contained"
                  disabled={!passwordReady || savingPassword}
                  onClick={savePassword}
                >
                  Changer le mot de passe
                </Button>
              </Box>
            </Stack>
          </Section>
        </Stack>
      </Box>

      <Paper sx={{ p: 2 }}>
        <Typography variant="body2" color="text.secondary">
          Si vous avez oublié votre mot de passe, demandez à un administrateur de le réinitialiser depuis
          Administration → Utilisateurs.
        </Typography>
      </Paper>
    </Stack>
  );
}

function initials(name?: string) {
  if (!name) return '';
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
}
