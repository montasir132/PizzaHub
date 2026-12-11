import Link from "next/link";
import { ArrowRight } from "lucide-react";

/**
 * Contact details are intentionally not invented: the project does not
 * publish an email, phone number or address yet, so this column links to
 * the contact page instead of fabricating information.
 */
export default function FooterContact() {
  return (
    <div>
      <h3 className="text-sm font-extrabold tracking-wide text-foreground uppercase">
        Contact Info
        <span aria-hidden="true" className="mt-2 block h-0.5 w-8 rounded-full bg-secondary" />
      </h3>
      <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
        Have a question or feedback? We&apos;d love to hear from you — reach out through our
        contact page and we&apos;ll get back to you soon.
      </p>
      <Link
        href="/contact"
        className="group mt-4 inline-flex items-center gap-2 text-sm font-semibold text-primary outline-none transition-colors duration-200 hover:text-primary-hover focus-visible:rounded-sm focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        Get in Touch
        <ArrowRight
          className="size-4 transition-transform duration-200 group-hover:translate-x-1"
          aria-hidden="true"
        />
      </Link>
    </div>
  );
}
