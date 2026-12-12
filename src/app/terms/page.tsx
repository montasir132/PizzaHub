import type { Metadata } from "next";
import Link from "next/link";
import { LegalLayout, ReviewNote, type LegalSection } from "@/components/legal/legal-layout";
import { siteConfig } from "@/lib/siteConfig";

export const metadata: Metadata = { title: "Terms & Conditions | PizzaHub", description: "The terms for using PizzaHub." };

const sections: LegalSection[] = [
  { id: "introduction", title: "Introduction", content: (<>
    <p>These terms govern your use of PizzaHub, a platform where customers browse menus and place orders with vendors. By using the platform you agree to them.</p>
    <ReviewNote>This draft reflects the functionality built for the project. The owner or legal counsel must review it before it is relied on.</ReviewNote>
  </>) },
  { id: "eligibility", title: "User Eligibility", content: (<>
    <p>You must be able to form a binding agreement to use PizzaHub and must provide accurate information when you register.</p>
    <ReviewNote>Set a minimum age if required.</ReviewNote>
  </>) },
  { id: "account-registration", title: "Account Registration", content: (<p>You can register with email or, where offered, sign in with Google. You are responsible for keeping your sign-in details secure and for activity under your account.</p>) },
  { id: "customer-responsibilities", title: "Customer Responsibilities", content: (<ul><li>Provide accurate details when ordering.</li><li>Check your order before you confirm it.</li><li>Use the platform lawfully and respectfully toward vendors and other users.</li></ul>) },
  { id: "ordering-process", title: "Ordering Process", content: (<p>Customers browse available menu items, add them to a cart and place an order. An order is passed to the relevant vendor, and its status can be followed in your account. Availability and preparation are decided by each vendor.</p>) },
  { id: "order-cancellation", title: "Order Cancellation", content: (<>
    <p>Whether and when an order can be cancelled depends on its status and on the platform’s order rules.</p>
    <ReviewNote>Define the real cancellation rules and any refund treatment. None are promised here.</ReviewNote>
  </>) },
  { id: "vendor-responsibilities", title: "Vendor Responsibilities", content: (<ul><li>Keep menu information accurate and up to date.</li><li>Handle the orders you receive and update their status.</li><li>Comply with the laws that apply to preparing and selling food.</li></ul>) },
  { id: "menu-listing-rules", title: "Menu Listing Rules", content: (<>
    <p>Menu items must be described honestly, with correct prices and without misleading or unlawful content. PizzaHub may remove listings that break these rules.</p>
    <ReviewNote>Add any further listing requirements (images, allergen information, categories) the business wants to enforce.</ReviewNote>
  </>) },
  { id: "premium-subscription", title: "Premium Subscription", content: (<>
    <p>PizzaHub may offer a premium subscription with additional features. The features available to subscribers are described where the subscription is offered.</p>
    <ReviewNote>Price, billing period, renewal, cancellation and refund terms are not defined. The owner must supply them. None are promised here.</ReviewNote>
  </>) },
  { id: "payment-transactions", title: "Payment and Transactions", content: (<>
    <p>Where payment is required, the payment options and amounts are shown at checkout. You agree to pay the amounts shown for your order.</p>
    <ReviewNote>Name the payment provider, state any fees, and define failed-payment and refund handling.</ReviewNote>
  </>) },
  { id: "prohibited-activities", title: "Prohibited Activities", content: (<ul><li>Providing false information or impersonating others.</li><li>Attempting to access accounts or data that are not yours.</li><li>Interfering with or disrupting the platform.</li><li>Posting unlawful, misleading or abusive content.</li></ul>) },
  { id: "account-suspension", title: "Account Suspension", content: (<>
    <p>PizzaHub may suspend or restrict an account that breaks these terms or puts the platform or other users at risk.</p>
    <ReviewNote>Define the process, notice and appeal steps, if any.</ReviewNote>
  </>) },
  { id: "limitation-of-liability", title: "Limitation of Liability", content: (<>
    <p>The platform is provided on an “as available” basis. Vendors are responsible for the food and service they provide.</p>
    <ReviewNote>The extent to which liability can be limited depends on applicable law. Legal counsel must write this section.</ReviewNote>
  </>) },
  { id: "changes-to-terms", title: "Changes to Terms", content: (<p>We may update these terms as the platform changes. The “Last updated” date shows the latest revision, and continued use after a change means you accept the updated terms.</p>) },
  { id: "contact-information", title: "Contact Information", content: (<p>Questions about these terms? Please use our <Link href="/contact">contact page</Link>.{siteConfig.contact.email && <> You can also write to {siteConfig.contact.email}.</>}</p>) },
];

export default function TermsPage() {
  return <LegalLayout eyebrow="Legal" title="Terms & Conditions" intro="The ground rules for using PizzaHub as a customer or vendor." lastUpdated={siteConfig.legalLastUpdated} sections={sections} />;
}