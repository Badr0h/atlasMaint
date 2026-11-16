import { Alert, Paper, Stack, Typography } from '@mui/material';
import { useAuth } from '../auth/AuthContext';

export function HomePage() {
  const { user } = useAuth();

  return (
    <Paper sx={{ p: 3 }}>
      <Stack spacing={2}>
        <Typography variant="h5" color="primary">
          Bienvenue, {user?.fullName}
        </Typography>
        <Typography>
          Socle AtlasMaint opérationnel : authentification JWT, contrôle d&apos;accès par rôles,
          et navigation adaptée au profil.
        </Typography>
        <Alert severity="success">
          Rôles actifs : {user?.roles.join(', ')}. Scénario fil rouge à venir : CRAH-12 +
          garde-fou de redondance.
        </Alert>
      </Stack>
    </Paper>
  );
}
