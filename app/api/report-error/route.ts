import { NextRequest, NextResponse } from 'next/server'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import { sendAdminAlert, escapeHtml } from '@/lib/notify/adminAlert'

const KINDS = ['answer', 'translation', 'flashcard', 'app', 'other'] as const
const KIND_LABEL: Record<string, string> = {
  answer: 'Wrong answer', translation: 'Translation', flashcard: 'Flashcard', app: 'App problem', other: 'Other',
}
const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://repaexam.com'

// Tell the admins right away. A report that sits unseen for weeks is a student
// who stopped trusting the answer key.
async function alertAdmins(opts: {
  kind: string; message: string; questionId: string | null; email: string | null; lang: unknown
}) {
  let where = ''
  let stem = ''
  if (opts.questionId) {
    try {
      const admin = await createAdminClient()
      const { data } = await admin.from('questions')
        .select('unit_id, legacy_id, question_en').eq('id', opts.questionId).single()
      const q = data as { unit_id: number; legacy_id: number; question_en: string } | null
      if (q) {
        where = `U${q.unit_id} · #${q.legacy_id}`
        stem = q.question_en
      }
    } catch { /* the alert still goes out without the question */ }
  }
  const label = KIND_LABEL[opts.kind] ?? opts.kind
  const subject = `New report: ${label}${where ? ` — ${where}` : ''}`
  const html = `
    <div style="font-family:system-ui,sans-serif;max-width:560px">
      <h2 style="margin:0 0 8px">New student report</h2>
      <p style="margin:0 0 12px;color:#555">
        <b>${escapeHtml(label)}</b>${where ? ` · ${escapeHtml(where)}` : ''}
        ${typeof opts.lang === 'string' ? ` · ${escapeHtml(opts.lang.toUpperCase())}` : ''}
        ${opts.email ? `<br>From ${escapeHtml(opts.email)}` : ''}
      </p>
      ${stem ? `<p style="border-left:3px solid #ddd;padding-left:10px;color:#666">${escapeHtml(stem)}</p>` : ''}
      <p style="white-space:pre-wrap;font-size:15px">${escapeHtml(opts.message)}</p>
      <p><a href="${SITE}/admin/reports" style="background:#2563eb;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none">Open reports</a></p>
    </div>`
  await sendAdminAlert(subject, html)
}

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 })

    const body = await req.json().catch(() => ({}))
    const { questionId, kind, message, context } = body as {
      questionId?: string
      kind?: string
      message?: string
      context?: Record<string, unknown>
    }

    const text = String(message ?? '').trim()
    if (!text) {
      return NextResponse.json({ error: 'Please describe the problem.' }, { status: 400 })
    }
    if (text.length > 2000) {
      return NextResponse.json({ error: 'Please keep it under 2000 characters.' }, { status: 400 })
    }

    const { error } = await supabase.from('error_reports').insert({
      user_id:     user.id,
      question_id: questionId ?? null,
      kind:        KINDS.includes(kind as typeof KINDS[number]) ? kind : 'other',
      message:     text,
      // Context is collected automatically so the reporter doesn't have to
      // explain where they were. No progress data, no personal details.
      context: {
        ...(context ?? {}),
        userAgent: req.headers.get('user-agent')?.slice(0, 200) ?? null,
        at: new Date().toISOString(),
      },
    } as any)

    if (error) {
      console.error('[report-error] insert failed:', error)
      return NextResponse.json({ error: 'Could not save your report.' }, { status: 500 })
    }

    // Awaited on purpose: on serverless hosts work left running after the
    // response is sent can be cut off. sendAdminAlert never throws.
    const finalKind = KINDS.includes(kind as typeof KINDS[number]) ? String(kind) : 'other'
    await alertAdmins({
      kind: finalKind, message: text, questionId: questionId ?? null,
      email: user.email ?? null, lang: context?.lang,
    })

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[report-error] unexpected:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
