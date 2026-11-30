import { Play } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { apiFetch, errorMessage, useApi } from '../lib/api'
import { formatDate } from '../lib/format'
import type { JobInfo, JobRun } from '../lib/types'
import { Button, type Column, DataTable, Page } from '../ui'

export function SchedulerPage() {
  const { data, error } = useApi<{ items: JobInfo[] }>('/admin/scheduler/jobs')
  const [running, setRunning] = useState<string | null>(null)

  async function run(name: string) {
    setRunning(name)
    try {
      const result = await apiFetch<JobRun>(`/admin/scheduler/jobs/${encodeURIComponent(name)}/run`, { method: 'POST' })
      if (result.status === 'succeeded') toast.success(`${name} done in ${result.duration_ms} ms`)
      else toast.error(`${name} failed: ${result.error ?? 'unknown error'}`)
    } catch (e) {
      toast.error(errorMessage(e))
    } finally {
      setRunning(null)
    }
  }

  const columns: Column<JobInfo>[] = [
    { label: 'Job', cell: (job) => job.name, tone: 'strong' },
    { label: 'Schedule', cell: (job) => job.schedule },
    { label: 'Timeout', cell: (job) => `${job.timeout_seconds} s`, tone: 'muted' },
    { label: 'Next run', cell: (job) => formatDate(job.next_run), tone: 'muted' },
    {
      label: 'Actions',
      actions: true,
      cell: (job) => (
        <Button
          variant="secondary"
          size="sm"
          leadingIcon={Play}
          disabled={running === job.name}
          onClick={() => run(job.name)}
        >
          Run now
        </Button>
      ),
    },
  ]

  return (
    <Page title="Scheduler">
      <DataTable columns={columns} rows={data?.items} rowKey={(job) => job.name} error={error} empty="No jobs" />
    </Page>
  )
}
