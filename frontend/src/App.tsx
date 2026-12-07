import { lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext';
import { DASHBOARD_ROLES, FIELD_ROLES, MANAGE_ROLES, ProtectedRoute, RequireRole } from './auth/ProtectedRoute';
import { AppShell } from './layout/AppShell';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { ThemeModeProvider } from './theme/ThemeModeContext';

const AdminPage = lazy(() => import('./pages/AdminPage').then((m) => ({ default: m.AdminPage })));
const AssistantPage = lazy(() => import('./pages/AssistantPage').then((m) => ({ default: m.AssistantPage })));
const AuditPage = lazy(() => import('./pages/AuditPage').then((m) => ({ default: m.AuditPage })));
const DashboardsPage = lazy(() => import('./pages/DashboardsPage').then((m) => ({ default: m.DashboardsPage })));
const PatrimoinePage = lazy(() => import('./pages/PatrimoinePage').then((m) => ({ default: m.PatrimoinePage })));
const PreventivePage = lazy(() => import('./pages/PreventivePage').then((m) => ({ default: m.PreventivePage })));
const ProfilePage = lazy(() => import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const StockPage = lazy(() => import('./pages/StockPage').then((m) => ({ default: m.StockPage })));
const WorkOrdersPage = lazy(() => import('./pages/WorkOrdersPage').then((m) => ({ default: m.WorkOrdersPage })));

export default function App() {
  return (
    <AuthProvider>
      <ThemeModeProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route element={<ProtectedRoute />}>
              <Route element={<AppShell />}>
                <Route index element={<HomePage />} />
                <Route path="profil" element={<ProfilePage />} />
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
      </ThemeModeProvider>
    </AuthProvider>
  );
}
