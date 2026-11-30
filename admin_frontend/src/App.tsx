import { useEffect } from 'react'
import { Toaster } from 'sonner'
import { Sidebar } from './layout/Sidebar'
import { HOME, ROUTES } from './pages/routes'
import { navigate, usePath } from './router/router'
import styles from './App.module.css'

export function App() {
  const path = usePath()
  const route = ROUTES.find((item) => item.path === path)

  useEffect(() => {
    if (!route) navigate(HOME, { replace: true })
  }, [route])

  return (
    <div className={styles.frame}>
      <Sidebar />
      <main className={styles.main}>{route && <route.page />}</main>
      <Toaster theme="dark" richColors position="top-right" duration={4000} closeButton />
    </div>
  )
}
