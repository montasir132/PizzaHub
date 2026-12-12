"use client";

import { useRef, useState } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import { ApiError, createOrder, type Pizza } from "@/lib/menu-api";
import { toast } from "./toast";

type Errors = { deliveryDate?: string; deliveryAddress?: string; message?: string };
const input =
  "w-full rounded-xl border border-border bg-card px-3.5 text-[15px] outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/15 aria-[invalid=true]:border-danger";

export function OrderForm({ pizza, onSuccess }: { pizza: Pizza; onSuccess: () => void }) {
  const today = new Date().toLocaleDateString("en-CA"); // yyyy-mm-dd in the user's timezone
  const [date, setDate] = useState("");
  const [address, setAddress] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [loading, setLoading] = useState(false);
  const busy = useRef(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy.current) return;
    const errs: Errors = {};
    if (!date) errs.deliveryDate = "Choose a delivery date.";
    else if (date < today) errs.deliveryDate = "Delivery date can’t be in the past.";
    if (address.trim().length < 8) errs.deliveryAddress = "Enter the full delivery address.";
    if (message.length > 300) errs.message = "Keep the message under 300 characters.";
    setErrors(errs);
    const first = (["deliveryDate", "deliveryAddress", "message"] as const).find((k) => errs[k]);
    if (first) return void document.getElementById(`order-${first}`)?.focus();

    busy.current = true;
    setLoading(true);
    try {
      await createOrder({ itemId: pizza.id, deliveryDate: date, deliveryAddress: address.trim(), message: message.trim() || undefined });
      toast.success("Order placed!", { description: `Your order for ${pizza.name} was sent.`, timeout: 4000 });
      onSuccess();
      return;
    } catch (err) {
      const status = err instanceof ApiError ? err.status : 0;
      toast.danger(status === 401 || status === 403 ? "You can’t place this order" : "Couldn’t place the order", {
        description: status === 401 ? "Your session has expired. Please sign in again." : (err as Error).message,
      });
    }
    busy.current = false;
    setLoading(false);
  }

  const err = (id: keyof Errors) =>
    errors[id] && (
      <p id={`order-${id}-err`} className="mt-1.5 flex items-center gap-1.5 text-sm text-danger">
        <AlertCircle className="size-4 shrink-0" aria-hidden="true" />{errors[id]}
      </p>
    );
  const a11y = (id: keyof Errors) => ({ id: `order-${id}`, "aria-invalid": errors[id] ? true : undefined, "aria-describedby": errors[id] ? `order-${id}-err` : undefined, disabled: loading });

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div>
        <label htmlFor="order-deliveryDate" className="mb-1.5 block text-sm font-bold">Delivery date <span aria-hidden="true" className="text-danger">*</span></label>
        <input {...a11y("deliveryDate")} type="date" min={today} required value={date} onChange={(e) => setDate(e.target.value)} className={`${input} h-11`} />
        {err("deliveryDate")}
      </div>
      <div>
        <label htmlFor="order-deliveryAddress" className="mb-1.5 block text-sm font-bold">Delivery address <span aria-hidden="true" className="text-danger">*</span></label>
        <textarea {...a11y("deliveryAddress")} rows={2} required autoComplete="street-address" placeholder="House, road, area, city" value={address} onChange={(e) => setAddress(e.target.value)} className={`${input} resize-none py-2.5 leading-6`} />
        {err("deliveryAddress")}
      </div>
      <div>
        <label htmlFor="order-message" className="mb-1.5 block text-sm font-bold">Message <span className="font-normal text-muted-foreground">(optional)</span></label>
        <textarea {...a11y("message")} rows={2} maxLength={320} placeholder="Anything the vendor should know?" value={message} onChange={(e) => setMessage(e.target.value)} className={`${input} resize-none py-2.5 leading-6`} />
        {err("message")}
      </div>
      <button type="submit" disabled={loading} aria-busy={loading || undefined}
        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary text-[15px] font-bold text-white shadow-(--shadow) transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-70">
        {loading ? (<><Loader2 className="size-4 animate-spin" aria-hidden="true" />Placing order…</>) : "Confirm Order"}
      </button>
    </form>
  );
}