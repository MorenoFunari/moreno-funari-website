"use client";

// OCZ-01 GA4 events. Same rule as the rest of the site: only with Analytics
// configured (never in a Vercel preview) and the visitor's granted consent.
// Parameters never carry personal data.
import { analyticsConfig } from "@/config/analytics";
import { oczConfig } from "@/config/ocz";
import { readAnalyticsConsent } from "@/lib/analytics/consent";

export type OczEvent = keyof typeof oczConfig.analytics.events;

export function trackOcz(event: OczEvent, params: Record<string, string | boolean> = {}) {
  if (!analyticsConfig.isConfigured || readAnalyticsConsent()?.status !== "granted") return false;
  try {
    window.gtag?.("event", oczConfig.analytics.events[event], { funnel: "ocz", ...params });
    return true;
  } catch {
    // Analytics never blocks the page.
    return false;
  }
}
