import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Avatar } from './Avatar'
import { initials } from './initials'

describe('initials', () => {
  it.each([
    ['Alex Morgan', 'AM'],
    ['  alex   morgan  extra ', 'AM'],
    ['Assistant', 'A'],
    ['', ''],
    ['Élodie Ünal', 'ÉÜ'],
    ['𝒜lice Bob', '𝒜B'],
  ])('%j gives %j', (name, expected) => {
    expect(initials(name)).toBe(expected)
  })
})

describe('Avatar', () => {
  it('names the initials for screen readers', () => {
    render(<Avatar name="Alex Morgan" />)
    expect(screen.getByRole('img', { name: 'Alex Morgan' })).toHaveTextContent('AM')
  })

  it('falls back to initials when the image fails', () => {
    render(<Avatar name="Kite Wallet" src="/missing.png" />)
    fireEvent.error(screen.getByRole('img', { name: 'Kite Wallet' }))
    expect(screen.getByRole('img', { name: 'Kite Wallet' })).toHaveTextContent('KW')
  })

  it('hides a decorative avatar', () => {
    const { container } = render(<Avatar name="Assistant" decorative />)
    expect(screen.queryByRole('img')).toBeNull()
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true')
  })
})
