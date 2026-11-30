import clsx from 'clsx'
import { useState } from 'react'
import styles from './Avatar.module.css'
import { initials } from './initials'

/** xs 26, sm 32, md 36, lg 44, xl 56, 2xl 64; sizes live in tokens.css. */
export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl'

export interface AvatarProps {
  /** Alt text of the image, and the source of the initials. */
  name: string
  src?: string
  size?: AvatarSize
  /** Shown instead of initials when there is no image. */
  fallback?: string
  /** soft: grey fill; outline: page color with a border, like the profile photo. */
  variant?: 'soft' | 'outline'
  /** Hides the avatar from screen readers, when the name is already written next to it. */
  decorative?: boolean
  className?: string
}

/** A round picture of a person, a company or the assistant, with initials when there is no image. */
export function Avatar({
  name,
  src,
  size = 'md',
  fallback,
  variant = 'soft',
  decorative,
  className,
}: AvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string>()
  const showImage = Boolean(src) && src !== failedSrc
  const named = !decorative && !showImage

  return (
    <span
      className={clsx(styles.avatar, styles[variant], styles[`size-${size}`], className)}
      role={named ? 'img' : undefined}
      aria-label={named ? name : undefined}
      aria-hidden={decorative || undefined}
    >
      {showImage ? (
        <img
          className={styles.image}
          src={src}
          alt={decorative ? '' : name}
          loading="lazy"
          decoding="async"
          onError={() => setFailedSrc(src)}
        />
      ) : (
        <span aria-hidden="true">{fallback ?? initials(name)}</span>
      )}
    </span>
  )
}
