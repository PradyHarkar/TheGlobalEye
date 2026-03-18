import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, act, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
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

async function renderWithAuth(component: React.ReactNode, initialPath = '/') {
  let result: ReturnType<typeof render>
  await act(async () => {
    result = render(
      <MemoryRouter initialEntries={[initialPath]}>
        <AuthProvider>
          {component}
        </AuthProvider>
      </MemoryRouter>
    )
  })
  return result!
}

describe('Scenario: Auth flow pages', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Login page', () => {
    it('renders GLOBAL-EYE logo text', async () => {
      const LoginPage = (await import('../../pages/auth/LoginPage')).default
      await renderWithAuth(<LoginPage />, '/login')
      // The logo h1 says "Global-Eye"
      expect(screen.getByRole('heading', { name: /global-eye/i })).toBeInTheDocument()
    })

    it('renders email field', async () => {
      const LoginPage = (await import('../../pages/auth/LoginPage')).default
      await renderWithAuth(<LoginPage />, '/login')
      expect(screen.getByLabelText(/email address/i)).toBeInTheDocument()
    })

    it('renders password field', async () => {
      const LoginPage = (await import('../../pages/auth/LoginPage')).default
      await renderWithAuth(<LoginPage />, '/login')
      // Use getAllByLabelText since the show/hide button also matches "password"
      const passwordFields = screen.getAllByLabelText(/password/i)
      const passwordInput = passwordFields.find((el) => el.tagName === 'INPUT')
      expect(passwordInput).toBeInTheDocument()
    })

    it('renders sign in button', async () => {
      const LoginPage = (await import('../../pages/auth/LoginPage')).default
      await renderWithAuth(<LoginPage />, '/login')
      expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument()
    })
  })

  describe('Register page', () => {
    it('renders full name field', async () => {
      const RegisterPage = (await import('../../pages/auth/RegisterPage')).default
      await renderWithAuth(<RegisterPage />, '/register')
      expect(screen.getByLabelText(/full name/i)).toBeInTheDocument()
    })

    it('renders email field', async () => {
      const RegisterPage = (await import('../../pages/auth/RegisterPage')).default
      await renderWithAuth(<RegisterPage />, '/register')
      expect(screen.getByLabelText(/email address/i)).toBeInTheDocument()
    })

    it('renders password field', async () => {
      const RegisterPage = (await import('../../pages/auth/RegisterPage')).default
      await renderWithAuth(<RegisterPage />, '/register')
      // There are multiple password inputs; at least one labelled "Password"
      const passwordInputs = screen.getAllByLabelText(/password/i)
      expect(passwordInputs.length).toBeGreaterThanOrEqual(1)
    })

    it('renders confirm password field', async () => {
      const RegisterPage = (await import('../../pages/auth/RegisterPage')).default
      await renderWithAuth(<RegisterPage />, '/register')
      expect(screen.getByLabelText(/confirm password/i)).toBeInTheDocument()
    })

    it('renders organisation name field', async () => {
      const RegisterPage = (await import('../../pages/auth/RegisterPage')).default
      await renderWithAuth(<RegisterPage />, '/register')
      expect(screen.getByLabelText(/organisation name/i)).toBeInTheDocument()
    })

    it('renders role selector (radio buttons)', async () => {
      const RegisterPage = (await import('../../pages/auth/RegisterPage')).default
      await renderWithAuth(<RegisterPage />, '/register')
      // Three role radio buttons: analyst, commander, actioner
      const radios = screen.getAllByRole('radio')
      expect(radios).toHaveLength(3)
    })
  })

  describe('Forgot password page', () => {
    it('renders email field', async () => {
      const ForgotPasswordPage = (await import('../../pages/auth/ForgotPasswordPage')).default
      await renderWithAuth(<ForgotPasswordPage />, '/forgot-password')
      expect(screen.getByLabelText(/email address/i)).toBeInTheDocument()
    })

    it('renders submit button', async () => {
      const ForgotPasswordPage = (await import('../../pages/auth/ForgotPasswordPage')).default
      await renderWithAuth(<ForgotPasswordPage />, '/forgot-password')
      expect(screen.getByRole('button', { name: /send reset code/i })).toBeInTheDocument()
    })
  })

  describe('Verify email page', () => {
    it('renders 6 OTP input boxes', async () => {
      const VerifyEmailPage = (await import('../../pages/auth/VerifyEmailPage')).default
      await renderWithAuth(<VerifyEmailPage />, '/verify')
      await waitFor(() => {
        const digitInputs = screen.getAllByRole('textbox')
        // 6 OTP inputs labelled "Digit 1" through "Digit 6"
        const otpInputs = digitInputs.filter((el) =>
          el.getAttribute('aria-label')?.startsWith('Digit')
        )
        expect(otpInputs).toHaveLength(6)
      })
    })
  })
})
