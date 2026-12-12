import { LegalLayout, LegalSection, ReviewNote } from "@/components/legal/legal-layout";
import { siteConfig } from "@/lib/siteConfig";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Privacy Policy | PizzaHub", description: "How PizzaHub handles your information." };

const sections: LegalSection[] = [
  { id: "introduction", title: "Introduction", content: (<>
    <p>PizzaHub is an online platform for browsing pizza menus and placing orders with vendors. This policy explains what information the platform handles and why.</p>
    <ReviewNote>This draft is based on the features implemented in the project. The business owner or legal counsel must confirm every statement before it is published.</ReviewNote>
  </>) },
  { id: "information-we-collect", title: "Information We Collect", content: (<>
    <p>The platform handles three broad kinds of information:</p>
    <ul><li>Account information you give us when you register or sign in.</li><li>Order information created when you place or manage orders.</li><li>Technical and session information needed to keep you signed in and the site working.</li></ul>
  </>) },
  { id: "account-information", title: "Account Information", content: (<>
    <p>This can include your name, email address, and the role of your account (for example customer or vendor). If you register with email and password, your credentials are used to verify your identity when you sign in.</p>
    <ReviewNote>Confirm exactly which profile fields are collected (e.g. phone number, address, profile photo).</ReviewNote>
  </>) },
  { id: "order-information", title: "Order Information", content: (<>
    <p>When you place an order, the platform records the items and quantities, the order status, the time of the order, and any details you provide at checkout. Vendors can see the orders placed for their own menu items so they can prepare them.</p>
    <ReviewNote>Confirm the exact checkout fields (such as delivery address and phone number) and which of them are shared with vendors.</ReviewNote>
  </>) },
  { id: "how-we-use-information", title: "How We Use Information", content: (<>
    <ul><li>To create and secure your account and sign you in.</li><li>To process, display and manage orders.</li><li>To let vendors manage their menus and orders.</li><li>To respond to messages sent to support.</li><li>To maintain and protect the platform.</li></ul>
    <ReviewNote>If information will ever be used for marketing, analytics or personalisation, that must be added here.</ReviewNote>
  </>) },
  { id: "authentication-google", title: "Authentication and Google Sign-In", content: (<>
    <p>You may be able to sign in with your Google account. When you do, Google tells us that you authorised the sign-in and shares the basic profile details you approve, which we use to create or find your PizzaHub account. We do not receive your Google password.</p>
    <ReviewNote>Confirm the Google scopes requested (typically name, email and profile picture).</ReviewNote>
  </>) },
  { id: "cookies-sessions", title: "Cookies and Session Information", content: (<>
    <p>PizzaHub uses cookies or similar browser storage to keep you signed in and to make core features work, such as remembering your session.</p>
    <ReviewNote>Confirm whether the cart, preferences, analytics or any advertising technologies use cookies or local storage. None are claimed here.</ReviewNote>
  </>) },
  { id: "data-security", title: "Data Security", content: (<>
    <p>We take reasonable steps to protect information handled by the platform. No online service can guarantee absolute security, so we cannot promise that information will never be accessed without authorisation.</p>
    <ReviewNote>Describe specific safeguards (such as encryption or password hashing) only after the development team confirms them.</ReviewNote>
  </>) },
  { id: "third-party-services", title: "Third-Party Services", content: (<>
    <p>The platform relies on outside services to operate, such as Google for sign-in. These services handle information under their own policies.</p>
    <ReviewNote>List every provider actually used: hosting, database, image storage, payment processing, email, analytics.</ReviewNote>
  </>) },
  { id: "data-retention", title: "Data Retention", content: (<>
    <p>We keep account and order records for as long as they are needed to run the service and keep accurate order history.</p>
    <ReviewNote>No retention periods or deletion schedules have been defined. The owner must decide them.</ReviewNote>
  </>) },
  { id: "user-rights", title: "User Rights", content: (<>
    <p>You can review and update the profile details available in your account. To ask about accessing, correcting or deleting your information, contact us using the details below.</p>
    <ReviewNote>The rights users have depend on the laws that apply to the business. Legal counsel should confirm and expand this section.</ReviewNote>
  </>) },
  { id: "contact-information", title: "Contact Information", content: (<>
    <p>For privacy questions, please use our <Link href="/contact">contact page</Link>.{siteConfig.contact.email && <> You can also write to {siteConfig.contact.email}.</>}</p>
  </>) },
  { id: "policy-updates", title: "Policy Updates", content: (<p>We may update this policy as the platform changes. The “Last updated” date at the top of this page shows when it was most recently revised.</p>) },
];

export default function PrivacyPolicyPage() {
  return <LegalLayout eyebrow="Legal" title="Privacy Policy" intro="What information PizzaHub handles, and how." lastUpdated={siteConfig.legalLastUpdated} sections={sections} />;
}