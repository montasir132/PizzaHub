import { NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { stripe, STRIPE_PRICE_ID } from '@/lib/stripe'

/** Same role normalization the dashboard layout and NavbarContent use. */
const KNOWN_ROLES = ['customer', 'vendor', 'admin'] as const

function normalizeRole(role: unknown): string | null {
  if (typeof role !== 'string') return null
  const normalized = role.trim()
  return (KNOWN_ROLES as readonly string[]).includes(normalized) ? normalized : null
}

/**
 * Best-effort "already subscribed?" check against the existing backend
 * GET /getSubscription — identity comes from the verified Better Auth session
 * (a JWT is minted server-side from the session cookie, never taken from the
 * request body). The backend re-checks role/blocked status itself. A backend
 * hiccup never blocks checkout; an active Premium plan does (409).
 */
async function hasActivePremium(headersList: Headers): Promise<boolean> {
  const template = process.env.NEXT_PUBLIC_GET_SUBSCRIPTION_API_URL ?? ''
  if (!template) return false
  const base = process.env.NEXT_PUBLIC_API_BASE_URL ?? ''
  const url = /^https?:\/\//i.test(template)
    ? template
    : `${base.replace(/\/$/, '')}/${template.replace(/^\//, '')}`
  try {
    const { token } = await auth.api.getToken({ headers: headersList })
    const res = await fetch(url, {
      cache: 'no-store',
      headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
    })
    if (!res.ok) return false
    const json = (await res.json().catch(() => null)) as { data?: Record<string, unknown> } | null
    const data = json?.data
    if (!data) return false
    const plan = typeof data.plan === 'string' ? data.plan.trim().toLowerCase() : ''
    const expiresAt = typeof data.expiresAt === 'string' ? data.expiresAt : ''
    const notExpired = !expiresAt || new Date(expiresAt).getTime() > Date.now()
    return (data.isPremium === true || plan === 'premium') && notExpired
  } catch {
    return false
  }
}

/**
 * POST /api/checkout_sessions — starts a recurring (monthly) Stripe Checkout
 * for the Premium plan.
 *
 * Identity is taken exclusively from the Better Auth session cookie; the
 * request body is ignored, so a vendor id / role sent by the client can never
 * be trusted here. Only authenticated vendors may subscribe, and a vendor on
 * an active Premium plan is rejected with 409.
 */
export async function POST() {
  try {
    if (!STRIPE_PRICE_ID) {
      return NextResponse.json(
        { error: 'Stripe billing is not configured (STRIPE_PRICE_ID is missing).' },
        { status: 500 }
      )
    }

    const headersList = await headers()

    const sessionList = await auth.api.getSession({ headers: headersList })
    const user = sessionList?.user
    if (!user) {
      return NextResponse.json({ error: 'You must be signed in to start a subscription.' }, { status: 401 })
    }
    if (normalizeRole(user.role) !== 'vendor') {
      return NextResponse.json({ error: 'Only vendors can start a subscription.' }, { status: 403 })
    }
    if (await hasActivePremium(headersList)) {
      return NextResponse.json(
        { error: 'You already have an active Premium subscription.' },
        { status: 409 }
      )
    }

    const origin = headersList.get('origin') ?? new URL(headersList.get('referer') ?? 'http://localhost:3000').origin

    // Recurring monthly subscription — the price comes from the server-side
    // Price ID, never from the client. Cancel returns to the vendor dashboard.
    const checkout = await stripe.checkout.sessions.create({
      mode: 'subscription',
      line_items: [
        {
          price: STRIPE_PRICE_ID,
          quantity: 1,
        },
      ],
      success_url: `${origin}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/dashboard/subscription`,
      client_reference_id: user.id,
      metadata: { vendorId: user.id },
      subscription_data: { metadata: { vendorId: user.id } },
    })

    if (!checkout.url) {
      return NextResponse.json({ error: 'Checkout session URL is unavailable' }, { status: 500 })
    }

    // JSON (not a 303) so the client button can show a loading state first.
    return NextResponse.json({ url: checkout.url })
  } catch (err) {
    const error = err instanceof Error ? err : new Error('Unknown error')
    const statusCode =
      typeof err === 'object' &&
      err !== null &&
      'statusCode' in err &&
      typeof (err as { statusCode?: unknown }).statusCode === 'number'
        ? (err as { statusCode: number }).statusCode
        : 500

    return NextResponse.json({ error: error.message }, { status: statusCode })
  }
}
