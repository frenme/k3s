import useSWR from 'swr'
import useSWRInfinite from 'swr/infinite'
import { getConnection, useConnection } from './connection'
import type { Page } from './types'

export class ApiError extends Error {
  status: number
  code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

type ErrorBody = { code?: string; message?: string; details?: string[] }

/** Calls the gateway: path is relative to /api/v1, e.g. /admin/users. */
export async function apiFetch<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const { apiUrl, token } = getConnection()
  const headers: Record<string, string> = {}
  if (token) headers.Authorization = `Bearer ${token}`
  if (init.body !== undefined) headers['Content-Type'] = 'application/json'

  let response: Response
  try {
    response = await fetch(`${apiUrl}/api/v1${path}`, {
      method: init.method ?? 'GET',
      headers,
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    })
  } catch {
    // The browser hides the reason: a wrong URL, the backend is down or CORS refused the origin.
    throw new ApiError(0, 'unreachable', `Cannot reach ${apiUrl}`)
  }

  const data: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    const body = (data ?? {}) as ErrorBody
    const message = [body.message ?? response.statusText, ...(body.details ?? [])].join(': ')
    throw new ApiError(response.status, body.code ?? 'error', message)
  }
  return data as T
}

type Key = readonly [apiUrl: string, token: string, path: string]

const fetchKey = <T>([, , path]: Key) => apiFetch<T>(path)

const OPTIONS = { revalidateOnFocus: false, shouldRetryOnError: false }

export function useApi<T>(path: string) {
  const { apiUrl, token } = useConnection()
  return useSWR<T, ApiError, Key>([apiUrl, token, path], fetchKey<T>, OPTIONS)
}

/** Cursor pages of a list: load the next one with setSize(size + 1). */
export function useApiPages<T>(path: string, limit = 50) {
  const { apiUrl, token } = useConnection()
  return useSWRInfinite<Page<T>, ApiError>(
    (_index, previous: Page<T> | null): Key | null => {
      if (previous && !previous.next_cursor) return null
      const cursor = previous?.next_cursor ? `&cursor=${encodeURIComponent(previous.next_cursor)}` : ''
      return [apiUrl, token, `${path}?limit=${limit}${cursor}`]
    },
    fetchKey<Page<T>>,
    OPTIONS,
  )
}

/** The message of a failed call, for a toast. */
export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}
