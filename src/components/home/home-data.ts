import type { LucideIcon } from "lucide-react";
import { BadgeCheck, ChefHat, Leaf, Timer, Truck } from "lucide-react";

export type AccentTone = "primary" | "secondary" | "success";

export interface TrustIndicator {
  icon: LucideIcon;
  label: string;
  tone: AccentTone;
}

export interface Feature {
  icon: LucideIcon;
  title: string;
  description: string;
  tone: AccentTone;
}

export const toneClasses: Record<AccentTone, string> = {
  primary: "bg-pink-light text-primary",
  secondary: "bg-secondary/10 text-secondary",
  success: "bg-success/10 text-success",
};

export const heroImage = {
  src: "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=1400&q=80",
  alt: "Freshly baked pizza with melted cheese and colorful toppings on a wooden board",
} as const;

export const aboutImage = {
  src: "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=1400&q=80",
  alt: "Hot fresh pizza with a golden crust served on a rustic wooden table",
} as const;

export const trustIndicators: readonly TrustIndicator[] = [
  { icon: Leaf, label: "Fresh ingredients", tone: "success" },
  { icon: Timer, label: "Fast delivery", tone: "secondary" },
  { icon: ChefHat, label: "Made to order", tone: "primary" },
];

export const features: readonly Feature[] = [
  {
    icon: Leaf,
    title: "Fresh Ingredients",
    description: "We focus on fresh ingredients and delicious flavors.",
    tone: "success",
  },
  {
    icon: BadgeCheck,
    title: "Quality You Can Taste",
    description: "Every pizza is prepared with attention to quality and taste.",
    tone: "primary",
  },
  {
    icon: Truck,
    title: "Delivered with Care",
    description: "We make ordering your favorite pizza convenient and easy.",
    tone: "secondary",
  },
];
