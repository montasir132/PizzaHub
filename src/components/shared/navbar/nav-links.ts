export type UserRole = "customer" | "vendor" | "admin";

export interface NavUser {
  name: string;
  image: string | null;
  role: UserRole | null;
}

export interface NavItem {
  label: string;
  href: string;
}

export const publicNavLinks: readonly NavItem[] = [
  { label: "Home", href: "/" },
  { label: "Browse Menu", href: "/menu" },
  { label: "About Us", href: "/#about" },
  { label: "Contact", href: "/contact" },
];

export const accountPaths = {
  signIn: "/sign-in",
  signUp: "/sign-up",
  profile: "/profile",
  cart: "/cart",
} as const;

export function dashboardPath(role: UserRole | null): string | null {
  return role ? `/dashboard/${role}` : null;
}

export const accountItemClass =
  "flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-foreground outline-none transition-colors hover:bg-pink-light data-highlighted:bg-pink-light focus-visible:bg-pink-light data-disabled:opacity-50";

export const logoutItemClass =
  "flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-danger outline-none transition-colors hover:bg-danger/10 data-highlighted:bg-danger/10 focus-visible:bg-danger/10 data-disabled:opacity-50";
