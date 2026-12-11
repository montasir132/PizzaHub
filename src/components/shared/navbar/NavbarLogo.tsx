import Link from "next/link";
import { cn } from "cn";

interface NavbarLogoProps {
  className?: string;
  iconClassName?: string;
}

export default function NavbarLogo({ className, iconClassName }: NavbarLogoProps) {
  return (
    <Link
      href="/"
      aria-label="PizzaHub home"
      className={cn(
        "flex shrink-0 items-center gap-2 rounded-lg outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
        className
      )}
    >
      <svg
        viewBox="0 0 40 40"
        aria-hidden="true"
        className={cn("size-8 shrink-0", iconClassName)}
      >
        <path d="M18 22 32.8 19.4A15 15 0 1 1 20.6 7.2Z" fill="#FF4F87" />
        <path d="M21 19 35.8 16.4A15 15 0 0 0 23.6 4.2Z" fill="#FF6B00" />
        <circle cx="11.5" cy="20" r="1.9" fill="#fff" />
        <circle cx="19" cy="30.5" r="1.9" fill="#fff" />
        <circle cx="10.5" cy="28.5" r="1.5" fill="#fff" />
      </svg>
      <span className="text-lg font-extrabold tracking-tight sm:text-xl">
        <span className="text-foreground">Pizza</span>
        <span className="text-primary">Hub</span>
      </span>
    </Link>
  );
}
