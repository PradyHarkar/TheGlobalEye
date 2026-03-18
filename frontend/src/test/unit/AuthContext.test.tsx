import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, act, waitFor } from '@testing-library/react'
import { AuthProvider, useAuth } from '../../contexts/AuthContext'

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

// Also mock aws-amplify config since it might be imported
vi.mock('aws-amplify', () => ({
  Amplify: { configure: vi.fn() },
}))

vi.mock('../../aws-exports', () => ({
  default: {},
}))

function StatusDisplay() {
  const { status, user } = useAuth()
  return (
    <div>
      <span data-testid="status">{status}</span>
      <span data-testid="user">{user ? user.email : 'no-user'}</span>
    </div>
  )
}

function SignOutButton() {
  const { signOut } = useAuth()
  return <button onClick={() => signOut()}>Sign Out</button>
}

describe('AuthContext', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('AuthProvider renders children', async () => {
    await act(async () => {
      render(
        <AuthProvider>
          <div>Hello children</div>
        </AuthProvider>
      )
    })
    expect(screen.getByText('Hello children')).toBeInTheDocument()
  })

  it('unauthenticated state is correct when getCurrentUser throws', async () => {
    await act(async () => {
      render(
        <AuthProvider>
          <StatusDisplay />
        </AuthProvider>
      )
    })

    await waitFor(() => {
      expect(screen.getByTestId('status').textContent).toBe('unauthenticated')
    })
    expect(screen.getByTestId('user').textContent).toBe('no-user')
  })

  it('signOut sets status to unauthenticated', async () => {
    const { signOut: amplifySignOut } = await import('aws-amplify/auth')
    vi.mocked(amplifySignOut).mockResolvedValue(undefined)

    await act(async () => {
      render(
        <AuthProvider>
          <StatusDisplay />
          <SignOutButton />
        </AuthProvider>
      )
    })

    await waitFor(() => {
      expect(screen.getByTestId('status').textContent).toBe('unauthenticated')
    })

    await act(async () => {
      screen.getByRole('button', { name: /sign out/i }).click()
    })

    await waitFor(() => {
      expect(screen.getByTestId('status').textContent).toBe('unauthenticated')
    })
    expect(amplifySignOut).toHaveBeenCalled()
  })
})
