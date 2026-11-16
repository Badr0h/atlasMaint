import { CssBaseline, ThemeProvider } from '@mui/material';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext';
import { ProtectedRoute } from './auth/ProtectedRoute';
import { AppShell } from './layout/AppShell';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { PlaceholderPage } from './pages/PlaceholderPage';
import { theme } from './theme';

export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route element={<ProtectedRoute />}>
              <Route element={<AppShell />}>
                <Route index element={<HomePage />} />
                <Route
                  path="patrimoine"
                  element={
                    <PlaceholderPage
                      title="Patrimoine"
                      description="Hiérarchie site / zone / équipement / composant et groupes de redondance."
                    />
                  }
                />
                <Route
                  path="ordres"
                  element={
                    <PlaceholderPage
                      title="Ordres de travail"
                      description="Cycle de vie des OT, démarrage avec contrôle de redondance, clôture."
                    />
                  }
                />
                <Route
                  path="assistant"
                  element={
                    <PlaceholderPage
                      title="Assistant IA"
                      description="Chat RAG local (Ollama) avec citations et refus motivé."
                    />
                  }
                />
                <Route
                  path="dashboards"
                  element={
                    <PlaceholderPage
                      title="Dashboards"
                      description="Indicateurs MTBF / MTTR et heures de redondance dégradée (Power BI)."
                    />
                  }
                />
                <Route
                  path="admin"
                  element={
                    <PlaceholderPage
                      title="Administration"
                      description="Utilisateurs, rôles, corpus documentaire et paramétrage."
                    />
                  }
                />
              </Route>
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
