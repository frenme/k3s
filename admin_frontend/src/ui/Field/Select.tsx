import clsx from 'clsx'
import type { SelectHTMLAttributes } from 'react'
import styles from './Field.module.css'

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  options: readonly string[]
}

/** A native select of plain string options, each shown as its value. */
export function Select({ options, className, ...rest }: SelectProps) {
  return (
    <select className={clsx(styles.field, styles.md, styles.select, className)} {...rest}>
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  )
}
