import { useApiPages } from '../lib/api'
import { formatDate } from '../lib/format'
import type { UserRow } from '../lib/types'
import { Button, type Column, DataTable, Page } from '../ui'
import styles from './More.module.css'

const COLUMNS: Column<UserRow>[] = [
  { label: 'Email', cell: (user) => user.email, tone: 'strong' },
  { label: 'Name', cell: (user) => user.name || '—' },
  { label: 'Created', cell: (user) => formatDate(user.created_at), tone: 'muted' },
]

export function UsersPage() {
  const { data, error, size, setSize, isValidating } = useApiPages<UserRow>('/admin/users')
  const hasMore = !!data?.at(-1)?.next_cursor

  return (
    <Page title="Users">
      <DataTable
        columns={COLUMNS}
        rows={data?.flatMap((page) => page.items)}
        rowKey={(user) => user.id}
        error={error}
        empty="No users yet"
      />
      {hasMore && (
        <div className={styles.more}>
          <Button variant="secondary" size="sm" disabled={isValidating} onClick={() => setSize(size + 1)}>
            {isValidating ? 'Loading...' : 'Load more'}
          </Button>
        </div>
      )}
    </Page>
  )
}
