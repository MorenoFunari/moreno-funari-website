"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

type SiteChromeGateProps = {
  children: ReactNode;
  /** Path prefixes that render their own header and footer (e.g. OCZ co-branded pages). */
  hiddenOn: readonly string[];
};

/** Renders the standard site header/footer everywhere except on the given path prefixes. */
export function SiteChromeGate({ children, hiddenOn }: SiteChromeGateProps) {
  const pathname = usePathname() ?? "";
  const hidden = hiddenOn.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  return hidden ? null : children;
}
