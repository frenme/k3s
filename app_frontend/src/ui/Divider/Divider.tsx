import clsx from 'clsx'
import styles from './Divider.module.css'

export interface DividerProps {
  /** Starts the line after the page text inset, like the lines of a plain list. */
  inset?: boolean
  className?: string
}

/** A hairline between blocks. */
export function Divider({ inset, className }: DividerProps) {
  return <hr className={clsx(styles.divider, inset && styles.inset, className)} />
}
