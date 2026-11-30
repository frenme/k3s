import clsx from 'clsx'
import styles from './Button.module.css'

/** primary: ink fill; secondary: grey fill; danger: grey fill, red label; plain: label only. */
export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'plain'
/** sm, md and lg heights come from --button-height-* in tokens.css. */
export type ButtonSize = 'sm' | 'md' | 'lg'

export interface ButtonLook {
  variant?: ButtonVariant
  size?: ButtonSize
  /** Takes the whole width of its row; buttons in one row share it equally. */
  block?: boolean
}

/** The classes of a button, for a link or a router link that must look like one. */
export function buttonClass({ variant = 'primary', size = 'lg', block }: ButtonLook = {}): string {
  return clsx(styles.button, styles[variant], styles[size], block && styles.block)
}
