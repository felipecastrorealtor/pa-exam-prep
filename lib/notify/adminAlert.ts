/**
 * Email the admins about something that needs a person: a student report, a
 * legal change. Never throws — a failed alert must not fail the request that
 * triggered it — and returns whether the email was accepted by Resend.
 *
 * Recipients: ADMIN_ALERT_EMAIL (comma-separated) when set, otherwise every
 * profile whose role is 'admin'.
 */
import { createAdminClient } from '@/lib/supabase/server'

export async function adminRecipients(): Promise<string[]> {
  const fromEnv = (process.env.ADMIN_ALERT_EMAIL ?? '')
    .split(',').map((s) => s.trim()).filter(Boolean)
  if (fromEnv.length) return fromEnv
  try {
    const admin = await createAdminClient()
    const { data } = await admin.from('profiles').select('email').eq('role', 'admin')
    return ((data ?? []) as { email: string | null }[])
      .map((p) => p.email ?? '').filter(Boolean)
  } catch (err) {
    console.error('[admin-alert] could not read admin emails:', err)
    return []
  }
}

export async function sendAdminAlert(subject: string, html: string): Promise<boolean> {
  if (!process.env.RESEND_API_KEY) {
    console.warn('[admin-alert] RESEND_API_KEY not set — alert not sent:', subject)
    return false
  }
  const to = await adminRecipients()
  if (to.length === 0) {
    console.warn('[admin-alert] no admin recipients — alert not sent:', subject)
    return false
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM ?? 'Real Estate PA Exam <noreply@repaexam.com>',
        to,
        subject,
        html,
      }),
      // A slow email provider must not hold the student's request open.
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) {
      console.error('[admin-alert] Resend refused:', res.status, (await res.text()).slice(0, 300))
      return false
    }
    return true
  } catch (err) {
    console.error('[admin-alert] send failed:', err)
    return false
  }
}

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string))
}
