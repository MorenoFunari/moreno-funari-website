"use client";

import type { ComponentPropsWithoutRef } from "react";

import { youtubeChannelUrl, youtubeInterview } from "@/config/site";
import { trackYouTubeClick } from "@/lib/analytics/youtube";

type TrackedYouTubeLinkProps = Omit<ComponentPropsWithoutRef<"a">, "href"> & {
  placement: "footer" | "about";
};

export function TrackedYouTubeLink({
  placement,
  ...props
}: TrackedYouTubeLinkProps) {
  const href = placement === "footer" ? youtubeChannelUrl : youtubeInterview.href;

  return (
    <a
      {...props}
      href={href}
      rel="noopener noreferrer"
      target="_blank"
      onClick={() => trackYouTubeClick(placement)}
      onAuxClick={(event) => {
        if (event.button === 1) trackYouTubeClick(placement);
      }}
    />
  );
}
