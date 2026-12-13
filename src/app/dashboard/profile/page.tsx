import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { getTokenFromServer } from "@/lib/getTokenFromServer";
import { fetchProfile, type DashboardProfile } from "@/lib/dashboard-api";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import ProfileSettings from "@/components/dashboard/ProfileSettings";

/**
 * Server-side profile prefetch (the one Server Component that renders
 * user-specific API data): reads the session, gets the JWT with the existing
 * getTokenFromServer, and attaches it via fetchProfile's `token` option.
 * Any failure returns null — ProfileSettings then fetches client-side as
 * before, so there is always exactly one successful profile load.
 */
async function loadInitialProfile(): Promise<DashboardProfile | null> {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    const id = session?.user?.id;
    if (!id) return null;
    const token = await getTokenFromServer();
    if (!token) return null;
    return await fetchProfile(id, { token });
  } catch {
    return null;
  }
}

/** Shared profile settings page — identical UI for customer, vendor and admin. */
export default async function ProfilePage() {
  const initialProfile = await loadInitialProfile();

  return (
    <>
      <DashboardPageHeader
        title="Profile Settings"
        description="Manage your personal information. Email, role and subscription are handled by the platform."
      />
      <ProfileSettings initialProfile={initialProfile ?? undefined} />
    </>
  );
}
