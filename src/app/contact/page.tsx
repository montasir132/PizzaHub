import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  HelpCircle,
  LifeBuoy,
  Mail,
  MapPin,
  Phone,
} from "lucide-react";
import { ContactForm } from "@/components/contact/contact-form";
import { siteConfig } from "@/lib/siteConfig";
import { PageHero } from "@/components/page-hero";

export const metadata: Metadata = {
  title: "Contact Us | PizzaHub",
  description: "Get in touch with the PizzaHub team.",
};

function InfoCard({
  icon: Icon,
  title,
  children,
}: {
  icon: typeof Mail;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex gap-4 rounded-2xl border border-border bg-card p-5">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-pink-light text-primary-hover">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <h2 className="font-extrabold">{title}</h2>
        <div className="mt-0.5 break-words text-sm leading-6 text-muted-foreground">
          {children}
        </div>
      </div>
    </div>
  );
}

export default function ContactPage() {
  const { email, phone, address } = siteConfig.contact;
  const fallback = "Not available yet. Please use the contact form.";
  return (
    <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <PageHero
        eyebrow="Contact"
        title="Get in Touch"
        description="Questions about an order, your account or becoming a vendor? Send us a message and we’ll help."
      />

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_1.5fr]">
        <div className="space-y-4">
          <InfoCard icon={Mail} title="Email Support">
            {email ? (
              <a
                href={`mailto:${email}`}
                className="font-semibold text-primary-hover underline"
              >
                {email}
              </a>
            ) : (
              fallback
            )}
          </InfoCard>
          <InfoCard icon={Phone} title="Phone Support">
            {phone ? (
              <a
                href={`tel:${phone.replace(/\s/g, "")}`}
                className="font-semibold text-primary-hover underline"
              >
                {phone}
              </a>
            ) : (
              fallback
            )}
          </InfoCard>
          {address && (
            <InfoCard icon={MapPin} title="Location">
              {address}
            </InfoCard>
          )}

          <InfoCard icon={LifeBuoy} title="Customer support">
            For order questions, include what you ordered and the email on your
            account so we can find it faster.
          </InfoCard>

          <Link
            href="/faq"
            className="group flex items-center justify-between gap-4 rounded-2xl border border-border bg-pink-light p-5 transition-colors hover:border-primary/50"
          >
            <span className="flex items-center gap-4">
              <HelpCircle
                className="size-6 text-primary-hover"
                aria-hidden="true"
              />
              <span>
                <span className="block font-extrabold">
                  Check the FAQ first
                </span>
                <span className="text-sm text-muted-foreground">
                  Quick answers to common questions.
                </span>
              </span>
            </span>
            <ArrowRight
              className="size-5 transition-transform group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>
        </div>

        <ContactForm />
      </div>
    </main>
  );
}
