import clsx from 'clsx'
import type { InputHTMLAttributes } from 'react'
import styles from './Field.module.css'

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  /** sm for the sidebar, md for page forms. */
  size?: 'sm' | 'md'
}

export function TextField({ size = 'md', className, ...rest }: TextFieldProps) {
  return <input className={clsx(styles.field, styles[size], className)} {...rest} />
}
