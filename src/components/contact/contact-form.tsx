"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, FlaskConical, Loader2 } from "lucide-react";

type Values = { name: string; email: string; subject: string; message: string };
type Errors = Partial<Record<keyof Values, string>>;
type Status = "idle" | "loading" | "success" | "demo" | "error";

const EMPTY: Values = { name: "", email: "", subject: "", message: "" };
// Set NEXT_PUBLIC_CONTACT_ENDPOINT to a real POST endpoint. Without it the form runs in demo mode.
const ENDPOINT = process.env.NEXT_PUBLIC_CONTACT_ENDPOINT;

function validate(v: Values): Errors {
  const e: Errors = {};
  if (!v.name.trim()) e.name = "Enter your full name.";
  if (!v.email.trim()) e.email = "Enter your email address.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim())) e.email = "Enter a valid email address, like name@example.com.";
  if (!v.subject.trim()) e.subject = "Enter a subject.";
  if (v.message.trim().length < 10) e.message = "Write at least 10 characters so we can help.";
  return e;
}

const inputCls =
  "w-full rounded-xl border border-border bg-card px-3.5 text-[15px] outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/15 aria-[invalid=true]:border-danger aria-[invalid=true]:focus:ring-danger/15";

export function ContactForm() {
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<Status>("idle");

  const set = (k: keyof Values) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setValues((p) => ({ ...p, [k]: e.target.value }));
    if (errors[k]) setErrors((p) => ({ ...p, [k]: undefined }));
  };

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (status === "loading") return;
    const errs = validate(values);
    setErrors(errs);
    const first = (Object.keys(errs) as (keyof Values)[])[0];
    if (first) { document.getElementById(`cf-${first}`)?.focus(); return; }

    setStatus("loading");
    if (!ENDPOINT) { // demo mode: nothing is sent
      await new Promise((r) => setTimeout(r, 900));
      setStatus("demo");
      return;
    }
    try {
      const res = await fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
      if (!res.ok) throw new Error(String(res.status));
      setValues(EMPTY);
      setStatus("success");
    } catch {
      setStatus("error");
    }
  }

  const field = (id: keyof Values, label: string, node: React.ReactNode) => (
    <div>
      <label htmlFor={`cf-${id}`} className="mb-1.5 block text-sm font-bold">
        {label} <span aria-hidden="true" className="text-danger">*</span><span className="sr-only">(required)</span>
      </label>
      {node}
      {errors[id] && (
        <p id={`cf-${id}-err`} className="mt-1.5 flex items-center gap-1.5 text-sm text-danger">
          <AlertCircle className="size-4 shrink-0" aria-hidden="true" />{errors[id]}
        </p>
      )}
    </div>
  );
  const a11y = (id: keyof Values) => ({
    id: `cf-${id}`, name: id, required: true, "aria-required": true as const,
    "aria-invalid": errors[id] ? true : undefined, "aria-describedby": errors[id] ? `cf-${id}-err` : undefined,
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5 rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow)] sm:p-8">
      <p className="text-sm text-muted-foreground"><span className="text-danger">*</span> Required fields</p>

      <div className="grid gap-5 sm:grid-cols-2">
        {field("name", "Full name", <input {...a11y("name")} type="text" autoComplete="name" value={values.name} onChange={set("name")} className={`${inputCls} h-11`} />)}
        {field("email", "Email address", <input {...a11y("email")} type="email" autoComplete="email" value={values.email} onChange={set("email")} className={`${inputCls} h-11`} />)}
      </div>
      {field("subject", "Subject", <input {...a11y("subject")} type="text" maxLength={120} value={values.subject} onChange={set("subject")} className={`${inputCls} h-11`} />)}
      {field("message", "Message", <textarea {...a11y("message")} rows={6} maxLength={2000} value={values.message} onChange={set("message")} className={`${inputCls} resize-y py-3 leading-6`} />)}

      <div aria-live="polite">
        {status === "demo" && (
          <p role="status" className="flex gap-2.5 rounded-xl border border-warning/50 bg-warning/10 p-3.5 text-sm">
            <FlaskConical className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span><strong>Demo mode:</strong> your details passed validation, but no contact service is connected yet, so this message was <strong>not sent</strong>.</span>
          </p>
        )}
        {status === "success" && (
          <p role="status" className="flex gap-2.5 rounded-xl border border-success/40 bg-success/10 p-3.5 text-sm">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
            <span>Your message was submitted. We’ll reply to the email address you provided.</span>
          </p>
        )}
        {status === "error" && (
          <p role="alert" className="flex gap-2.5 rounded-xl border border-danger/40 bg-danger/10 p-3.5 text-sm">
            <AlertCircle className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden="true" />
            <span>Something went wrong and your message wasn’t sent. Please try again.</span>
          </p>
        )}
      </div>

      <button type="submit" disabled={status === "loading"}
        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 text-[15px] font-bold text-white shadow-[var(--shadow)] transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto">
        {status === "loading" ? (<><Loader2 className="size-4 animate-spin" aria-hidden="true" />Sending…</>) : "Send Message"}
      </button>
    </form>
  );
}