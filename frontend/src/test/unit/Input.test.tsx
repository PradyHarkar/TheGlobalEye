import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Input } from '../../components/ui/Input'

describe('Input', () => {
  it('renders with label', () => {
    render(<Input label="Email Address" />)
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument()
    expect(screen.getByText(/email address/i)).toBeInTheDocument()
  })

  it('shows error message when error prop provided', () => {
    render(<Input label="Email" error="This field is required." />)
    expect(screen.getByText('This field is required.')).toBeInTheDocument()
  })

  it('applies correct type: email', () => {
    render(<Input label="Email" type="email" />)
    expect(screen.getByLabelText(/email/i)).toHaveAttribute('type', 'email')
  })

  it('applies correct type: password', () => {
    render(<Input label="Password" type="password" />)
    expect(screen.getByLabelText(/password/i)).toHaveAttribute('type', 'password')
  })

  it('applies correct type: text', () => {
    render(<Input label="Name" type="text" />)
    expect(screen.getByLabelText(/name/i)).toHaveAttribute('type', 'text')
  })

  it('calls onChange handler', async () => {
    const handler = vi.fn()
    render(<Input label="Username" onChange={handler} />)
    const input = screen.getByLabelText(/username/i)
    await userEvent.type(input, 'a')
    expect(handler).toHaveBeenCalled()
  })
})
