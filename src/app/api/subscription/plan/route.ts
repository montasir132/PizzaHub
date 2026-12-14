import { NextResponse } from 'next/server'
import { stripe, STRIPE_PRICE_ID } from '@/lib/stripe'

/**
 * GET /api/subscription/plan — public, read-only metadata for the Premium
 * plan. The Price ID stays server-side; only the price itself (amount,
 * currency, interval) — which Stripe already treats as public — is returned.
 */
export async function GET() {
  try {
    if (!STRIPE_PRICE_ID) {
      return NextResponse.json(
        { error: 'Stripe billing is not configured (STRIPE_PRICE_ID is missing).' },
        { status: 500 }
      )
    }

    const price = await stripe.prices.retrieve(STRIPE_PRICE_ID, { expand: ['product'] })
    const product =
      price.product && typeof price.product === 'object' && 'name' in price.product ? price.product : null

    return NextResponse.json({
      priceId: price.id,
      amount: price.unit_amount ?? 0,
      currency: price.currency,
      interval: price.recurring?.interval ?? 'month',
      intervalCount: price.recurring?.interval_count ?? 1,
      productName: product?.name ?? null,
      active: price.active,
    })
  } catch (err) {
    const error = err instanceof Error ? err : new Error('Unknown error')
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
