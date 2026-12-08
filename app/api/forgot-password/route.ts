import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { resetPasswordHtml, RESET_PASSWORD_SUBJECT } from '@/lib/email/resetPasswordEmail'

export async function POST(req: NextRequest) {
  try {
    const { email, redirectTo } = await req.json()
    if (!email) return NextResponse.json({ error: 'Email required' }, { status: 400 })

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    )

    // Generate recovery link server-side — no SMTP involved at this step
    const { data, error } = await supabase.auth.admin.generateLink({
      type: 'recovery',
      email,
      options: {
        redirectTo: redirectTo ?? `${process.env.NEXT_PUBLIC_SITE_URL ?? 'https://repaexam.com'}/reset-password`,
      },
    })

    // Never reveal whether an account exists for this address (user enumeration).
    // Log the real reason server-side; tell the client the same thing either way.
    if (error) {
      console.error('[forgot-password] generateLink error:', error)
      return NextResponse.json({ ok: true })
    }

    const link = data.properties?.action_link
    if (!link) {
      console.error('[forgot-password] no action_link returned')
      return NextResponse.json({ ok: true })
    }

    const html = resetPasswordHtml(link)

    // Send via Resend. If the custom domain isn't verified yet, fall back to
    // Resend's shared sender so the flow still works while DNS propagates.
    const PRIMARY  = process.env.EMAIL_FROM ?? 'Real Estate PA Exam <noreply@repaexam.com>'
    const FALLBACK = 'Real Estate PA Exam <onboarding@resend.dev>'

    const send = async (from: string) => {
      return fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        },
        body: JSON.stringify({
          from,
          to: [email],
          subject: RESET_PASSWORD_SUBJECT,
          html,
        }),
      })
    }

    let res = await send(PRIMARY)

    if (!res.ok) {
      const err = await res.json().catch(() => ({} as any))
      const notVerified = typeof err?.message === 'string' &&
        /not verified|domain is not/i.test(err.message)

      if (notVerified && PRIMARY !== FALLBACK) {
        console.warn('[forgot-password] domain not verified, using fallback sender')
        res = await send(FALLBACK)
        if (!res.ok) {
          const err2 = await res.json().catch(() => ({} as any))
          console.error('[forgot-password] fallback sender also failed:', err2)
          // fall through to the Supabase fallback below
        }
      } else {
        console.error('[forgot-password] Resend error:', err)
      }
    }

    // Last resort: let Supabase send it with its own email service.
    // Requires custom SMTP to be OFF in Supabase (Auth -> Settings -> SMTP),
    // otherwise Supabase relays through the same unverified sender and fails.
    if (!res.ok) {
      console.warn('[forgot-password] Resend unavailable, falling back to Supabase email')
      const anon = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      )
      const { error: sbErr } = await anon.auth.resetPasswordForEmail(email, {
        redirectTo: redirectTo ?? `${process.env.NEXT_PUBLIC_SITE_URL ?? 'https://repaexam.com'}/reset-password`,
      })
      if (sbErr) {
        console.error('[forgot-password] Supabase fallback failed:', sbErr)
        return NextResponse.json({ error: 'Failed to send email' }, { status: 500 })
      }
    }

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[forgot-password] unexpected error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
