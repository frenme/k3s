import clsx from 'clsx'
import type { LucideIcon } from 'lucide-react'
import styles from './Icon.module.css'

export type { LucideIcon as IconGlyph }

/** xs 14, sm 16, md 20, lg 22, xl 26, 2xl 28; sizes and stroke widths live in tokens.css. */
export type IconSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl'

export interface IconProps {
  icon: LucideIcon
  size?: IconSize
  /** Gives the icon a name for screen readers; without it the icon is decorative. */
  label?: string
  className?: string
}

/** A lucide glyph drawn in the current text color. */
export function Icon({ icon: Glyph, size = 'md', label, className }: IconProps) {
  return (
    <Glyph
      className={clsx(styles.icon, styles[`size-${size}`], className)}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? 'img' : undefined}
    />
  )
}
