import {
  Alert,
  Box,
  Button,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import { useAuth } from '../auth/AuthContext';

export function LoginPage() {
  const { user, login } = useAuth();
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
    <Box
      sx={{
        minHeight: '100vh',
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: '1.1fr 0.9fr' },
      }}
    >
      <Box
        sx={{
          display: { xs: 'none', md: 'flex' },
          flexDirection: 'column',
          justifyContent: 'flex-end',
          p: 6,
          background:
            'linear-gradient(165deg, #1B245F 0%, #27348B 55%, #169BC4 140%)',
          color: '#E8EEF4',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            opacity: 0.18,
            backgroundImage:
              'linear-gradient(#169BC4 1px, transparent 1px), linear-gradient(90deg, #169BC4 1px, transparent 1px)',
            backgroundSize: '48px 48px',
            maskImage: 'linear-gradient(180deg, transparent, black 30%)',
          }}
        />
        <Box className="login-rise" sx={{ position: 'relative', maxWidth: 420 }}>
          <Typography className="display" sx={{ fontWeight: 600, fontSize: '3rem', letterSpacing: '-0.03em', color: '#fff', lineHeight: 1 }}>
            AtlasMaint
          </Typography>
          <Typography sx={{ mt: 1.5, fontSize: '1.05rem', lineHeight: 1.5, color: '#D5DCF0', maxWidth: '36ch' }}>
            La salle de contrôle d'AtlasDC. Avant chaque arrêt, la garde dit s'il reste assez d'unités pour tenir la charge.
          </Typography>
          <Stack direction="row" spacing={1} sx={{ mt: 3 }}>
            <Box sx={{ width: 28, height: 8, bgcolor: '#1E8E5A', borderRadius: 1 }} />
            <Box sx={{ width: 28, height: 8, bgcolor: '#C77700', borderRadius: 1 }} />
            <Box sx={{ width: 28, height: 8, bgcolor: '#C62E2E', borderRadius: 1 }} />
          </Stack>
        </Box>
      </Box>

      <Box
        sx={{
          display: 'grid',
          placeItems: 'center',
          p: 3,
          bgcolor: { xs: 'transparent', md: 'rgba(255,255,255,0.55)' },
        }}
      >
        <Box
          className="login-rise"
          component="form"
          onSubmit={onSubmit}
          sx={{
            width: '100%',
            maxWidth: 400,
            p: { xs: 2.5, sm: 3.5 },
            bgcolor: '#fff',
            border: '1px solid #D5DCEA',
          }}
        >
          <Typography variant="h5" sx={{ mb: 0.5 }}>
            Connexion
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
            Technicien, responsable, direction ou administrateur.
          </Typography>
          <Stack spacing={2}>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              fullWidth
            />
            <TextField
              label="Mot de passe"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              fullWidth
            />
            <Button type="submit" variant="contained" disabled={loading} size="large">
              {loading ? 'Connexion…' : 'Se connecter'}
            </Button>
            <Typography className="mono" variant="caption" color="text.secondary">
              *@atlasmaint.local · AtlasMaint2026!
            </Typography>
          </Stack>
        </Box>
      </Box>
    </Box>
  );
}
