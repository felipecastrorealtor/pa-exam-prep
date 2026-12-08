/**
 * PATCH /api/admin/legal-watch — mark a legal-watch run as reviewed, which
 * clears the badge in the admin menu and the banner on the dashboard.
 */
import { NextRequest, NextResponse } from 'next/server'
import { createClient, createAdminClient } from '@/lib/supabase/server'

export async function PATCH(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 })

  const { data: profile } = await supabase
    .from('profiles').select('role').eq('id', user.id).single()
  if ((profile as { role?: string } | null)?.role !== 'admin') {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 })
  }

  const body = await req.json().catch(() => ({})) as { id?: unknown }
  if (typeof body.id !== 'string') return NextResponse.json({ error: 'bad_request' }, { status: 400 })

  const admin = (await createAdminClient()) as any
  const { data, error } = await admin
    .from('legal_watch_runs')
    .update({ acknowledged_at: new Date().toISOString(), acknowledged_by: user.id })
    .eq('id', body.id)
    .select('id')
  if (error || !data?.length) {
    console.error('[admin/legal-watch] update failed:', error?.message ?? 'no rows')
    return NextResponse.json({ error: 'update_failed' }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
