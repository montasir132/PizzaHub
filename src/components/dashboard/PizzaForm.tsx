"use client";

/**
 * Shared pizza editor used by the vendor "Add Pizza" page and the My Menu
 * edit dialog. Validates locally, then hands normalized values to the caller —
 * all server rules (free-vendor limit, pending status) are handled there.
 */

import { useState, type ReactNode } from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { PizzaImage } from "@/components/menu/PizzaCard";

export interface PizzaFormValues {
  itemName: string;
  category: string;
  description: string;
  price: number;
  location: string;
  images: string[];
  featured: boolean;
}

interface PizzaFormProps {
  initial?: Partial<PizzaFormValues>;
  submitting?: boolean;
  submitLabel: string;
  /** Rendered above the fields (e.g. the "stays pending" notice). */
  banner?: ReactNode;
  onSubmit: (values: PizzaFormValues) => void;
}

const inputClass =
  "w-full rounded-xl border border-border bg-card px-3.5 text-[15px] text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-4 focus:ring-primary/15 disabled:cursor-not-allowed disabled:bg-muted/60 disabled:text-muted-foreground";

const CATEGORIES = ["Pizza", "Burger", "Pasta", "Sides", "Drinks", "Dessert"];

function isHttpUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export default function PizzaForm({ initial, submitting = false, submitLabel, banner, onSubmit }: PizzaFormProps) {
  const [itemName, setItemName] = useState(initial?.itemName ?? "");
  const [category, setCategory] = useState(initial?.category ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [price, setPrice] = useState(initial?.price !== undefined ? String(initial.price) : "");
  const [location, setLocation] = useState(initial?.location ?? "");
  const [images, setImages] = useState<string[]>(initial?.images?.length ? initial.images : [""]);
  const [featured, setFeatured] = useState(initial?.featured ?? false);
  const [error, setError] = useState("");

  function setImageAt(index: number, value: string) {
    setImages((prev) => prev.map((img, i) => (i === index ? value : img)));
  }

  function addImageRow() {
    setImages((prev) => [...prev, ""]);
  }

  function removeImageRow(index: number) {
    setImages((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : [""]));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;

    const trimmedName = itemName.trim();
    const trimmedCategory = category.trim();
    const trimmedDescription = description.trim();
    const trimmedLocation = location.trim();
    const parsedPrice = Number(price);
    const urls = images.map((img) => img.trim()).filter(Boolean);

    if (!trimmedName || !trimmedCategory || !trimmedDescription || !trimmedLocation) {
      setError("Name, category, description and location are all required.");
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setError("Price must be a positive number.");
      return;
    }
    if (urls.length === 0 || !urls.every(isHttpUrl)) {
      setError("Add at least one image URL starting with http:// or https://.");
      return;
    }

    setError("");
    onSubmit({
      itemName: trimmedName,
      category: trimmedCategory,
      description: trimmedDescription,
      price: parsedPrice,
      location: trimmedLocation,
      images: urls,
      featured,
    });
  }

  const previews = images.map((img) => img.trim()).filter(isHttpUrl);

  return (
    <form onSubmit={handleSubmit} noValidate>
      {banner}

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1.5">
          <span className="text-sm font-bold">Item name *</span>
          <input
            value={itemName}
            onChange={(e) => setItemName(e.target.value)}
            placeholder="Margherita Classic"
            disabled={submitting}
            required
            className={`${inputClass} h-11`}
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-sm font-bold">Category *</span>
          <input
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            list="pizza-categories"
            placeholder="Pizza"
            disabled={submitting}
            required
            className={`${inputClass} h-11`}
          />
          <datalist id="pizza-categories">
            {CATEGORIES.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </label>

        <label className="block space-y-1.5">
          <span className="text-sm font-bold">Price (USD) *</span>
          <input
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            type="number"
            min="0.01"
            step="0.01"
            inputMode="decimal"
            placeholder="12.99"
            disabled={submitting}
            required
            className={`${inputClass} h-11`}
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-sm font-bold">Location *</span>
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Dhanmondi, Dhaka"
            disabled={submitting}
            required
            className={`${inputClass} h-11`}
          />
        </label>

        <label className="block space-y-1.5 sm:col-span-2">
          <span className="text-sm font-bold">Description *</span>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="Fresh dough, san marzano tomatoes, mozzarella…"
            disabled={submitting}
            required
            className={`${inputClass} resize-y py-2.5`}
          />
        </label>
      </div>

      {/* Images */}
      <fieldset className="mt-5" disabled={submitting}>
        <legend className="text-sm font-bold">Images * (at least one URL)</legend>
        <div className="mt-2 space-y-2">
          {images.map((img, i) => (
            <div key={i} className="flex items-center gap-2">
              {isHttpUrl(img.trim()) ? (
                <PizzaImage src={img.trim()} alt="" className="size-10 shrink-0 rounded-lg" />
              ) : (
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
                  <ImagePlus className="size-4" aria-hidden="true" />
                </span>
              )}
              <input
                value={img}
                onChange={(e) => setImageAt(i, e.target.value)}
                type="url"
                placeholder="https://example.com/pizza.jpg"
                aria-label={`Image URL ${i + 1}`}
                className={`${inputClass} h-10`}
              />
              <button
                type="button"
                onClick={() => removeImageRow(i)}
                aria-label={`Remove image ${i + 1}`}
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-danger transition-colors hover:bg-danger/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger"
              >
                <Trash2 className="size-4" aria-hidden="true" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={addImageRow}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-dashed border-border px-3 text-sm font-bold text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <ImagePlus className="size-4" aria-hidden="true" /> Add another image
          </button>
        </div>

        {previews.length > 1 ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {previews.map((src, i) => (
              <PizzaImage key={src + i} src={src} alt={`Preview ${i + 1}`} className="size-14 rounded-lg" />
            ))}
          </div>
        ) : null}
      </fieldset>

      {/* Featured */}
      <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-muted/40 p-3.5">
        <input
          type="checkbox"
          checked={featured}
          onChange={(e) => setFeatured(e.target.checked)}
          disabled={submitting}
          className="mt-0.5 size-4 shrink-0 accent-[var(--primary)]"
        />
        <span>
          <span className="block text-sm font-bold text-foreground">Feature this pizza</span>
          <span className="block text-xs leading-5 text-muted-foreground">
            Featured pizzas appear on the homepage carousel. The admin still approves the item first.
          </span>
        </span>
      </label>

      {error ? (
        <p role="alert" className="mt-4 rounded-xl border border-danger/40 bg-danger/5 px-3.5 py-2.5 text-sm font-semibold text-danger">
          {error}
        </p>
      ) : null}

      <div className="mt-6">
        <button
          type="submit"
          disabled={submitting}
          aria-busy={submitting || undefined}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-white transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {submitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Saving…
            </>
          ) : (
            submitLabel
          )}
        </button>
      </div>
    </form>
  );
}
