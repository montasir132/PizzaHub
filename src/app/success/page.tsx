import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { stripe } from "@/lib/stripe";
import SuccessVerification, { type SuccessOutcome } from "@/components/subscription/SuccessVerification";

/**
 * Stripe Checkout return page (success_url). The checkout session is read
 * server-side with the secret key and must belong to the signed-in user —
 * nothing here activates Premium; the client verifier only reports what the
 * backend's subscription status says.
 */
export default async function Success({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string }>;
}) {
  const { session_id } = await searchParams;

  // Verification needs the signed-in user (Better Auth session cookie).
  const session = await auth.api.getSession({ headers: await headers() });
  const user = session?.user;
  if (!user) {
    const back = `/success?session_id=${encodeURIComponent(session_id ?? "")}`;
    redirect(`/sign-in?next=${encodeURIComponent(back)}`);
  }

  if (!session_id || !session_id.startsWith("cs_")) {
    return (
      <SuccessVerification
        userId={user.id}
        outcome="invalid"
        sessionId={null}
        amountTotal={null}
        currency={null}
      />
    );
  }

  let outcome: SuccessOutcome = "invalid";
  let amountTotal: number | null = null;
  let currency: string | null = null;

  try {
    const checkout = await stripe.checkout.sessions.retrieve(session_id);

    // The session must have been created for this user (vendor id was written
    // into metadata/client_reference_id by our checkout route).
    const owner = checkout.metadata?.vendorId ?? checkout.client_reference_id ?? "";
    const owns = owner === user.id;

    if (!owns) {
      outcome = "forbidden";
    } else if (checkout.status === "complete" && checkout.mode === "subscription") {
      outcome = "complete";
      amountTotal = checkout.amount_total;
      currency = checkout.currency;
    } else if (checkout.status === "expired") {
      outcome = "expired";
    } else {
      // Still open (checkout never finished): send the vendor back to the
      // dashboard instead of lingering on the success page.
      redirect("/dashboard/subscription");
    }
  } catch {
    outcome = "invalid";
  }

  return (
    <main className="mx-auto w-full max-w-xl px-4 py-10 sm:py-16">
      <SuccessVerification
        userId={user.id}
        outcome={outcome}
        sessionId={outcome === "complete" ? session_id : null}
        amountTotal={amountTotal}
        currency={currency}
      />
    </main>
  );
}
