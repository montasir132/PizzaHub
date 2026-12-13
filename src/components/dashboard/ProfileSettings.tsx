"use client";

/**
 * Shared profile settings UI for every role: fetches GET /getProfile and
 * saves supported fields via PATCH /updateProfile. Email, role and
 * subscription are read-only (the server rejects them with 403 anyway).
 */

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import { toast } from "@heroui/react";
import { ApiError } from "@/lib/menu-api";
import { fetchProfile, updateProfile, type DashboardProfile } from "@/lib/dashboard-api";
import NavAvatar from "@/components/shared/navbar/NavAvatar";
import { ROLE_LABELS, type DashboardUser } from "./dashboard-nav";
import { useDashboardUser } from "./dashboard-user";
import StatusBadge from "./StatusBadge";
import LoadingState from "./LoadingState";
import ErrorState from "./ErrorState";

const inputClass =
  "w-full rounded-xl border border-border bg-card px-3.5 text-[15px] text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-4 focus:ring-primary/15 disabled:cursor-not-allowed disabled:bg-muted/60 disabled:text-muted-foreground";

interface ProfileSettingsProps {
  /** Defaults to the signed-in user's id. */
  userId?: string;
  /**
   * Profile fetched server-side (profile page, JWT via getTokenFromServer).
   * When present the first client fetch is skipped — never two loads of the
   * same profile. Any later retry still fetches client-side as usual.
   */
  initialProfile?: DashboardProfile;
}

export default function ProfileSettings({ userId, initialProfile }: ProfileSettingsProps) {
  const sessionUser = useDashboardUser();
  const id = userId ?? sessionUser.id;
  const router = useRouter();

  const [profile, setProfile] = useState<DashboardProfile | null>(initialProfile ?? null);
  const [statusState, setStatusState] = useState<{ key: string; status: "error" | "ready" }>(() =>
    initialProfile ? { key: `${id}|0`, status: "ready" } : { key: "", status: "ready" }
  );
  const [errorMsg, setErrorMsg] = useState("");
  const [retry, setRetry] = useState(0);

  const requestKey = `${id}|${retry}`;
  // "loading" is derived while the tracked status belongs to an older request
  // (never setState synchronously inside the effect).
  const status: "loading" | "error" | "ready" =
    statusState.key === requestKey ? statusState.status : "loading";

  const [name, setName] = useState(initialProfile?.name ?? "");
  const [image, setImage] = useState(initialProfile?.image ?? "");
  const [phone, setPhone] = useState(initialProfile?.phone ?? "");
  const [address, setAddress] = useState(initialProfile?.address ?? "");
  const [saving, setSaving] = useState(false);

  // The request key already resolved during SSR — skip the duplicate fetch.
  const resolvedKeyRef = useRef(initialProfile ? requestKey : "");

  useEffect(() => {
    if (resolvedKeyRef.current === requestKey) return;
    const ac = new AbortController();
    fetchProfile(id)
      .then((p) => {
        if (ac.signal.aborted) return;
        resolvedKeyRef.current = requestKey;
        setProfile(p);
        setName(p.name);
        setImage(p.image ?? "");
        setPhone(p.phone ?? "");
        setAddress(p.address ?? "");
        setStatusState({ key: requestKey, status: "ready" });
      })
      .catch((e: unknown) => {
        if (ac.signal.aborted || (e as Error).name === "AbortError") return;
        setErrorMsg(e instanceof ApiError ? e.message : "Couldn't load your profile.");
        setStatusState({ key: requestKey, status: "error" });
      });
    return () => ac.abort();
  }, [id, requestKey]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    const trimmedName = name.trim();
    if (!trimmedName) {
      toast.danger("Name can't be empty.");
      return;
    }
    setSaving(true);
    try {
      await updateProfile({
        id,
        name: trimmedName,
        image: image.trim(),
        phone: phone.trim(),
        address: address.trim(),
      });
      toast.success("Profile updated", { description: "Your changes have been saved." });
      // Session data (e.g. display name in the navbar) is re-read server-side.
      router.refresh();
    } catch (err) {
      toast.danger("Couldn't update profile", {
        description: err instanceof ApiError ? err.message : "Please try again.",
      });
    } finally {
      setSaving(false);
    }
  }

  if (status === "loading") return <LoadingState label="Loading your profile…" />;
  if (status === "error") {
    return <ErrorState title="Couldn't load your profile" message={errorMsg} onRetry={() => setRetry((n) => n + 1)} />;
  }

  const previewUser: DashboardUser = {
    ...sessionUser,
    name: name.trim() || sessionUser.name,
    image: image.trim() || null,
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
      {/* Avatar / identity card */}
      <aside className="h-fit rounded-2xl border border-border bg-card p-6 text-center">
        <div className="flex justify-center">
          <NavAvatar user={previewUser} className="size-20" />
        </div>
        <p className="mt-4 truncate text-base font-extrabold text-foreground">{profile?.name || sessionUser.name}</p>
        <p className="truncate text-sm text-muted-foreground">{profile?.email || sessionUser.email}</p>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          <StatusBadge status={sessionUser.role} />
          {profile?.isBlocked ? <StatusBadge status="blocked" /> : null}
        </div>
        <p className="mt-4 text-xs leading-5 text-muted-foreground">
          {ROLE_LABELS[sessionUser.role]} account · Member since{" "}
          {profile?.createdAt
            ? new Date(profile.createdAt).toLocaleDateString("en-US", { month: "short", year: "numeric" })
            : "—"}
        </p>
      </aside>

      {/* Editable fields */}
      <form onSubmit={save} className="rounded-2xl border border-border bg-card p-6">
        <h2 className="text-base font-extrabold text-foreground">Profile details</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Update the fields below. Email, role and subscription are managed by the platform.
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5">
            <span className="text-sm font-bold">Full name</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              required
              className={`${inputClass} h-11`}
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-bold">Email</span>
            <input value={profile?.email ?? sessionUser.email} disabled className={`${inputClass} h-11`} />
          </label>
          <label className="block space-y-1.5 sm:col-span-2">
            <span className="text-sm font-bold">
              Profile image URL <span className="font-normal text-muted-foreground">(optional)</span>
            </span>
            <input
              value={image}
              onChange={(e) => setImage(e.target.value)}
              type="url"
              placeholder="https://example.com/avatar.jpg"
              className={`${inputClass} h-11`}
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-bold">
              Phone <span className="font-normal text-muted-foreground">(optional)</span>
            </span>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              type="tel"
              autoComplete="tel"
              placeholder="+1 555 000 1234"
              className={`${inputClass} h-11`}
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-bold">
              Address <span className="font-normal text-muted-foreground">(optional)</span>
            </span>
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              autoComplete="street-address"
              placeholder="House, road, area, city"
              className={`${inputClass} h-11`}
            />
          </label>
        </div>

        <div className="mt-6">
          <button
            type="submit"
            disabled={saving}
            aria-busy={saving || undefined}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-white transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {saving ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Saving…
              </>
            ) : (
              <>
                <Save className="size-4" aria-hidden="true" /> Save changes
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
