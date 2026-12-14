import 'server-only'

import Stripe from 'stripe'

const stripeSecretKey = process.env.STRIPE_SECRET_KEY

if (!stripeSecretKey) {
  throw new Error('STRIPE_SECRET_KEY is not set')
}

export const stripe = new Stripe(stripeSecretKey)

/**
 * Stripe Price ID for the monthly Premium plan (server-only — never exposed
 * to the browser). Routes validate it lazily and answer with a clear 500
 * instead of throwing at import time, so a missing billing config can't take
 * down unrelated pages.
 */
export const STRIPE_PRICE_ID = process.env.STRIPE_PRICE_ID ?? ''