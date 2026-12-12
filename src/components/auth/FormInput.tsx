"use client";

import type { InputHTMLAttributes, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { AlertCircle } from "lucide-react";
import { motion } from "motion/react";
import { cn } from "cn";
import { errorTextCls, fieldVariants, inputCls, labelCls } from "./auth-data";

interface FormInputProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  /** Validation message; when present the field is marked aria-invalid. */
  error?: string;
  /** Leading icon rendered inside the field. */
  icon?: LucideIcon;
  /** Trailing element rendered inside the field (e.g. a show/hide toggle). */
  trailing?: ReactNode;
  /** Extra element(s) rendered under the field (e.g. a strength meter). */
  after?: ReactNode;
  /** Additional ids for aria-describedby (beyond the error message). */
  describedBy?: string;
}

/**
 * Labeled text field with the project's shared input styling,
 * optional leading icon / trailing control and animated error text.
 */
export default function FormInput({
  id,
  label,
  error,
  icon: Icon,
  trailing,
  after,
  describedBy,
  className,
  ...inputProps
}: FormInputProps) {
  const describedIds = [error ? `${id}-error` : null, describedBy ?? null].filter(Boolean).join(" ");

  return (
    <motion.div variants={fieldVariants}>
      <label htmlFor={id} className={labelCls}>
        {label}
        {inputProps.required ? (
          <>
            <span aria-hidden="true" className="ml-1 text-danger">*</span>
            <span className="sr-only">(required)</span>
          </>
        ) : (
          <span className="ml-1 font-normal text-muted-foreground">(optional)</span>
        )}
      </label>

      <div className="relative">
        {Icon ? (
          <Icon
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 size-4.5 -translate-y-1/2 text-muted-foreground"
          />
        ) : null}
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedIds || undefined}
          className={cn(inputCls, Icon ? "pl-11" : null, trailing ? "pr-12" : null, className)}
          {...inputProps}
        />
        {trailing}
      </div>

      {after}

      {error ? (
        <motion.p
          id={`${id}-error`}
          role="alert"
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className={errorTextCls}
        >
          <AlertCircle aria-hidden="true" className="size-4 shrink-0" />
          {error}
        </motion.p>
      ) : null}
    </motion.div>
  );
}
