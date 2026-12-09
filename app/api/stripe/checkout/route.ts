import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { hasAccess } from '@/lib/access'
import { createCheckoutSession, hasStripeSubscriptionHistory, InvalidPromoCodeError } from '@/lib/stripe'

/**
 * POST /api/stripe/checkout
 * Body: { promoCode?: string, requestTrial?: boolean }
 *
 * The client may ASK for a trial; only this route decides whether it gets one.
 * Every failure path returns JSON so the button can always recover.
 */
export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'unauthenticated' }, { status: 401 })
    }

    let promoCode: string | undefined
    let requestTrial = true
    try {
      const body = await req.json()
      promoCode   = body?.promoCode || undefined
      requestTrial = body?.requestTrial !== false
    } catch {
      // no body is fine
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('stripe_customer_id, trial_used_at, subscription_status')
      .eq('id', user.id)
      .single()

    const p = profile as {
      stripe_customer_id: string | null
      trial_used_at: string | null
      subscription_status: string | null
    } | null

    // ── Eligibility, decided here and nowhere else ──────────────────────────
    // 1. our own flag, 2. an existing/past subscription, 3. Stripe's history.
    let trialUsed = Boolean(p?.trial_used_at)

    if (!trialUsed && p?.subscription_status &&
        ['trialing', 'expired', 'active', 'past_due', 'canceled'].includes(p.subscription_status)) {
      trialUsed = true
    }
    if (!trialUsed && p?.stripe_customer_id) {
      trialUsed = await hasStripeSubscriptionHistory(p.stripe_customer_id)
    }

    const withTrial = requestTrial && !trialUsed

    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '')

    const session = await createCheckoutSession({
      userId:     user.id,
      email:      user.email!,
      customerId: p?.stripe_customer_id ?? null,
      promoCode,
      withTrial,
      successUrl: `${siteUrl}/study?checkout=success`,
      cancelUrl:  `${siteUrl}/subscribe?checkout=canceled`,
    })

    if (!session.url) {
      console.error('[stripe/checkout] session created without a url:', session.id)
      return NextResponse.json(
        { error: 'Stripe did not return a checkout link. Please try again.' },
        { status: 502 }
      )
    }

    // Tell the client what it actually got, so the UI can stop promising a
    // trial the account is not entitled to.
    return NextResponse.json({ url: session.url, withTrial, trialUsed })
  } catch (err) {
    // A code that does not exist is the person's typo, not a server fault.
    // 400 with a precise message, so the page can point at the field instead
    // of showing "could not start checkout".
    if (err instanceof InvalidPromoCodeError) {
      return NextResponse.json({ error: 'invalid_promo_code' }, { status: 400 })
    }

    const e = err as { message?: string; type?: string }
    console.error('[stripe/checkout] failed:', e?.type, e?.message)

    // Configuration problems are ours, not the user's — say something useful
    // without leaking key material or Stripe internals.
    const raw = e?.message ?? ''
    const msg = /No such price|STRIPE_PRICE_MONTHLY/i.test(raw)
      ? 'Billing is not configured correctly yet. Please contact support.'
      : /No such coupon|No such promotion code/i.test(raw)
      ? 'That promo code is not available right now. Try again without it.'
      : /API key|Invalid API Key|publishable|API version|Managed Payments/i.test(raw)
      ? 'Billing is not configured correctly yet. Please contact support.'
      : 'Could not start checkout. Please try again.'

    return NextResponse.json({ error: msg }, { status: 500 })
  }
}

/**
 * GET /api/stripe/checkout — trial eligibility, so the page can render the
 * right copy before the user clicks anything.
 */
export async function GET() {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 })

    const { data: profile } = await supabase
      .from('profiles')
      .select('stripe_customer_id, trial_used_at, subscription_status, subscription_expires_at, role')
      .eq('id', user.id)
      .single()

    const p = profile as {
      stripe_customer_id: string | null
      trial_used_at: string | null
      subscription_status: string | null
      subscription_expires_at: string | null
      role: string | null
    } | null

    let trialUsed = Boolean(p?.trial_used_at)
    if (!trialUsed && p?.subscription_status &&
        ['trialing', 'expired', 'active', 'past_due', 'canceled'].includes(p.subscription_status)) {
      trialUsed = true
    }
    if (!trialUsed && p?.stripe_customer_id) {
      trialUsed = await hasStripeSubscriptionHistory(p.stripe_customer_id)
    }

    // The page needs to know whether this account ALREADY has access, so it can
    // show the subscribed state instead of asking a paying member to pay again.
    const status = p?.subscription_status ?? null
    // Same rule as the gate that guards /study. When these two disagreed, the
    // gate sent the person here and this told them they were already
    // subscribed, which is a loop with no way out.
    const isSubscribed = hasAccess(p)

    return NextResponse.json({
      trialUsed,
      status,
      isSubscribed,
      // A billing portal only exists for accounts Stripe knows about; a
      // free_access member has no customer and so cannot be sent there.
      canManageBilling: Boolean(p?.stripe_customer_id),
      expiresAt: p?.subscription_expires_at ?? null,
    })
  } catch (err) {
    console.error('[stripe/checkout] eligibility check failed:', err)
    // Unknown eligibility — the page shows both options.
    return NextResponse.json({ trialUsed: null, status: null, isSubscribed: false, canManageBilling: false })
  }
}
