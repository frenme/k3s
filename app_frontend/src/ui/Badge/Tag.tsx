import clsx from 'clsx'
import type { HTMLAttributes } from 'react'
import styles from './Badge.module.css'

export interface TagProps extends HTMLAttributes<HTMLSpanElement> {
  /** primary: ink fill, like the plan name; secondary: grey fill. */
  variant?: 'primary' | 'secondary'
}

/** A short static label, such as a plan name. */
export function Tag({ variant = 'primary', className, ...rest }: TagProps) {
  return <span className={clsx(styles.tag, styles[`tag-${variant}`], className)} {...rest} />
}
