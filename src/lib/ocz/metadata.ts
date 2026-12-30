import type { Metadata } from "next";

import { toAbsoluteUrl } from "@/config/seo";
import { createPageMetadata } from "@/lib/seo/metadata";

type Options = Parameters<typeof createPageMetadata>[0] & { imageAlt: string };

/** Page metadata with the page's own co-branded share image (opengraph-image.tsx next to it). */
export function oczPageMetadata({ imageAlt, ...options }: Options): Metadata {
  const base = createPageMetadata(options);
  const path = options.path === "/" ? "" : options.path;
  return {
    ...base,
    openGraph: { ...base.openGraph, images: [{ url: toAbsoluteUrl(`${path}/opengraph-image`), width: 1200, height: 630, alt: imageAlt }] },
    twitter: { ...base.twitter, images: [toAbsoluteUrl(`${path}/twitter-image`)] },
  };
}
