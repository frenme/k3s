import clsx from 'clsx'
import { KeyRound, Shield } from 'lucide-react'
import type { KeyboardEvent } from 'react'
import { useApi } from '../lib/api'
import { setApiUrl, setToken, useConnection } from '../lib/connection'
import type { Page, UserRow } from '../lib/types'
import { HOME, ROUTES } from '../pages/routes'
import { Link } from '../router/Link'
import { usePath } from '../router/router'
import { Icon, TextField } from '../ui'
import styles from './Sidebar.module.css'

function blurOnEnter(event: KeyboardEvent<HTMLInputElement>) {
  if (event.key === 'Enter') event.currentTarget.blur()
}

function AuthStatus() {
  const { token } = useConnection()
  const { data, error } = useApi<Page<UserRow>>('/admin/users?limit=1')

  let status = { text: 'checking...', tone: styles.muted }
  if (!token) status = { text: 'no token', tone: styles.danger }
  else if (error?.status === 401 || error?.status === 403) status = { text: 'auth failed', tone: styles.danger }
  else if (error) status = { text: 'unreachable', tone: styles.danger }
  else if (data) status = { text: 'auth ok', tone: styles.success }

  return <span className={clsx(styles.status, status.tone)}>{status.text}</span>
}

export function Sidebar() {
  const path = usePath()
  const { apiUrl, token } = useConnection()

  return (
    <aside className={styles.sidebar}>
      <Link href={HOME} className={styles.brand}>
        <span className={styles.logo}>
          <Icon icon={Shield} />
        </span>
        <span className={styles.ellipsis}>Admin</span>
      </Link>

      {/* Inputs are saved on blur or Enter; the key resets them when the saved value changes. */}
      <div className={styles.connection}>
        <TextField
          key={`url-${apiUrl}`}
          size="sm"
          type="url"
          defaultValue={apiUrl}
          onBlur={(event) => setApiUrl(event.currentTarget.value)}
          onKeyDown={blurOnEnter}
          placeholder="Backend URL"
          aria-label="Backend URL"
        />
        <div className={styles.tokenLabel}>
          <Icon icon={KeyRound} size="sm" />
          <span>Admin JWT</span>
          <AuthStatus />
        </div>
        <TextField
          key={`token-${apiUrl}-${token}`}
          size="sm"
          type="password"
          defaultValue={token}
          onBlur={(event) => setToken(event.currentTarget.value)}
          onKeyDown={blurOnEnter}
          placeholder="JWT"
          aria-label="Admin JWT"
        />
      </div>

      <nav className={styles.nav}>
        {ROUTES.map((route) => (
          <Link
            key={route.path}
            href={route.path}
            aria-current={route.path === path ? 'page' : undefined}
            className={clsx(styles.link, route.path === path && styles.active)}
          >
            <Icon icon={route.icon} />
            <span className={styles.ellipsis}>{route.label}</span>
          </Link>
        ))}
      </nav>
    </aside>
  )
}
