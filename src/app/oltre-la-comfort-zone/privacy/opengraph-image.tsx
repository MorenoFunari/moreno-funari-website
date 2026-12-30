import { oczOgImage, oczOgSize } from "@/lib/ocz/og-image";

export const alt = "Informativa privacy · Oltre la Comfort Zone";
export const size = oczOgSize;
export const contentType = "image/png";

export default function Image() {
  return oczOgImage({ kicker: "Oltre la Comfort Zone", title: "Informativa", accent: "privacy", subtitle: "Come trattiamo i dati delle iscrizioni alle anteprime." });
}
