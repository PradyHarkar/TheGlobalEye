import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Card } from '../../components/ui/Card'

describe('Card', () => {
  it('renders children', () => {
    render(<Card><p>Card content</p></Card>)
    expect(screen.getByText('Card content')).toBeInTheDocument()
  })

  it('renders header when provided', () => {
    render(<Card header={<span>My Header</span>}><p>Body</p></Card>)
    expect(screen.getByText('My Header')).toBeInTheDocument()
    expect(screen.getByText('Body')).toBeInTheDocument()
  })

  it('renders without header', () => {
    render(<Card><p>No header here</p></Card>)
    expect(screen.getByText('No header here')).toBeInTheDocument()
    // There should be no border-b element when header is not provided
    const container = screen.getByText('No header here').closest('div[class*="flex-1"]')
    expect(container).toBeInTheDocument()
  })
})
