import clsx from 'clsx'
import type { InputHTMLAttributes } from 'react'
import styles from './Switch.module.css'

export interface SwitchProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'role' | 'checked' | 'onChange' | 'size'> {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
}

/** An on/off toggle on a native checkbox. Give it aria-label or put it inside a label. */
export function Switch({ checked, onCheckedChange, className, ...rest }: SwitchProps) {
  return (
    <span className={clsx(styles.switch, className)}>
      <input
        type="checkbox"
        role="switch"
        className={styles.input}
        checked={checked}
        aria-checked={checked}
        onChange={(event) => onCheckedChange(event.target.checked)}
        {...rest}
      />
      <span className={styles.track} aria-hidden="true">
        <span className={styles.thumb} />
      </span>
    </span>
  )
}
