"use client";

import { motion } from "motion/react";
import { Loader2 } from "lucide-react";
import { cn } from "cn";
import { focusRingCls } from "./auth-data";

interface SocialAuthButtonProps {
  provider: "google";
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
}

const GOOGLE_MARK = (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"
    />
    <path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84z" />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"
    />
  </svg>
);

/**
 * Social sign-in button (Google for now). The brand mark stays full-color
 * while the label swaps to a spinner during the redirect.
 */
export default function SocialAuthButton({ provider, onClick, disabled, loading }: SocialAuthButtonProps) {
  const label = provider === "google" ? "Continue with Google" : `Continue with ${provider}`;

  return (
    <motion.button
      type="button"
      onClick={onClick}
      disabled={disabled}
      whileHover={disabled ? undefined : { y: -2 }}
      whileTap={disabled ? undefined : { scale: 0.97 }}
      transition={{ type: "spring", stiffness: 400, damping: 25 }}
      className={cn(
        "flex h-12 w-full items-center justify-center gap-2.5 rounded-xl border border-border bg-card px-4 text-sm font-bold text-foreground",
        "transition-colors hover:border-primary/40 hover:bg-pink-light/60 disabled:cursor-not-allowed disabled:opacity-60",
        focusRingCls
      )}
    >
      {loading ? (
        <Loader2 aria-hidden="true" className="size-5 animate-spin text-muted-foreground" />
      ) : (
        GOOGLE_MARK
      )}
      <span>{loading ? "Redirecting…" : label}</span>
    </motion.button>
  );
}
