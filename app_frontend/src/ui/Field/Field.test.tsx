import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { TextArea } from './TextArea'
import { TextField } from './TextField'

describe('TextField', () => {
  it('ties the label and the hint to the input', () => {
    render(<TextField label="Email" hint="Shown under the field" />)
    const input = screen.getByLabelText('Email')
    expect(input).toHaveAccessibleDescription('Shown under the field')
    expect(input).not.toHaveAttribute('aria-invalid')
  })

  it('shows the error instead of the hint and marks the input invalid', () => {
    render(<TextField label="Website" hint="Your site" error="Not a link" />)
    const input = screen.getByLabelText('Website')
    expect(input).toHaveAccessibleDescription('Not a link')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(screen.queryByText('Your site')).toBeNull()
  })

  it('treats an empty error as no error', () => {
    render(<TextField label="Website" hint="Your site" error="" />)
    expect(screen.getByLabelText('Website')).toHaveAccessibleDescription('Your site')
  })

  it('gives two fields different ids', () => {
    render(
      <>
        <TextField label="One" />
        <TextField label="Two" />
      </>,
    )
    expect(screen.getByLabelText('One').id).not.toBe(screen.getByLabelText('Two').id)
  })
})

describe('TextArea', () => {
  it('ties the label to the textarea', () => {
    render(<TextArea label="About" />)
    expect(screen.getByLabelText('About').tagName).toBe('TEXTAREA')
  })
})
