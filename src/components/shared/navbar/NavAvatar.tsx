import { cn } from "cn";
import type { NavUser } from "./nav-links";

interface NavAvatarProps {
  user: NavUser;
  className?: string;
}

export default function NavAvatar({ user, className = "size-8" }: NavAvatarProps) {
  const initial = user.name.trim().charAt(0).toUpperCase();

  if (user.image) {
    return (
      // User avatars are arbitrary external URLs (e.g. Google), which are not
      // whitelisted in next.config images.remotePatterns.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={user.image}
        alt=""
        aria-hidden="true"
        className={cn("shrink-0 rounded-full object-cover ring-2 ring-primary", className)}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-pink-soft font-bold text-primary-hover ring-2 ring-primary",
        className
      )}
    >
      {initial || "?"}
    </span>
  );
}
