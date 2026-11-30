import clsx from 'clsx'
import type { ButtonHTMLAttributes } from 'react'
import { Icon, type IconGlyph } from '../Icon/Icon'
import styles from './IconButton.module.css'

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  icon: IconGlyph
  /** The name for screen readers and the tooltip; the button has no text. */
  label: string
  tone?: 'default' | 'danger'
}

export function IconButton({ icon, label, tone = 'default', type = 'button', className, ...rest }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={clsx(styles.button, styles[tone], className)}
      {...rest}
    >
      <Icon icon={icon} size="sm" />
    </button>
  )
}
