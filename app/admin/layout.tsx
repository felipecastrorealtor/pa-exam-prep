import { redirect } from 'next/navigation'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import type { ReactNode } from 'react'
import AdminNav from '@/components/admin/AdminNav'

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'admin') redirect('/')

  // Counts for the red badges in the menu, so a waiting report or an unread
  // legal change shows on every admin page, not only on its own tab.
  const admin = await createAdminClient()
  const [reportsRes, legalRes] = await Promise.all([
    admin.from('error_reports').select('id', { count: 'exact', head: true }).eq('status', 'open'),
    // Missing until migration 014 runs; an error just means no badge.
    (admin as any).from('legal_watch_runs').select('id', { count: 'exact', head: true })
      .gt('changes', 0).is('acknowledged_at', null),
  ])
  const badges = {
    '/admin/reports':     reportsRes.error ? 0 : reportsRes.count ?? 0,
    '/admin/legal-watch': legalRes.error ? 0 : legalRes.count ?? 0,
  }

  return (
    // min-h-screen is 100vh, which on iOS Safari is the address-bar-hidden
    // height — taller than the visible page, so there is always a dead strip
    // of background below the content to scroll into. dvh tracks the real
    // viewport.
    <div className="min-h-[100dvh] bg-gray-50 dark:bg-gray-950 overflow-x-hidden">
      <AdminNav email={user.email ?? ''} badges={badges} />
      <main className="max-w-6xl mx-auto px-4 py-8 w-full">
        {children}
      </main>
    </div>
  )
}
