import { analyticsConfig } from "@/config/analytics";
import { youtubeChannelUrl, youtubeInterview } from "@/config/site";
import { readAnalyticsConsent } from "./consent";

export function trackYouTubeClick(placement: "footer" | "about") {
  if (
    !analyticsConfig.isConfigured ||
    typeof window === "undefined" ||
    !window.gtag ||
    readAnalyticsConsent()?.status !== "granted"
  ) {
    return;
  }

  window.gtag("event", "youtube_click", {
    link_url: placement === "footer" ? youtubeChannelUrl : youtubeInterview.href,
    link_placement: placement,
  });
}
