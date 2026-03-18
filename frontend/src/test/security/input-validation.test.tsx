import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, act, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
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

async function renderPage(component: React.ReactNode, path = '/') {
  let result: ReturnType<typeof render>
  await act(async () => {
    result = render(
      <MemoryRouter initialEntries={[path]}>
        <AuthProvider>{component}</AuthProvider>
      </MemoryRouter>
    )
  })
  return result!
}

describe('Security: Input validation', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('login form does NOT submit with empty email (shows validation error)', async () => {
    const LoginPage = (await import('../../pages/auth/LoginPage')).default
    await renderPage(<LoginPage />, '/login')

    const submitButton = screen.getByRole('button', { name: /sign in/i })
    // Leave email empty, fill password only
    // Use exact label match to avoid matching the "Show password" toggle button
    const passwordInput = screen.getByLabelText(/^password$/i)
    await userEvent.type(passwordInput, 'somepassword')

    await act(async () => {
      await userEvent.click(submitButton)
    })

    // The LoginPage's handleSubmit checks !email and sets error message
    await waitFor(() => {
      expect(screen.getByText(/email and password are required/i)).toBeInTheDocument()
    })
  })

  it('password field has type="password" (not visible)', async () => {
    const LoginPage = (await import('../../pages/auth/LoginPage')).default
    await renderPage(<LoginPage />, '/login')

    const passwordInput = screen.getByLabelText(/^password$/i)
    expect(passwordInput).toHaveAttribute('type', 'password')
  })

  it('register password strength shows WEAK for short passwords', async () => {
    const RegisterPage = (await import('../../pages/auth/RegisterPage')).default
    await renderPage(<RegisterPage />, '/register')

    const passwordInput = screen.getByLabelText(/^password$/i)
    // Type 8+ lowercase chars: meets only hasLength → score=1 → label "WEAK"
    await userEvent.type(passwordInput, 'abcdefgh')

    await waitFor(() => {
      expect(screen.getByText('WEAK')).toBeInTheDocument()
    })
  })

  it('register confirm password mismatch shows error on submit', async () => {
    const RegisterPage = (await import('../../pages/auth/RegisterPage')).default
    await renderPage(<RegisterPage />, '/register')

    // Fill required fields with mismatched passwords
    await userEvent.type(screen.getByLabelText(/full name/i), 'Test User')
    await userEvent.type(screen.getByLabelText(/email address/i), 'test@example.com')

    const passwordInput = screen.getByLabelText(/^password$/i)
    await userEvent.type(passwordInput, 'Password1!')

    const confirmInput = screen.getByLabelText(/confirm password/i)
    await userEvent.type(confirmInput, 'DifferentPass1!')

    await userEvent.type(screen.getByLabelText(/organisation name/i), 'Test Org')

    const submitButton = screen.getByRole('button', { name: /create account/i })
    await act(async () => {
      await userEvent.click(submitButton)
    })

    await waitFor(() => {
      expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument()
    })
  })

  it('email field accepts valid email format (type attribute is email)', async () => {
    const LoginPage = (await import('../../pages/auth/LoginPage')).default
    await renderPage(<LoginPage />, '/login')

    const emailInput = screen.getByLabelText(/email address/i)
    expect(emailInput).toHaveAttribute('type', 'email')
  })
})
