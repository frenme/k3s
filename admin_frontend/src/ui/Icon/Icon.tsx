import clsx from 'clsx'
import type { LucideIcon } from 'lucide-react'
import styles from './Icon.module.css'

export type { LucideIcon as IconGlyph }

/** xs 12, sm 14, md 16; the sizes live in tokens.css. */
export type IconSize = 'xs' | 'sm' | 'md'

export interface IconProps {
  icon: LucideIcon
  size?: IconSize
  className?: string
}

/** A decorative lucide glyph drawn in the current text color. */
export function Icon({ icon: Glyph, size = 'md', className }: IconProps) {
  return <Glyph className={clsx(styles.icon, styles[size], className)} aria-hidden />
}
