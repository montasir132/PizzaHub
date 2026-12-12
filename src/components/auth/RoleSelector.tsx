"use client";

import { AlertCircle } from "lucide-react";
import { motion } from "motion/react";
import { cn } from "cn";
import { ROLE_CARDS, errorTextCls, fieldVariants, labelCls, type RoleOption } from "./auth-data";

interface RoleSelectorProps {
  value: RoleOption | "";
  onChange: (value: RoleOption) => void;
  error?: string;
  /** Group name/id prefix — lets the component be reused on other pages. */
  name?: string;
}

/**
 * Two selectable account-type cards (Customer / Vendor) built on native
 * radio semantics. A Motion layout highlight slides between the cards.
 * Admin is intentionally never offered here.
 */
export default function RoleSelector({ value, onChange, error, name = "accountType" }: RoleSelectorProps) {
  return (
    <motion.div
      variants={fieldVariants}
      role="radiogroup"
      aria-labelledby={`${name}-legend`}
      aria-describedby={error ? `${name}-error` : undefined}
    >
      <p id={`${name}-legend`} className={labelCls}>
        Account Type <span aria-hidden="true" className="text-danger">*</span>
        <span className="sr-only">(required)</span>
      </p>

      <div className="grid gap-3 sm:grid-cols-2">
        {ROLE_CARDS.map((card) => {
          const selected = value === card.value;
          return (
            <label key={card.value} className="relative cursor-pointer">
              <input
                type="radio"
                id={`${name}-${card.value}`}
                name={name}
                value={card.value}
                checked={selected}
                onChange={() => onChange(card.value)}
                className="peer sr-only"
              />
              <div
                className={cn(
                  "flex h-full items-start gap-3 rounded-xl border border-border bg-card p-4 transition-colors duration-200",
                  "hover:border-primary/40 peer-focus-visible:ring-4 peer-focus-visible:ring-primary/15",
                  selected && "bg-pink-light"
                )}
              >
                <span
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-lg transition-colors",
                    selected ? "bg-primary text-white" : "bg-muted text-primary"
                  )}
                >
                  <card.icon aria-hidden="true" className="size-4.5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold">{card.label}</span>
                  <span className="mt-0.5 block text-xs leading-5 text-foreground/65">{card.description}</span>
                </span>
              </div>

              {selected ? (
                <motion.span
                  layoutId="role-card-highlight"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  className="pointer-events-none absolute inset-0 rounded-xl border-2 border-primary"
                  aria-hidden="true"
                />
              ) : null}
            </label>
          );
        })}
      </div>

      {error ? (
        <p id={`${name}-error`} role="alert" className={errorTextCls}>
          <AlertCircle aria-hidden="true" className="size-4 shrink-0" />
          {error}
        </p>
      ) : null}
    </motion.div>
  );
}
