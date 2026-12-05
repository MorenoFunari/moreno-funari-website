import assert from "node:assert/strict";
import test from "node:test";

import { loadSource } from "./helpers/tracking-harness.mjs";

test("YouTube click tracking requires current analytics consent", () => {
  const calls = [];
  let consent = null;
  const youtubeChannelUrl = "https://www.youtube.com/@MorenoFunari";
  const youtubeInterview = { href: "https://youtu.be/X1iB0RY0neY" };
  const { trackYouTubeClick } = loadSource("src/lib/analytics/youtube.ts", {
    "@/config/analytics": { analyticsConfig: { isConfigured: true } },
    "@/config/site": { youtubeChannelUrl, youtubeInterview },
    "./consent": { readAnalyticsConsent: () => consent },
  }, { window: { gtag: (...args) => calls.push(args) } });

  trackYouTubeClick("footer");
  consent = { status: "denied" };
  trackYouTubeClick("about");
  assert.deepEqual(calls, []);

  consent = { status: "granted" };
  trackYouTubeClick("footer");
  trackYouTubeClick("about");
  consent = { status: "denied" };
  trackYouTubeClick("footer");
  assert.deepEqual(JSON.parse(JSON.stringify(calls)), [
    ["event", "youtube_click", { link_url: youtubeChannelUrl, link_placement: "footer" }],
    ["event", "youtube_click", { link_url: youtubeInterview.href, link_placement: "about" }],
  ]);
});
