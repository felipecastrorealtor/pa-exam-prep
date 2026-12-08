'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function AcknowledgeRun({ id }: { id: string }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function acknowledge() {
    setBusy(true)
    setError('')
    try {
      const res = await fetch('/api/admin/legal-watch', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      })
      if (!res.ok) throw new Error()
      router.refresh()
    } catch {
      setError('Could not save. Try again.')
    }
    setBusy(false)
  }

  return (
    <span className="flex items-center gap-2">
      {error && <span className="text-xs text-red-600">{error}</span>}
      <button onClick={acknowledge} disabled={busy}
        className="btn-ghost px-3 py-1.5 text-sm text-emerald-600 dark:text-emerald-400 disabled:opacity-50">
        Mark as reviewed
      </button>
    </span>
  )
}
