import { cn } from "cn";

/**
 * Colored status pill shared by orders (pending/accepted/rejected/cancelled)
 * and menu items (pending/approved/rejected/inactive).
 */

const META: Record<string, { label: string; className: string }> = {
  pending: { label: "Pending", className: "border-[#EAB308]/50 bg-[#EAB308]/10 text-[#A16207]" },
  past_due: { label: "Past Due", className: "border-[#EAB308]/50 bg-[#EAB308]/10 text-[#A16207]" },
  accepted: { label: "Accepted", className: "border-success/40 bg-success/10 text-success" },
  approved: { label: "Approved", className: "border-success/40 bg-success/10 text-success" },
  rejected: { label: "Rejected", className: "border-danger/40 bg-danger/10 text-danger" },
  cancelled: { label: "Cancelled", className: "border-border bg-muted text-muted-foreground" },
  inactive: { label: "Inactive", className: "border-border bg-muted text-muted-foreground" },
  active: { label: "Active", className: "border-success/40 bg-success/10 text-success" },
  blocked: { label: "Blocked", className: "border-danger/40 bg-danger/10 text-danger" },
  premium: { label: "Premium", className: "border-secondary/40 bg-secondary/10 text-secondary" },
  free: { label: "Free", className: "border-border bg-muted text-muted-foreground" },
  paid: { label: "Paid", className: "border-success/40 bg-success/10 text-success" },
  refunded: { label: "Refunded", className: "border-[#EAB308]/50 bg-[#EAB308]/10 text-[#A16207]" },
  failed: { label: "Failed", className: "border-danger/40 bg-danger/10 text-danger" },
};

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export default function StatusBadge({ status, className }: StatusBadgeProps) {
  const key = status.trim().toLowerCase();
  const meta = META[key] ?? { label: key ? key.charAt(0).toUpperCase() + key.slice(1) : "Unknown", className: "border-border bg-muted text-muted-foreground" };
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center whitespace-nowrap rounded-full border px-2.5 text-xs font-bold",
        meta.className,
        className
      )}
    >
      {meta.label}
    </span>
  );
}
