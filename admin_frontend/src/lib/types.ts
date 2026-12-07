// Response shapes of the backend, see backend/internal/admin/<resource>/v1/dto.go and backend/openapi/admin.yaml.

export type Page<T> = { items: T[]; next_cursor?: string }

export type UserRow = {
  id: string
  email: string
  name: string
  created_at: string
}

export type OrderRow = {
  id: string
  user_id: string
  item: string
  amount_cents: number
  created_at: string
}

export type JobInfo = {
  name: string
  schedule: string
  timeout_seconds: number
  next_run: string
}

export type JobRun = {
  job: string
  status: 'succeeded' | 'failed'
  duration_ms: number
  error?: string
}
