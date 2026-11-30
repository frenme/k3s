import { useSyncExternalStore } from 'react'

// pushState and replaceState fire no event, so navigate sends popstate itself.
function subscribe(listener: () => void): () => void {
  window.addEventListener('popstate', listener)
  return () => window.removeEventListener('popstate', listener)
}

const getPath = () => window.location.pathname

export function usePath(): string {
  return useSyncExternalStore(subscribe, getPath)
}

export function navigate(path: string, { replace = false } = {}): void {
  if (path === getPath()) return
  if (replace) window.history.replaceState(null, '', path)
  else window.history.pushState(null, '', path)
  window.dispatchEvent(new PopStateEvent('popstate'))
}
