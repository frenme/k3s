import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Tabs } from './Tabs'

const TABS = [
  { id: 1, label: '1 day' },
  { id: 7, label: '7 days' },
]

describe('Tabs', () => {
  it('marks the current tab and reports a click on another', async () => {
    const onValueChange = vi.fn()
    render(<Tabs tabs={TABS} value={7} onValueChange={onValueChange} />)
    expect(screen.getByRole('button', { name: '7 days' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: '1 day' })).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(screen.getByRole('button', { name: '1 day' }))
    expect(onValueChange).toHaveBeenCalledWith(1)
  })
})
