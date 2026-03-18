import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import type { ReactNode } from 'react';

import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import VerifyEmailPage from './pages/auth/VerifyEmailPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import NotFoundPage from './pages/NotFoundPage';

import { AppShell } from './components/layout/AppShell';
import AnalystDashboard from './pages/dashboard/AnalystDashboard';
import CommanderDashboard from './pages/dashboard/CommanderDashboard';
import ActionerDashboard from './pages/dashboard/ActionerDashboard';
import CompareImages from './pages/features/CompareImages';

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-2 border-[#005288] border-t-transparent rounded-full animate-spin" />
          <span className="text-gray-600 text-xs tracking-widest uppercase">Authenticating...</span>
        </div>
      </div>
    );
  }
  if (status === 'unauthenticated') {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

function RoleRedirect() {
  const { user, status } = useAuth();
  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-[#005288] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }
  if (status === 'unauthenticated') {
    return <Navigate to="/login" replace />;
  }
  if (user) {
    return <Navigate to={`/dashboard/${user.role}`} replace />;
  }
  return <Navigate to="/login" replace />;
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/verify" element={<VerifyEmailPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />

      {/* Role-based root redirect */}
      <Route path="/" element={<RoleRedirect />} />

      {/* Protected */}
      <Route
        path="/dashboard/analyst"
        element={
          <ProtectedRoute>
            <AppShell breadcrumb="Dashboard">
              <AnalystDashboard />
            </AppShell>
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard/commander"
        element={
          <ProtectedRoute>
            <AppShell breadcrumb="Operations">
              <CommanderDashboard />
            </AppShell>
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard/actioner"
        element={
          <ProtectedRoute>
            <AppShell breadcrumb="My Actions">
              <ActionerDashboard />
            </AppShell>
          </ProtectedRoute>
        }
      />
      <Route
        path="/compare"
        element={
          <ProtectedRoute>
            <AppShell breadcrumb="Imagery Analysis">
              <CompareImages />
            </AppShell>
          </ProtectedRoute>
        }
      />

      {/* 404 */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}
