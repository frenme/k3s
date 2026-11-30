import { render, screen } from '@testing-library/react'
import { Trash2 } from 'lucide-react'
import { describe, expect, it } from 'vitest'
import { IconButton } from '../IconButton/IconButton'
import { Button } from './Button'

describe('Button', () => {
  it('is a plain button by default, so it never submits a form by accident', () => {
    render(<Button>Save</Button>)
    expect(screen.getByRole('button', { name: 'Save' })).toHaveAttribute('type', 'button')
  })
})

describe('IconButton', () => {
  it('is named by its label', () => {
    render(<IconButton icon={Trash2} label="Delete Stripe" />)
    expect(screen.getByRole('button', { name: 'Delete Stripe' })).toHaveAttribute('type', 'button')
  })
})
