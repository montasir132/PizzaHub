export interface FooterLink {
  label: string;
  href: string;
}

export interface SocialLink {
  label: string;
  href: string;
}

export const quickLinks: readonly FooterLink[] = [
  { label: "Home", href: "/" },
  { label: "Browse Menu", href: "/menu" },
  { label: "About Us", href: "/#about" },
  { label: "Contact", href: "/contact" },
];

export const supportLinks: readonly FooterLink[] = [
  { label: "Contact Us", href: "/contact" },
  { label: "FAQs", href: "/faq" },
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "Terms & Conditions", href: "/terms" },
];

export const socialLinks: readonly SocialLink[] = [
  { label: "Facebook", href: "https://www.facebook.com" },
  { label: "Instagram", href: "https://www.instagram.com" },
  { label: "X (Twitter)", href: "https://x.com" },
  { label: "YouTube", href: "https://www.youtube.com" },
];
