import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import ProfileSettings from "@/components/dashboard/ProfileSettings";

/** Shared profile settings page — identical UI for customer, vendor and admin. */
export default function ProfilePage() {
  return (
    <>
      <DashboardPageHeader
        title="Profile Settings"
        description="Manage your personal information. Email, role and subscription are handled by the platform."
      />
      <ProfileSettings />
    </>
  );
}
