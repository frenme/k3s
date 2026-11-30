import clsx from 'clsx'
import type { CSSProperties, HTMLAttributes } from 'react'
import type { Space } from './space'
import styles from './Stack.module.css'

export interface StackProps extends HTMLAttributes<HTMLDivElement> {
  direction?: 'column' | 'row'
  /** Gap between children, a step of the spacing scale. */
  gap?: Space
  align?: 'start' | 'center' | 'end' | 'stretch' | 'baseline'
  justify?: 'start' | 'center' | 'end' | 'between'
  wrap?: boolean
  /** Side padding of the page edge. */
  inset?: boolean
}

/** Lays out children in a row or a column with a gap from the spacing scale. */
export function Stack({
  direction = 'column',
  gap = 0,
  align,
  justify,
  wrap,
  inset,
  className,
  style,
  ...rest
}: StackProps) {
  const gapStyle = { '--stack-gap': `var(--space-${gap})` } as CSSProperties
  return (
    <div
      className={clsx(
        styles.stack,
        styles[direction],
        align && styles[`align-${align}`],
        justify && styles[`justify-${justify}`],
        wrap && styles.wrap,
        inset && styles.inset,
        className,
      )}
      style={{ ...gapStyle, ...style }}
      {...rest}
    />
  )
}
