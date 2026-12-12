import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import AuthLayout from "@/components/auth/AuthLayout";
import AuthBrandPanel from "@/components/auth/AuthBrandPanel";
import SignInForm from "@/components/auth/SignInForm";
import { getSafeRedirect, normalizeRole, resolvePostLoginPath } from "@/components/auth/auth-data";

export const metadata = {
  title: "Sign In | PizzaHub",
  description: "Sign in to your PizzaHub account and continue ordering your favorite pizzas.",
};

interface SignInPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const sp = await searchParams;
  // `?next=` (or the Better Auth `callbackURL` alias) requests a destination
  // after login — only same-origin paths are honoured.
  const next = getSafeRedirect(sp.next ?? sp.callbackURL);

  // Already signed in (e.g. returning from Google OAuth): skip the form and
  // apply the same redirect rules as the client does after email sign-in.
  const session = await auth.api.getSession({ headers: await headers() });
  if (session) redirect(resolvePostLoginPath(next, normalizeRole(session.user.role)));

  return <AuthLayout brand={<AuthBrandPanel variant="sign-in" />} form={<SignInForm next={next} />} />;
}
