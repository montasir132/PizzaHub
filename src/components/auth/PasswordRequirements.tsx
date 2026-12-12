"use client";

import { motion } from "motion/react";
import { Check, X } from "lucide-react";
import { cn } from "cn";
import { PASSWORD_RULES } from "./auth-data";

interface PasswordRequirementsProps {
  password: string;
  id?: string;
}

/**
 * Live checklist of the password rules. Each item pops gently when it
 * starts (or stops) being met.
 */
export default function PasswordRequirements({ password, id }: PasswordRequirementsProps) {
  return (
    <ul id={id} className="mt-2.5 space-y-1.5">
      {PASSWORD_RULES.map((rule) => {
        const met = rule.test(password);
        return (
          <li key={rule.id} className="flex items-center gap-2 text-xs leading-5 sm:text-sm">
            <span
              className={cn(
                "flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors",
                met ? "border-success bg-success" : "border-border bg-card"
              )}
            >
              <motion.span
                key={met ? "met" : "pending"}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 500, damping: 28 }}
                className="flex items-center justify-center"
              >
                {met ? (
                  <Check aria-hidden="true" className="size-2.5 text-white" />
                ) : (
                  <X aria-hidden="true" className="size-2.5 text-muted-foreground" />
                )}
              </motion.span>
            </span>
            <span className={met ? "text-foreground/85" : "text-muted-foreground"}>{rule.label}</span>
            <span className="sr-only">{met ? "(met)" : "(not met yet)"}</span>
          </li>
        );
      })}
    </ul>
  );
}
