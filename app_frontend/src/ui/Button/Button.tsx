import clsx from 'clsx'
import type { ButtonHTMLAttributes } from 'react'
import { Icon, type IconGlyph, type IconSize } from '../Icon/Icon'
import { Spinner } from '../Spinner/Spinner'
import styles from './Button.module.css'
import { buttonClass, type ButtonLook, type ButtonSize } from './buttonClass'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, ButtonLook {
  /** Shows a spinner in place of the content and blocks clicks; the width stays the same. */
  loading?: boolean
  leadingIcon?: IconGlyph
  trailingIcon?: IconGlyph
}

const iconSize: Record<ButtonSize, IconSize> = { sm: 'sm', md: 'md', lg: 'md' }

/** A pill-shaped button with text. */
export function Button({
  variant,
  size = 'lg',
  block,
  loading,
  leadingIcon,
  trailingIcon,
  disabled,
  type = 'button',
  className,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={clsx(buttonClass({ variant, size, block }), className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      <span className={clsx(styles.content, loading && styles.hidden)}>
        {leadingIcon && <Icon icon={leadingIcon} size={iconSize[size]} />}
        <span className={styles.label}>{children}</span>
        {trailingIcon && <Icon icon={trailingIcon} size={iconSize[size]} />}
      </span>
      {loading && <Spinner size={iconSize[size]} className={styles.spinner} />}
    </button>
  )
}
