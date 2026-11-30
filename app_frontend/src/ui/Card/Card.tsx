import clsx from 'clsx'
import type { HTMLAttributes } from 'react'
import styles from './Card.module.css'

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** none: content touches the edge; sm 12px; md 16px; lg 22px. */
  padding?: 'none' | 'sm' | 'md' | 'lg'
  /** sm: a card inside a bubble; md: the usual card; lg: a hero card. */
  radius?: 'sm' | 'md' | 'lg'
}

/** A surface with a thin border, the base of content blocks. */
export function Card({ padding = 'md', radius = 'md', className, ...rest }: CardProps) {
  return (
    <div
      className={clsx(styles.card, styles[`padding-${padding}`], styles[`radius-${radius}`], className)}
      {...rest}
    />
  )
}
