import clsx from 'clsx'
import type { ReactNode } from 'react'
import styles from './Badge.module.css'

export interface BadgeProps {
  /** primary: light fill, an on state; secondary: grey fill, an off state; outline: a plain value. */
  variant?: 'primary' | 'secondary' | 'outline'
  children: ReactNode
}

export function Badge({ variant = 'primary', children }: BadgeProps) {
  return <span className={clsx(styles.badge, styles[variant])}>{children}</span>
}
