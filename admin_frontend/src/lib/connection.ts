import { useSyncExternalStore } from 'react'

export const DEFAULT_API_URL = 'http://localhost:8080'

const API_URL_KEY = 'admin.apiUrl'
// One token per backend URL, so switching the URL also switches the token.
const TOKENS_KEY = 'admin.tokens'

export type Connection = { apiUrl: string; token: string }

let current: Connection | null = null
const listeners = new Set<() => void>()

function readTokens(): Record<string, string> {
  try {
    const tokens: unknown = JSON.parse(localStorage.getItem(TOKENS_KEY) ?? '{}')
    return tokens && typeof tokens === 'object' ? (tokens as Record<string, string>) : {}
  } catch {
    return {}
  }
}

function update(next: Connection): void {
  current = next
  listeners.forEach((listener) => listener())
}

export function getConnection(): Connection {
  if (!current) {
    const apiUrl = localStorage.getItem(API_URL_KEY) || DEFAULT_API_URL
    current = { apiUrl, token: readTokens()[apiUrl] ?? '' }
  }
  return current
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useConnection(): Connection {
  return useSyncExternalStore(subscribe, getConnection)
}

export function setApiUrl(value: string): void {
  const apiUrl = value.trim().replace(/\/+$/, '') || DEFAULT_API_URL
  if (apiUrl === getConnection().apiUrl) return
  localStorage.setItem(API_URL_KEY, apiUrl)
  update({ apiUrl, token: readTokens()[apiUrl] ?? '' })
}

export function setToken(value: string): void {
  const token = value.trim()
  const { apiUrl, token: saved } = getConnection()
  if (token === saved) return
  const tokens = readTokens()
  if (token) tokens[apiUrl] = token
  else delete tokens[apiUrl]
  localStorage.setItem(TOKENS_KEY, JSON.stringify(tokens))
  update({ apiUrl, token })
}
