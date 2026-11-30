import clsx from 'clsx'
import styles from './Badge.module.css'

export interface DotProps {
  /** strong: something new; muted: nothing new; accent: brand highlight. */
  tone?: 'strong' | 'muted' | 'accent'
  /** Read by screen readers; leave empty when the dot only decorates. */
  label?: string
  className?: string
}

/** A small status dot, such as "unread". */
export function Dot({ tone = 'strong', label, className }: DotProps) {
  return (
    <span
      className={clsx(styles.dot, styles[`dot-${tone}`], className)}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  )
}
