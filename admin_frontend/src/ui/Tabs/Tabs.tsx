import clsx from 'clsx'
import styles from './Tabs.module.css'

export interface TabsProps<T extends string | number> {
  tabs: readonly { id: T; label: string }[]
  value: T
  onValueChange: (id: T) => void
}

/** Underlined toggle buttons that switch a filter of the page, such as the period. */
export function Tabs<T extends string | number>({ tabs, value, onValueChange }: TabsProps<T>) {
  return (
    <div className={styles.tabs}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          aria-pressed={tab.id === value}
          className={clsx(styles.tab, tab.id === value && styles.active)}
          onClick={() => onValueChange(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  )
}
