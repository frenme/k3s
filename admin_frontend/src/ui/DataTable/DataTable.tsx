import clsx from 'clsx'
import type { ReactNode } from 'react'
import styles from './DataTable.module.css'

export interface Column<T> {
  /** The header; it is also the React key of the column, so labels are unique. */
  label: string
  cell: (row: T) => ReactNode
  /** strong for the main value of a row, muted for secondary ones, danger for errors. */
  tone?: 'strong' | 'muted' | 'danger'
  /** One line cut with an ellipsis, for long text such as errors. */
  truncate?: boolean
  /** Row buttons: aligned to the end, as narrow as they allow, and the header is read only by screen readers. */
  actions?: boolean
}

export interface DataTableProps<T> {
  columns: Column<T>[]
  /** undefined while loading. */
  rows: T[] | undefined
  rowKey: (row: T) => string
  /** Replaces the empty or loading state. Rows already loaded stay, with this message above them. */
  error?: Error
  empty: string
}

export function DataTable<T>({ columns, rows, rowKey, error, empty }: DataTableProps<T>) {
  const message = error ? <span className={styles.danger}>{error.message}</span> : null
  let state: ReactNode = null
  if (!rows?.length) {
    if (message) state = message
    else if (!rows) state = 'Loading...'
    else state = empty
  }

  return (
    <div className={styles.frame}>
      <table className={styles.table}>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.label} className={clsx(styles.cell, column.actions && styles.actions)}>
                <span className={clsx(column.actions && styles.hidden)}>{column.label}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {message && !!rows?.length && (
            <tr>
              <td colSpan={columns.length} className={clsx(styles.cell, styles.danger)}>
                {message}
              </td>
            </tr>
          )}
          {state ? (
            <tr>
              <td colSpan={columns.length} className={styles.state}>
                {state}
              </td>
            </tr>
          ) : (
            rows?.map((row) => (
              <tr key={rowKey(row)} className={styles.row}>
                {columns.map((column) => (
                  <td
                    key={column.label}
                    className={clsx(styles.cell, column.tone && styles[column.tone], column.actions && styles.actions)}
                  >
                    {column.truncate ? <div className={styles.truncate}>{column.cell(row)}</div> : column.cell(row)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}
