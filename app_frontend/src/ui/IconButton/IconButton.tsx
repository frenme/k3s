import clsx from 'clsx'
import type { ButtonHTMLAttributes } from 'react'
import { Icon, type IconGlyph, type IconSize } from '../Icon/Icon'
import styles from './IconButton.module.css'

/** primary: ink fill; secondary: grey fill; plain: no fill; glass: frosted white with a border. */
export type IconButtonVariant = 'primary' | 'secondary' | 'plain' | 'glass'
/** sm, md, lg and xl come from --icon-button-* in tokens.css. */
export type IconButtonSize = 'sm' | 'md' | 'lg' | 'xl'

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  icon: IconGlyph
  /** Read by screen readers, since the button has no visible text. */
  label: string
  variant?: IconButtonVariant
  size?: IconButtonSize
}

const glyphSize: Record<IconButtonSize, IconSize> = { sm: 'sm', md: 'md', lg: 'lg', xl: '2xl' }

/** A round button with one icon; its touch target is never smaller than 44px. */
export function IconButton({
  icon,
  label,
  variant = 'secondary',
  size = 'md',
  type = 'button',
  className,
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      className={clsx(styles.button, styles[variant], styles[size], className)}
      {...rest}
    >
      <Icon icon={icon} size={glyphSize[size]} />
    </button>
  )
}
