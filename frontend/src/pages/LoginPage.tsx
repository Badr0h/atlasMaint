import { Alert, Box, Button, IconButton, Stack, TextField, Tooltip, Typography } from '@mui/material';
import { Moon, Sun } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { Mark } from '../layout/AppShell';
import { useThemeMode } from '../theme/ThemeModeContext';
import { c } from '../tokens';

/** Illustration statique : groupes de redondance du site, une cellule par unité. */
const SITE: { code: string; units: ('ok' | 'spare' | 'maint')[] }[] = [
  { code: 'UPS-2N', units: ['ok', 'spare'] },
  { code: 'GE-N1', units: ['ok', 'ok', 'spare'] },
  { code: 'CHL-N1', units: ['ok', 'ok', 'maint'] },
  { code: 'CRAH-SI1', units: ['ok', 'ok', 'ok', 'spare'] },
  { code: 'CRAH-SI2', units: ['ok', 'ok', 'ok', 'ok', 'ok', 'spare'] },
];

const UNIT_FILL = { ok: c.petrolBright, spare: 'transparent', maint: c.maintOnDark } as const;

export function LoginPage() {
  const { user, login } = useAuth();
  const { mode, toggleMode } = useThemeMode();
  const navigate = useNavigate();
  const [email, setEmail] = useState('technicien@atlasmaint.local');
  const [password, setPassword] = useState('AtlasMaint2026!');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (user) {
    return <Navigate to="/" replace />;
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Connexion impossible. Vérifiez que l'API est démarrée.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1fr) minmax(420px, 0.8fr)' } }}>
      <Box
        sx={{
          display: { xs: 'none', md: 'flex' },
          flexDirection: 'column',
          justifyContent: 'space-between',
          p: 6,
          bgcolor: c.graphite,
          color: c.onDark,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
          <Mark size={26} />
          <Typography sx={{ fontWeight: 700, fontSize: '1.15rem', color: '#fff', fontStretch: '92%' }}>AtlasMaint</Typography>
        </Box>

        <Box sx={{ maxWidth: 520 }}>
          <Typography component="h1" sx={{ fontSize: '2.25rem', fontWeight: 600, fontStretch: '88%', lineHeight: 1.15, color: '#fff', letterSpacing: '-0.01em' }}>
            Maintenance du data center AtlasDC
          </Typography>
          <Typography sx={{ mt: 2, fontSize: '1rem', lineHeight: 1.6, maxWidth: '44ch' }}>
            Avant chaque arrêt d'équipement, AtlasMaint vérifie qu'il reste assez d'unités en service pour tenir la charge.
          </Typography>

          <Box sx={{ mt: 5, display: 'grid', gridTemplateColumns: 'auto 1fr', columnGap: 2.5, rowGap: 1.25, alignItems: 'center' }} aria-hidden>
            {SITE.map((g) => (
              <Box key={g.code} sx={{ display: 'contents' }}>
                <Typography sx={{ fontSize: '0.78rem', fontWeight: 600, color: c.onDarkMuted }}>{g.code}</Typography>
                <Box sx={{ display: 'flex', gap: '4px' }}>
                  {g.units.map((u, i) => (
                    <Box
                      key={i}
                      sx={{ width: 10, height: 22, borderRadius: '2px', bgcolor: UNIT_FILL[u], border: u === 'spare' ? `1.5px solid ${c.petrolBright}` : 'none' }}
                    />
                  ))}
                </Box>
              </Box>
            ))}
          </Box>
          <Box sx={{ mt: 2, display: 'flex', gap: 2.5, fontSize: '0.75rem', color: c.onDarkMuted }} aria-hidden>
            <Legend fill={c.petrolBright} label="En service" />
            <Legend outline label="Secours" />
            <Legend fill={c.maintOnDark} label="En maintenance" />
          </Box>
        </Box>

        <Typography sx={{ fontSize: '0.75rem', color: c.onDarkFaint }}>AtlasDC, Casablanca. Site Tier III.</Typography>
      </Box>

      <Box sx={{ display: 'grid', placeItems: 'center', p: 3, bgcolor: c.surface, position: 'relative' }}>
        <Tooltip title={mode === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}>
          <IconButton
            aria-label={mode === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}
            onClick={() => void toggleMode()}
            sx={{ position: 'absolute', top: 16, right: 16, color: c.muted }}
          >
            {mode === 'dark' ? <Sun size={18} strokeWidth={1.75} /> : <Moon size={18} strokeWidth={1.75} />}
          </IconButton>
        </Tooltip>
        <Box component="form" onSubmit={onSubmit} sx={{ width: '100%', maxWidth: 360 }}>
          <Box sx={{ display: { xs: 'flex', md: 'none' }, alignItems: 'center', gap: 1, mb: 4 }}>
            <Box sx={{ bgcolor: c.graphite, p: 0.75, borderRadius: 1, display: 'flex' }}>
              <Mark size={18} />
            </Box>
            <Typography sx={{ fontWeight: 700 }}>AtlasMaint</Typography>
          </Box>
          <Typography variant="h5" component="h2">
            Connexion
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, mb: 3 }}>
            Utilisez votre adresse professionnelle AtlasMaint.
          </Typography>
          <Stack spacing={2}>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required fullWidth autoComplete="username" />
            <TextField
              label="Mot de passe"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              fullWidth
              autoComplete="current-password"
            />
            <Button type="submit" variant="contained" disabled={loading} size="large" sx={{ py: 1.1 }}>
              {loading ? 'Connexion…' : 'Se connecter'}
            </Button>
          </Stack>
          <Box sx={{ mt: 4, pt: 2, borderTop: `1px solid ${c.lineSoft}` }}>
            <Typography variant="caption" color="text.secondary" component="p" sx={{ m: 0 }}>
              Comptes de démonstration : technicien, responsable, direction ou admin @atlasmaint.local, mot de passe AtlasMaint2026!
            </Typography>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}

function Legend({ fill, outline, label }: { fill?: string; outline?: boolean; label: string }) {
  return (
    <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}>
      <Box component="span" sx={{ width: 8, height: 14, borderRadius: '2px', bgcolor: fill ?? 'transparent', border: outline ? `1.5px solid ${c.petrolBright}` : 'none' }} />
      {label}
    </Box>
  );
}
