"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { toast } from "@heroui/react";
import { Image as ImageIcon, Loader2, Mail, User } from "lucide-react";
import { cn } from "cn";
import { authClient } from "@/lib/auth-client";
import FormInput from "./FormInput";
import PasswordInput from "./PasswordInput";
import RoleSelector from "./RoleSelector";
import SocialAuthButton from "./SocialAuthButton";
import {
  fieldVariants,
  focusRingCls,
  staggerContainer,
  validateSignUp,
  type RoleOption,
  type SignUpErrors,
  type SignUpValues,
} from "./auth-data";

type Status = "idle" | "submitting" | "redirecting";

const EMPTY: SignUpValues = { name: "", email: "", password: "", image: "", role: "" };
const ROLE_FOCUS_TARGET: Record<RoleOption, string> = { customer: "su-role-customer", vendor: "su-role-vendor" };

interface AuthClientError {
  code?: string | null;
  message?: string;
}

/**
 * Email/password sign-up integrated with the existing Better Auth setup.
 * Handles validation, loading states, duplicate-submit prevention,
 * toasts and the optional profile-image URL + account type.
 */
export default function SignUpForm() {
  const router = useRouter();
  const [values, setValues] = useState<SignUpValues>(EMPTY);
  const [errors, setErrors] = useState<SignUpErrors>({});
  const [status, setStatus] = useState<Status>("idle");
  const [googleLoading, setGoogleLoading] = useState(false);
  const redirectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (redirectTimer.current) clearTimeout(redirectTimer.current);
    },
    []
  );

  const busy = status !== "idle" || googleLoading;

  function clearError(key: keyof SignUpValues) {
    setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
  }

  function update(key: keyof SignUpValues) {
    return (event: React.ChangeEvent<HTMLInputElement>) => {
      setValues((prev) => ({ ...prev, [key]: event.target.value }));
      clearError(key);
    };
  }

  function chooseRole(role: RoleOption) {
    setValues((prev) => ({ ...prev, role }));
    clearError("role");
  }

  function reportError(error: AuthClientError | null, fallbackTitle: string) {
    const code = error?.code ?? "";

    if (code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL") {
      setErrors((prev) => ({ ...prev, email: "This email is already registered. Try signing in instead." }));
      toast.danger("Email already registered", { description: "Sign in with this email, or use a different one." });
      document.getElementById("su-email")?.focus();
      return;
    }
    if (code === "PASSWORD_TOO_SHORT") {
      setErrors((prev) => ({ ...prev, password: "Password must be at least 8 characters." }));
      toast.danger("Password too short", { description: "Use at least 8 characters and try again." });
      return;
    }
    if (code === "INVALID_EMAIL") {
      setErrors((prev) => ({ ...prev, email: "Enter a valid email address." }));
      toast.danger("Invalid email", { description: "Check the address and try again." });
      return;
    }
    if (code === "TOO_MANY_REQUESTS") {
      toast.warning("Too many attempts", { description: "Please wait a moment before trying again." });
      return;
    }
    toast.danger(fallbackTitle, { description: error?.message || "Something went wrong. Please try again." });
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status !== "idle") return; // guard against duplicate submissions

    const validationErrors = validateSignUp(values);
    setErrors(validationErrors);
    const firstInvalid = (Object.keys(validationErrors) as (keyof SignUpValues)[]).find(
      (key) => validationErrors[key]
    );
    if (firstInvalid) {
      const targetId =
        firstInvalid === "role" ? ROLE_FOCUS_TARGET[values.role as RoleOption] : `su-${firstInvalid}`;
      document.getElementById(targetId)?.focus();
      return;
    }

    setStatus("submitting");
    try {
      // `role` is an additional Better Auth field (see src/lib/auth.ts).
      // It is sent as part of the body so the server stores it with the user.
      const payload = {
        name: values.name.trim(),
        email: values.email.trim().toLowerCase(),
        password: values.password,
        image: values.image.trim() || undefined,
        callbackURL: "/",
        role: values.role,
      };
      const { error } = await authClient.signUp.email(payload);

      if (error) {
        reportError(error, "Could not create your account");
        setStatus("idle");
        return;
      }

      toast.success("Account created!", {
        description: "Welcome to PizzaHub — opening the homepage…",
        timeout: 4000,
      });
      setStatus("redirecting");
        redirectTimer.current = setTimeout(() => {
          router.replace("/");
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
      const { error } = await authClient.signIn.social({ provider: "google", callbackURL: "/" });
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
    <motion.form
      variants={staggerContainer}
      initial="hidden"
      animate="show"
      onSubmit={handleSubmit}
      noValidate
      aria-labelledby="su-heading"
      className="space-y-5"
    >
      <motion.div variants={fieldVariants} className="space-y-1.5">
        <h1 id="su-heading" className="text-2xl font-extrabold tracking-tight sm:text-3xl">
          Create Your Account
        </h1>
        <p className="text-sm leading-6 text-foreground/70">
          Sign up to start your delicious journey with PizzaHub.
        </p>
      </motion.div>

      <FormInput
        id="su-name"
        name="name"
        label="Full Name"
        type="text"
        icon={User}
        autoComplete="name"
        required
        placeholder="e.g. Alex Rahman"
        value={values.name}
        onChange={update("name")}
        error={errors.name}
      />

      <FormInput
        id="su-email"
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
        id="su-password"
        name="password"
        label="Password"
        value={values.password}
        onChange={(password) => {
          setValues((prev) => ({ ...prev, password }));
          clearError("password");
        }}
        error={errors.password}
      />

      <FormInput
        id="su-image"
        name="image"
        label="Profile Image"
        type="url"
        icon={ImageIcon}
        autoComplete="url"
        inputMode="url"
        placeholder="https://example.com/your-photo.jpg"
        value={values.image}
        onChange={update("image")}
        error={errors.image}
      />

      <RoleSelector value={values.role} onChange={chooseRole} error={errors.role} name="su-role" />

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
              "Create Account"
            ) : (
              <>
                <Loader2 aria-hidden="true" className="size-4.5 animate-spin" />
                {status === "submitting" ? "Creating your account…" : "Redirecting…"}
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
        Already have an account?{" "}
        <Link
          href="/sign-in"
          className={cn("font-bold text-primary underline-offset-4 hover:underline", focusRingCls)}
        >
          Sign In
        </Link>
      </motion.p>
    </motion.form>
  );
}
