import clsx from 'clsx'
import type { ButtonHTMLAttributes } from 'react'
import { Icon, type IconGlyph } from '../Icon/Icon'
import styles from './Button.module.css'

/** primary: light fill; secondary: outlined; plain: no border, a fill on hover. */
export type ButtonVariant = 'primary' | 'secondary' | 'plain'
/** sm and md heights come from --button-height-* in tokens.css. */
export type ButtonSize = 'sm' | 'md'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  leadingIcon?: IconGlyph
}

export function Button({
  variant = 'primary',
  size = 'md',
  leadingIcon,
  type = 'button',
  className,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button type={type} className={clsx(styles.button, styles[variant], styles[size], className)} {...rest}>
      {leadingIcon && <Icon icon={leadingIcon} size={size === 'sm' ? 'xs' : 'md'} />}
      {children}
    </button>
  )
}
