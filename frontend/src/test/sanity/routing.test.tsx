import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, act, waitFor } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from '../../contexts/AuthContext'

vi.mock('aws-amplify/auth', () => ({
  signIn: vi.fn(),
  signUp: vi.fn(),
  signOut: vi.fn(),
  confirmSignUp: vi.fn(),
  resetPassword: vi.fn(),
  confirmResetPassword: vi.fn(),
  resendSignUpCode: vi.fn(),
  getCurrentUser: vi.fn().mockRejectedValue(new Error('No user')),
  fetchUserAttributes: vi.fn().mockResolvedValue({}),
}))

vi.mock('../../aws-exports', () => ({
  default: {},
}))

vi.mock('aws-amplify', () => ({
  Amplify: { configure: vi.fn() },
}))

// Mock complex dashboard pages to keep tests lightweight
vi.mock('../../pages/dashboard/AnalystDashboard', () => ({
  default: () => <div>Analyst Dashboard</div>,
}))
vi.mock('../../pages/dashboard/CommanderDashboard', () => ({
  default: () => <div>Commander Dashboard</div>,
}))
vi.mock('../../pages/dashboard/ActionerDashboard', () => ({
  default: () => <div>Actioner Dashboard</div>,
}))
vi.mock('../../pages/features/CompareImages', () => ({
  default: () => <div>Compare Images</div>,
}))
vi.mock('../../components/layout/AppShell', () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}))

describe('Sanity: Route structure', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('LoginPage renders at /login route', async () => {
    const LoginPage = (await import('../../pages/auth/LoginPage')).default

    await act(async () => {
      render(
        <MemoryRouter initialEntries={['/login']}>
          <AuthProvider>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
            </Routes>
          </AuthProvider>
        </MemoryRouter>
      )
    })

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /global-eye/i })).toBeInTheDocument()
    })
  })

  it('NotFoundPage renders for unknown routes', async () => {
    const NotFoundPage = (await import('../../pages/NotFoundPage')).default

    await act(async () => {
      render(
        <MemoryRouter initialEntries={['/some/unknown/route']}>
          <Routes>
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </MemoryRouter>
      )
    })

    // NotFoundPage shows "Signal Lost" and "404"
    expect(screen.getByText('Signal Lost')).toBeInTheDocument()
    expect(screen.getByText('404')).toBeInTheDocument()
  })

  it('protected routes redirect to /login when not authenticated', async () => {
    // Import App which contains ProtectedRoute
    const App = (await import('../../App')).default

    await act(async () => {
      render(
        <MemoryRouter initialEntries={['/dashboard/analyst']}>
          <App />
        </MemoryRouter>
      )
    })

    // After auth check resolves (getCurrentUser throws → unauthenticated),
    // the ProtectedRoute should redirect to /login
    await waitFor(() => {
      // LoginPage should now be visible — check for "Global-Eye" heading
      expect(screen.getByRole('heading', { name: /global-eye/i })).toBeInTheDocument()
    }, { timeout: 3000 })
  })
})
