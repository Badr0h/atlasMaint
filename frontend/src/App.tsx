import { CssBaseline, ThemeProvider } from '@mui/material';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext';
import { DASHBOARD_ROLES, FIELD_ROLES, MANAGE_ROLES, ProtectedRoute, RequireRole } from './auth/ProtectedRoute';
import { AppShell } from './layout/AppShell';
import { AdminPage } from './pages/AdminPage';
import { AssistantPage } from './pages/AssistantPage';
import { AuditPage } from './pages/AuditPage';
import { DashboardsPage } from './pages/DashboardsPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { PatrimoinePage } from './pages/PatrimoinePage';
import { PreventivePage } from './pages/PreventivePage';
import { StockPage } from './pages/StockPage';
import { WorkOrdersPage } from './pages/WorkOrdersPage';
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
                <Route element={<RequireRole roles={FIELD_ROLES} />}>
                  <Route path="patrimoine" element={<PatrimoinePage />} />
                  <Route path="ordres" element={<WorkOrdersPage />} />
                  <Route path="preventif" element={<PreventivePage />} />
                  <Route path="stock" element={<StockPage />} />
                  <Route path="assistant" element={<AssistantPage />} />
                </Route>
                <Route element={<RequireRole roles={DASHBOARD_ROLES} />}>
                  <Route path="dashboards" element={<DashboardsPage />} />
                </Route>
                <Route element={<RequireRole roles={MANAGE_ROLES} />}>
                  <Route path="audit" element={<AuditPage />} />
                </Route>
                <Route element={<RequireRole roles={['ADMIN']} />}>
                  <Route path="admin" element={<AdminPage />} />
                </Route>
              </Route>
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
