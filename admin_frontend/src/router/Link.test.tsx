import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { Link } from './Link'
import { usePath } from './router'

function CurrentPath() {
  return <output>{usePath()}</output>
}

describe('Link', () => {
  beforeEach(() => window.history.replaceState(null, '', '/users'))

  it('changes the path without a reload and re-renders readers of it', async () => {
    render(
      <>
        <Link href="/orders">Orders</Link>
        <CurrentPath />
      </>,
    )
    await userEvent.click(screen.getByRole('link', { name: 'Orders' }))
    expect(window.location.pathname).toBe('/orders')
    expect(screen.getByRole('status')).toHaveTextContent('/orders')
  })

  it('adds no history entry for the current page', async () => {
    render(<Link href="/users">Users</Link>)
    const length = window.history.length
    await userEvent.click(screen.getByRole('link', { name: 'Users' }))
    expect(window.history.length).toBe(length)
  })

  it('leaves a ctrl click to the browser', async () => {
    const user = userEvent.setup()
    render(<Link href="/orders">Orders</Link>)
    await user.keyboard('{Control>}')
    await user.click(screen.getByRole('link', { name: 'Orders' }))
    expect(window.location.pathname).toBe('/users')
  })
})
