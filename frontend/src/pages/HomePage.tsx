import { Alert, List, ListItem, ListItemText, Paper, Stack, Typography } from '@mui/material';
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
          Livrable J2 prêt : authentification JWT, navigation par rôles, et maquettes métier
          (données fictives AtlasDC / scénario CRAH-12).
        </Typography>
        <Alert severity="success">
          Rôles actifs : {user?.roles.join(', ')}. Mot de passe démo : AtlasMaint2026!
        </Alert>
        <Typography variant="subtitle1" color="primary">
          Parcours démo demain
        </Typography>
        <List dense>
          <ListItem>
            <ListItemText primary="1. Connexion technicien → Patrimoine (groupe CRAH-SI2)" />
          </ListItem>
          <ListItem>
            <ListItemText primary="2. Ordres de travail → Démarrer OT-2026-0142 (ORANGE) puis OT bloqué (ROUGE)" />
          </ListItem>
          <ListItem>
            <ListItemText primary="3. Assistant IA → réponse citée + refus motivé" />
          </ListItem>
          <ListItem>
            <ListItemText primary="4. Compte direction → Dashboards (KPI continuité)" />
          </ListItem>
        </List>
      </Stack>
    </Paper>
  );
}
