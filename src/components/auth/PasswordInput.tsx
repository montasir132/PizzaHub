"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "cn";
import FormInput from "./FormInput";
import PasswordRequirements from "./PasswordRequirements";
import { getPasswordStrength } from "./auth-data";

interface PasswordInputProps {
  id: string;
  label: string;
  name?: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  required?: boolean;
  autoComplete?: string;
  placeholder?: string;
  /**
   * Show the animated strength meter + live rules checklist (sign-up).
   * Sign-in hides them — the account already exists, so there is nothing to validate.
   */
  showRequirements?: boolean;
}

/**
 * Password field with show/hide toggle, an animated strength meter and a
 * live requirements checklist linked via aria-describedby.
 */
export default function PasswordInput({
  id,
  label,
  name,
  value,
  onChange,
  error,
  required = true,
  autoComplete = "new-password",
  placeholder = "At least 8 characters",
  showRequirements = true,
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const strength = getPasswordStrength(value);

  return (
    <FormInput
      id={id}
      name={name}
      label={label}
      required={required}
      type={visible ? "text" : "password"}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      error={error}
      autoComplete={autoComplete}
      placeholder={placeholder}
      describedBy={showRequirements ? `${id}-requirements` : undefined}
      trailing={
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-pressed={visible}
          aria-label={visible ? "Hide password" : "Show password"}
          className="absolute right-1.5 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-pink-light hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {visible ? (
            <EyeOff aria-hidden="true" className="size-4.5" />
          ) : (
            <Eye aria-hidden="true" className="size-4.5" />
          )}
        </button>
      }
      after={
        showRequirements ? (
          <>
            {value ? (
              <div className="mt-2 flex items-center gap-2.5" aria-hidden="true">
                <div className="flex flex-1 gap-1.5">
                  {[0, 1, 2, 3].map((segment) => (
                    <span
                      key={segment}
                      className={cn(
                        "h-1.5 flex-1 rounded-full transition-colors duration-300",
                        segment < strength.score ? strength.barClass : "bg-border"
                      )}
                    />
                  ))}
                </div>
                <span className={cn("text-xs font-bold", strength.textClass)}>{strength.label}</span>
              </div>
            ) : null}
            <PasswordRequirements id={`${id}-requirements`} password={value} />
          </>
        ) : undefined
      }
    />
  );
}
