import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Dot } from './Dot'
import { Tag } from './Tag'

describe('Tag', () => {
  it('renders its text', () => {
    render(<Tag variant="secondary">Pro</Tag>)
    expect(screen.getByText('Pro')).toBeVisible()
  })
})

describe('Dot', () => {
  it('is named for screen readers only with a label', () => {
    const { rerender } = render(<Dot label="Unread" />)
    expect(screen.getByRole('img', { name: 'Unread' })).toBeInTheDocument()
    rerender(<Dot />)
    expect(screen.queryByRole('img')).toBeNull()
  })
})
