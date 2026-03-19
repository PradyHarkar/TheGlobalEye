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
import AnalyzeFootagePage from './pages/features/AnalyzeFootagePage';
import TestModelPage from './pages/features/TestModelPage';
import InspectionDetailPage from './pages/features/InspectionDetailPage';

// Analyst pages
import DataSourcesPage from './pages/analyst/DataSourcesPage';
import InsightsConfigPage from './pages/analyst/InsightsConfigPage';
import UploadDataPage from './pages/analyst/UploadDataPage';

// Commander pages
import LiveIssuesPage from './pages/commander/LiveIssuesPage';
import ReportsPage from './pages/commander/ReportsPage';

// Actioner pages
import MyActionsPage from './pages/actioner/MyActionsPage';
import HistoryPage from './pages/actioner/HistoryPage';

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

      {/* Protected — Dashboards */}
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

      {/* Protected — Analyst */}
      <Route
        path="/data-sources"
        element={
          <ProtectedRoute>
            <AppShell breadcrumb="Data Sources">
              <DataSourcesPage />
            </AppShell>
          </ProtectedRoute>
        }
      />
      <Route
        path="/insights-config"
        element={
          <ProtectedRoute>
            <AppShell breadcrumb="Insights Configuration">
              <InsightsConfigPage />
            </AppShell>
          </ProtectedRoute>
        }
      />
      <Route
        path="/upload"
        element={
          <ProtectedRoute>
            <AppShell breadcrumb="Upload Data">
              <UploadDataPage />
            </AppShell>
          </ProtectedRoute>
        }
      />

      {/* Protected — Commander */}
      <Route
        path="/issues"
        element={
          <ProtectedRoute>
            <AppShell breadcrumb="Live Issues">
              <LiveIssuesPage />
            </AppShell>
          </ProtectedRoute>
        }
      />
      <Route
        path="/reports"
        element={
          <ProtectedRoute>
            <AppShell breadcrumb="Reports">
              <ReportsPage />
            </AppShell>
          </ProtectedRoute>
        }
      />

      {/* Protected — Actioner */}
      <Route
        path="/actions"
        element={
          <ProtectedRoute>
            <AppShell breadcrumb="My Actions">
              <MyActionsPage />
            </AppShell>
          </ProtectedRoute>
        }
      />
      <Route
        path="/history"
        element={
          <ProtectedRoute>
            <AppShell breadcrumb="Action History">
              <HistoryPage />
            </AppShell>
          </ProtectedRoute>
        }
      />

      {/* Protected — ML / Detection */}
      <Route
        path="/analyze-footage"
        element={
          <ProtectedRoute>
            <AppShell breadcrumb="Analyze Footage">
              <AnalyzeFootagePage />
            </AppShell>
          </ProtectedRoute>
        }
      />
      <Route
        path="/test-model"
        element={
          <ProtectedRoute>
            <AppShell breadcrumb="Test Model">
              <TestModelPage />
            </AppShell>
          </ProtectedRoute>
        }
      />
      <Route
        path="/inspections/:inspectionId"
        element={
          <ProtectedRoute>
            <AppShell breadcrumb="Inspection Report">
              <InspectionDetailPage />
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
