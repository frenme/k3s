import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { type Column, DataTable } from './DataTable'

type Row = { id: string; name: string }

const COLUMNS: Column<Row>[] = [
  { label: 'Name', cell: (row) => row.name },
  { label: 'Actions', actions: true, cell: (row) => <button type="button">Edit {row.name}</button> },
]

function table(props: { rows: Row[] | undefined; error?: Error }) {
  return <DataTable columns={COLUMNS} rowKey={(row) => row.id} empty="Nothing here" {...props} />
}

describe('DataTable', () => {
  it('says it is loading while rows are undefined', () => {
    render(table({ rows: undefined }))
    expect(screen.getByRole('cell', { name: 'Loading...' })).toBeInTheDocument()
  })

  it('shows the empty text for no rows', () => {
    render(table({ rows: [] }))
    expect(screen.getByRole('cell', { name: 'Nothing here' })).toBeInTheDocument()
  })

  it('shows the error instead of loading or the empty text when nothing is loaded', () => {
    const { rerender } = render(table({ rows: undefined, error: new Error('Cannot reach the backend') }))
    expect(screen.getByRole('cell', { name: 'Cannot reach the backend' })).toBeInTheDocument()
    expect(screen.queryByText('Loading...')).not.toBeInTheDocument()

    rerender(table({ rows: [], error: new Error('Cannot reach the backend') }))
    expect(screen.getByRole('cell', { name: 'Cannot reach the backend' })).toBeInTheDocument()
    expect(screen.queryByText('Nothing here')).not.toBeInTheDocument()
  })

  it('keeps loaded rows and shows the error above them', () => {
    render(table({ rows: [{ id: '1', name: 'Ann' }], error: new Error('Cannot reach the backend') }))
    expect(screen.getByText('Cannot reach the backend')).toBeInTheDocument()
    expect(screen.getByText('Ann')).toBeInTheDocument()
  })

  it('wraps a truncated cell, since browsers ignore max-width on the cell itself', () => {
    const columns: Column<Row>[] = [{ label: 'Error', cell: (row) => row.name, truncate: true }]
    render(<DataTable columns={columns} rows={[{ id: '1', name: 'timeout' }]} rowKey={(row) => row.id} empty="" />)
    expect(screen.getByRole('cell', { name: 'timeout' }).firstElementChild).toHaveTextContent('timeout')
  })

  it('renders a row per item and keeps the actions header for screen readers', () => {
    render(table({ rows: [{ id: '1', name: 'Ann' }, { id: '2', name: 'Bob' }] }))
    expect(screen.getAllByRole('row')).toHaveLength(3)
    expect(screen.getByRole('columnheader', { name: 'Actions' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Edit Bob' })).toBeInTheDocument()
  })
})
