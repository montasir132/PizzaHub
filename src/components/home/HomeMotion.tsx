"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";

interface HomeMotionProps {
  children: ReactNode;
}

export default function HomeMotion({ children }: HomeMotionProps) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
