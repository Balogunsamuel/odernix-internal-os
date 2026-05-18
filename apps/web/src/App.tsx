import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from '@/components/shared/Layout';
import { ProtectedRoute } from '@/components/shared/ProtectedRoute';
import { ErrorBoundary } from '@/components/shared/ErrorBoundary';
import { Toaster } from '@/components/ui/toaster';
import { LoginPage } from '@/features/auth/LoginPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { ReportsPage } from '@/features/reports/ReportsPage';
import { SiteLogsPage } from '@/features/site-logs/SiteLogsPage';
import { ProductionPage } from '@/features/production/ProductionPage';
import { ResourcePlansPage } from '@/features/resource-plans/ResourcePlansPage';
import { ActionItemsPage } from '@/features/action-items/ActionItemsPage';
import { UsersPage } from '@/features/users/UsersPage';
import { useAuthStore } from '@/store/auth';

function App() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return (
    <BrowserRouter>
      <ErrorBoundary>
        <Routes>
          {/* Public routes */}
          <Route
            path="/login"
            element={isAuthenticated ? <Navigate to="/" replace /> : <LoginPage />}
          />

          {/* Protected routes */}
          <Route
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route path="/" element={<ErrorBoundary><DashboardPage /></ErrorBoundary>} />
            <Route path="/reports" element={<ErrorBoundary><ReportsPage /></ErrorBoundary>} />
            <Route path="/site-logs" element={<ErrorBoundary><SiteLogsPage /></ErrorBoundary>} />
            <Route path="/production" element={<ErrorBoundary><ProductionPage /></ErrorBoundary>} />
            <Route path="/resource-plans" element={<ErrorBoundary><ResourcePlansPage /></ErrorBoundary>} />
            <Route path="/actions" element={<ErrorBoundary><ActionItemsPage /></ErrorBoundary>} />
            <Route
              path="/users"
              element={
                <ProtectedRoute allowedRoles={['ADMIN', 'MD']}>
                  <ErrorBoundary><UsersPage /></ErrorBoundary>
                </ProtectedRoute>
              }
            />
          </Route>

          {/* Catch all */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <Toaster />
      </ErrorBoundary>
    </BrowserRouter>
  );
}

export default App;
