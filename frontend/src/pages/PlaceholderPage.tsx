import { Alert, Paper, Typography } from '@mui/material';

type Props = {
  title: string;
  description: string;
};

export function PlaceholderPage({ title, description }: Props) {
  return (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h5" color="primary" gutterBottom>
        {title}
      </Typography>
      <Typography sx={{ mb: 2 }}>{description}</Typography>
      <Alert severity="info">
        Écran maquette S2 — la fonctionnalité métier sera livrée dans les sprints suivants.
      </Alert>
    </Paper>
  );
}
