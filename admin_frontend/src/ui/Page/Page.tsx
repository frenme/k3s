import type { ReactNode } from 'react'
import styles from './Page.module.css'

export interface PageProps {
  title: string
  /** Filters, forms and tables, stacked with an even gap. */
  children: ReactNode
}

export function Page({ title, children }: PageProps) {
  return (
    <section className={styles.page}>
      <h1 className={styles.title}>{title}</h1>
      <div className={styles.body}>{children}</div>
    </section>
  )
}
