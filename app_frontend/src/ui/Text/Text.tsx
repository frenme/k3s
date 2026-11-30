import clsx from 'clsx'
import type { HTMLAttributes } from 'react'
import styles from './Text.module.css'

export type TextVariant = 'display' | 'title' | 'body' | 'caption' | 'small' | 'overline'
export type TextTone = 'primary' | 'secondary' | 'tertiary' | 'inverse' | 'danger' | 'accent'

export interface TextProps extends HTMLAttributes<HTMLElement> {
  as?: 'span' | 'p' | 'div' | 'h1' | 'h2' | 'h3' | 'h4' | 'strong'
  variant?: TextVariant
  tone?: TextTone
  /** Overrides the weight of the variant. */
  weight?: 'regular' | 'semibold'
  /** One line, cut with an ellipsis. */
  truncate?: boolean
  /** Digits of equal width, for counters and scores. */
  numeric?: boolean
}

/** Text in one of the type styles of the design system. */
export function Text({
  as: Tag = 'span',
  variant = 'body',
  tone = 'primary',
  weight,
  truncate,
  numeric,
  className,
  ...rest
}: TextProps) {
  return (
    <Tag
      className={clsx(
        styles[variant],
        styles[`tone-${tone}`],
        weight && styles[weight],
        truncate && styles.truncate,
        numeric && styles.numeric,
        className,
      )}
      {...rest}
    />
  )
}
