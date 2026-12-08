import type { Metadata } from 'next'
import clsx from 'clsx'
import { createAdminClient } from '@/lib/supabase/server'
import AcknowledgeRun from '@/components/admin/AcknowledgeRun'

export const metadata: Metadata = { title: 'Legal Watch — Admin' }
export const dynamic = 'force-dynamic'

interface Item {
  slug: string; title: string; jurisdiction: string; citation: string | null
  baseline: string; units: number[]; last_status: string; last_note: string | null
  last_sources: string[]; last_checked_at: string | null
}
interface Run {
  id: string; run_at: string; changes: number; unconfirmed: number
  summary: string; report: string | null; acknowledged_at: string | null
}

const STATUS: Record<string, { label: string; cls: string }> = {
  changed:     { label: 'Changed',       cls: 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400' },
  unconfirmed: { label: 'Not confirmed', cls: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' },
  unchanged:   { label: 'No change',     cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' },
  pending:     { label: 'Not checked yet', cls: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400' },
}

function day(iso: string | null) {
  return iso ? new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '—'
}

export default async function LegalWatchPage() {
  const supabase = (await createAdminClient()) as any
  const [itemsRes, runsRes] = await Promise.all([
    supabase.from('legal_watch_items').select('*').order('sort'),
    supabase.from('legal_watch_runs').select('*').order('run_at', { ascending: false }).limit(24),
  ])

  if (itemsRes.error) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Legal Watch</h1>
        <p className="text-sm text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 rounded-lg px-4 py-3">
          Not set up yet: run <code>supabase/migrations/014_legal_watch.sql</code> in the Supabase SQL Editor.
        </p>
      </div>
    )
  }

  const items = (itemsRes.data ?? []) as Item[]
  const runs  = (runsRes.data ?? []) as Run[]
  const last  = runs[0]
  const daysSince = last ? Math.floor((Date.now() - new Date(last.run_at).getTime()) / 86_400_000) : null
  const overdue = daysSince == null || daysSince > 35

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Legal Watch</h1>
        <p className="text-sm text-gray-500 mt-1">
          Once a month Claude checks official sources for changes to the laws the questions rely on.
          It only reports; it never edits a question.
        </p>
      </div>

      {/* ── Latest check ── */}
      <section className={clsx(
        'card p-5 space-y-3 border-l-4',
        !last ? 'border-gray-300' :
        last.changes > 0 && !last.acknowledged_at ? 'border-rose-500' :
        last.unconfirmed > 0 ? 'border-amber-400' : 'border-emerald-500',
      )}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold text-gray-900 dark:text-white">
            {last ? `Last check: ${day(last.run_at)}` : 'No check has run yet'}
          </h2>
          {last && last.changes > 0 && (
            last.acknowledged_at
              ? <span className="text-xs text-gray-500">Reviewed {day(last.acknowledged_at)}</span>
              : <AcknowledgeRun id={last.id} />
          )}
        </div>
        {last ? (
          <>
            <p className="text-sm text-gray-800 dark:text-gray-200">{last.summary}</p>
            <p className="text-xs text-gray-500">
              {last.changes} change{last.changes === 1 ? '' : 's'} · {last.unconfirmed} not confirmed
            </p>
          </>
        ) : (
          <p className="text-sm text-gray-500">The first check runs on the 2nd of next month.</p>
        )}
        {overdue && last && (
          <p className="text-sm text-amber-700 dark:text-amber-400">
            The last check is {daysSince} days old. The monthly run may have failed — it needs your Mac to be on.
          </p>
        )}
        {last?.report && (
          <details className="text-sm">
            <summary className="cursor-pointer text-blue-600 dark:text-blue-400">Full report</summary>
            <pre className="mt-3 whitespace-pre-wrap font-sans text-gray-700 dark:text-gray-300 leading-relaxed">{last.report}</pre>
          </details>
        )}
      </section>

      {/* ── What is watched ── */}
      <section className="space-y-3">
        <h2 className="font-semibold text-gray-900 dark:text-white">What is watched</h2>
        <ul className="space-y-3">
          {items.map((it) => {
            const st = STATUS[it.last_status] ?? STATUS.pending
            return (
              <li key={it.slug} className="card p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={clsx('text-xs px-2 py-0.5 rounded-full font-medium', st.cls)}>{st.label}</span>
                    <span className="font-medium text-gray-900 dark:text-white">{it.title}</span>
                    <span className="text-xs text-gray-400">{it.jurisdiction}</span>
                  </div>
                  <span className="text-xs text-gray-400">Checked {day(it.last_checked_at)}</span>
                </div>
                {it.citation && <p className="text-xs font-mono text-gray-500">{it.citation}</p>}
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  <span className="text-gray-400">Questions assume: </span>{it.baseline}
                </p>
                {it.last_note && (
                  <p className="text-sm text-gray-900 dark:text-gray-100 whitespace-pre-wrap">{it.last_note}</p>
                )}
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  {it.units.length > 0 && (
                    <span className="text-gray-400">Units {it.units.map((u) => `U${u}`).join(', ')}</span>
                  )}
                  {it.last_sources.map((src) => (
                    <a key={src} href={src} target="_blank" rel="noopener noreferrer"
                       className="text-blue-600 dark:text-blue-400 hover:underline truncate max-w-[260px]">
                      {src.replace(/^https?:\/\//, '')}
                    </a>
                  ))}
                </div>
              </li>
            )
          })}
        </ul>
      </section>

      {/* ── History ── */}
      {runs.length > 1 && (
        <section className="space-y-3">
          <h2 className="font-semibold text-gray-900 dark:text-white">Earlier checks</h2>
          <ul className="card divide-y divide-gray-100 dark:divide-gray-800">
            {runs.slice(1).map((r) => (
              <li key={r.id} className="px-4 py-3 text-sm flex flex-wrap gap-x-4 gap-y-1">
                <span className="text-gray-500 w-28 shrink-0">{day(r.run_at)}</span>
                <span className={r.changes > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-gray-500'}>
                  {r.changes} change{r.changes === 1 ? '' : 's'}
                </span>
                <span className="text-gray-700 dark:text-gray-300 flex-1 min-w-0">{r.summary}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
