"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useAnimationControls } from "motion/react";
import { toast } from "@heroui/react";
import { Check, Loader2, Mail } from "lucide-react";
import { cn } from "cn";
import { authClient } from "@/lib/auth-client";
import FormInput from "./FormInput";
import PasswordInput from "./PasswordInput";
import SocialAuthButton from "./SocialAuthButton";
import {
  fieldVariants,
  focusRingCls,
  getSafeRedirect,
  normalizeRole,
  resolvePostLoginPath,
  staggerContainer,
  validateSignIn,
  type SignInErrors,
  type SignInValues,
} from "./auth-data";

type Status = "idle" | "submitting" | "redirecting";

const EMPTY: SignInValues = { email: "", password: "", rememberMe: true };

interface AuthClientError {
  code?: string | null;
  message?: string | null;
}

interface SignInFormProps {
  /** Same-origin destination requested before login (`?next=`), already validated server-side. */
  next?: string | null;
}

/**
 * Email/password sign-in integrated with the existing Better Auth setup.
 * Handles validation, loading states, duplicate-submit prevention, toasts,
 * "Remember me" and the post-login redirect (explicit destination → role).
 */
export default function SignInForm({ next = null }: SignInFormProps) {
  const router = useRouter();
  // Re-validate on the client too — never trust a redirect target blindly.
  const safeNext = getSafeRedirect(next);
  const [values, setValues] = useState<SignInValues>(EMPTY);
  const [errors, setErrors] = useState<SignInErrors>({});
  const [status, setStatus] = useState<Status>("idle");
  const [googleLoading, setGoogleLoading] = useState(false);
  const redirectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shake = useAnimationControls();

  useEffect(
    () => () => {
      if (redirectTimer.current) clearTimeout(redirectTimer.current);
    },
    []
  );

  const busy = status !== "idle" || googleLoading;

  function clearError(key: keyof SignInValues) {
    setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
  }

  function update(key: keyof SignInValues) {
    return (event: React.ChangeEvent<HTMLInputElement>) => {
      setValues((prev) => ({ ...prev, [key]: event.target.value }));
      clearError(key);
    };
  }

  /** Subtle shake on invalid submit; MotionConfig honours prefers-reduced-motion. */
  function nudgeForm() {
    shake.start({ x: [0, -6, 6, -4, 4, 0], transition: { duration: 0.35 } });
  }

  function reportError(error: AuthClientError | null, fallbackTitle: string) {
    const code = error?.code ?? "";
    const message = error?.message ?? "";

    if (code === "INVALID_EMAIL_OR_PASSWORD") {
      setErrors((prev) => ({ ...prev, password: "Incorrect email or password." }));
      toast.danger("Incorrect email or password", {
        description: "Check your details, or continue with Google instead.",
      });
      document.getElementById("si-password")?.focus();
      return;
    }
    if (code === "INVALID_EMAIL") {
      setErrors((prev) => ({ ...prev, email: "Enter a valid email address." }));
      toast.danger("Invalid email", { description: "Check the address and try again." });
      return;
    }
    // Better Auth's rate limiter answers 429 with a plain message (no code).
    if (code === "TOO_MANY_REQUESTS" || code === "RATE_LIMITED" || /too many requests/i.test(message)) {
      toast.warning("Too many attempts", { description: "Please wait a moment before trying again." });
      return;
    }
    toast.danger(fallbackTitle, { description: message || "Something went wrong. Please try again." });
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status !== "idle") return; // guard against duplicate submissions

    const validationErrors = validateSignIn(values);
    setErrors(validationErrors);
    const firstInvalid = (Object.keys(validationErrors) as (keyof SignInValues)[]).find(
      (key) => validationErrors[key]
    );
    if (firstInvalid) {
      document.getElementById(`si-${firstInvalid}`)?.focus();
      nudgeForm();
      return;
    }

    setStatus("submitting");
    try {
      const payload = {
        email: values.email.trim().toLowerCase(),
        password: values.password,
        rememberMe: values.rememberMe,
      };
      const { data, error } = await authClient.signIn.email(payload);

      if (error) {
        reportError(error, "Could not sign you in");
        setStatus("idle");
        return;
      }

      // The role comes from the authenticated session — never from the form.
      const role = normalizeRole((data?.user as { role?: unknown } | undefined)?.role);
      toast.success("Welcome back!", {
        description: "Opening your PizzaHub…",
        timeout: 4000,
      });
      setStatus("redirecting");
        redirectTimer.current = setTimeout(() => {
          router.replace(resolvePostLoginPath(safeNext, role));
          router.refresh();  
        }, 1600);
    } catch {
      toast.danger("Network error", {
        description: "We couldn't reach the server. Check your connection and try again.",
      });
      setStatus("idle");
    }
  }

  async function handleGoogle() {
    if (busy) return;
    setGoogleLoading(true);
    try {
      // Returning from Google lands on `next` (or /sign-in, whose server
      // component redirects by the session's actual role).
      const { error } = await authClient.signIn.social({
        provider: "google",
        callbackURL: safeNext ?? "/sign-in",
      });
      if (error) {
        reportError(error, "Could not continue with Google");
        setGoogleLoading(false);
      }
      // On success the browser leaves for Google — keep the loading state.
    } catch {
      toast.danger("Could not continue with Google", {
        description: "Check your connection and try again.",
      });
      setGoogleLoading(false);
    }
  }

  return (
    <motion.div animate={shake} initial={false}>
      <motion.form
        variants={staggerContainer}
        initial="hidden"
        animate="show"
        onSubmit={handleSubmit}
        noValidate
        aria-labelledby="si-heading"
        className="space-y-5"
      >
        <motion.div variants={fieldVariants} className="space-y-1.5">
          <h1 id="si-heading" className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            Welcome Back
          </h1>
          <p className="text-sm leading-6 text-foreground/70">
            Sign in to continue to your PizzaHub account.
          </p>
        </motion.div>

        <FormInput
          id="si-email"
          name="email"
          label="Email"
          type="email"
          icon={Mail}
          autoComplete="email"
          inputMode="email"
          required
          placeholder="you@example.com"
          value={values.email}
          onChange={update("email")}
          error={errors.email}
        />

        <PasswordInput
          id="si-password"
          name="password"
          label="Password"
          autoComplete="current-password"
          placeholder="Enter your password"
          showRequirements={false}
          value={values.password}
          onChange={(password) => {
            setValues((prev) => ({ ...prev, password }));
            clearError("password");
          }}
          error={errors.password}
        />

        <motion.div variants={fieldVariants}>
          <label
            htmlFor="si-remember"
            className="flex w-fit cursor-pointer items-center gap-2.5 py-1 text-sm text-foreground/75 select-none"
          >
            <span className="relative">
              <input
                id="si-remember"
                name="rememberMe"
                type="checkbox"
                checked={values.rememberMe}
                onChange={(event) => setValues((prev) => ({ ...prev, rememberMe: event.target.checked }))}
                className={cn(
                  "peer size-5 appearance-none rounded-md border border-border bg-card",
                  "shadow-[0_2px_0_0_var(--border)] transition-all",
                  "checked:border-primary checked:bg-primary checked:shadow-none hover:border-primary/40",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                )}
              />
              <Check
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 text-white opacity-0 transition-opacity peer-checked:opacity-100"
              />
            </span>
            Remember me
          </label>
        </motion.div>

        <motion.div variants={fieldVariants} className="pt-1">
          <motion.button
            type="submit"
            disabled={busy}
            whileHover={busy ? undefined : { y: -2 }}
            whileTap={busy ? undefined : { scale: 0.98 }}
            transition={{ type: "spring", stiffness: 400, damping: 26 }}
            className={cn(
              // Gradient base + Uiverse-inspired skewed panel that sweeps in on hover.
              "relative flex h-12 w-full items-center justify-center overflow-hidden rounded-xl bg-linear-to-r from-primary to-secondary px-4",
              "text-sm font-bold text-white shadow-[0_12px_24px_-14px_var(--primary)]",
              "before:absolute before:inset-y-0 before:left-[-10%] before:z-0 before:h-full before:w-[120%]",
              "before:translate-x-[-135%] before:skew-x-30 before:bg-primary-hover before:content-['']",
              "before:transition-transform before:duration-400 before:ease-[cubic-bezier(0.3,1,0.8,1)]",
              "hover:before:translate-x-0 disabled:cursor-not-allowed disabled:opacity-70",
              focusRingCls
            )}
          >
            <span className="relative z-10 flex items-center gap-2">
              {status === "idle" ? (
                "Sign In"
              ) : (
                <>
                  <Loader2 aria-hidden="true" className="size-4.5 animate-spin" />
                  {status === "submitting" ? "Signing in…" : "Redirecting…"}
                </>
              )}
            </span>
          </motion.button>
        </motion.div>

        <motion.div variants={fieldVariants} className="flex items-center gap-3" aria-hidden="true">
          <span className="h-px flex-1 bg-border" />
          <span className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
            or continue with
          </span>
          <span className="h-px flex-1 bg-border" />
        </motion.div>

        <motion.div variants={fieldVariants}>
          <SocialAuthButton provider="google" onClick={handleGoogle} disabled={busy} loading={googleLoading} />
        </motion.div>

        <motion.p variants={fieldVariants} className="text-center text-sm text-foreground/70">
          Don&apos;t have an account?{" "}
          <Link
            href="/sign-up"
            className={cn("font-bold text-primary underline-offset-4 hover:underline", focusRingCls)}
          >
            Sign Up
          </Link>
        </motion.p>
      </motion.form>
    </motion.div>
  );
}
