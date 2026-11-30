import { useApiPages } from '../lib/api'
import { formatDate, formatMoney } from '../lib/format'
import type { OrderRow } from '../lib/types'
import { Button, type Column, DataTable, Page } from '../ui'
import styles from './More.module.css'

const COLUMNS: Column<OrderRow>[] = [
  { label: 'Item', cell: (order) => order.item, tone: 'strong' },
  { label: 'Amount', cell: (order) => formatMoney(order.amount_cents) },
  { label: 'User', cell: (order) => order.user_id, tone: 'muted' },
  { label: 'Created', cell: (order) => formatDate(order.created_at), tone: 'muted' },
]

export function OrdersPage() {
  const { data, error, size, setSize, isValidating } = useApiPages<OrderRow>('/admin/orders')
  const hasMore = !!data?.at(-1)?.next_cursor

  return (
    <Page title="Orders">
      <DataTable
        columns={COLUMNS}
        rows={data?.flatMap((page) => page.items)}
        rowKey={(order) => order.id}
        error={error}
        empty="No orders yet"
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
