import clsx from 'clsx'
import type { IconSize } from '../Icon/Icon'
import styles from './Spinner.module.css'

export interface SpinnerProps {
  /** The same sizes as Icon, so a spinner can take an icon's place. */
  size?: IconSize
  /** Announced to screen readers; leave empty when a parent already says it is busy. */
  label?: string
  className?: string
}

/** A ring that spins in the current text color. */
export function Spinner({ size = 'md', label, className }: SpinnerProps) {
  return (
    <span
      className={clsx(styles.spinner, styles[`size-${size}`], className)}
      role={label ? 'status' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  )
}
