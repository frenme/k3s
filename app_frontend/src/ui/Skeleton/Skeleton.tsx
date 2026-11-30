import clsx from 'clsx'
import type { CSSProperties } from 'react'
import styles from './Skeleton.module.css'

export interface SkeletonProps {
  /** text: a line of body text; circle: an avatar; block: a card or an image. */
  shape?: 'text' | 'circle' | 'block'
  /** Any CSS length, such as "60%" or "var(--avatar-md)". */
  width?: string
  height?: string
  className?: string
}

/** A grey placeholder that pulses while content loads; hidden from screen readers. */
export function Skeleton({ shape = 'text', width, height, className }: SkeletonProps) {
  const size: CSSProperties = { width, height }
  return <span aria-hidden="true" className={clsx(styles.skeleton, styles[shape], className)} style={size} />
}
