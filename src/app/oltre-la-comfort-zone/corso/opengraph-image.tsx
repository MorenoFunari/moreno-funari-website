import { oczOgImage, oczOgSize } from "@/lib/ocz/og-image";

export const alt = "Oltre la Comfort Zone · il corso: dalla mappa al primo passo";
export const size = oczOgSize;
export const contentType = "image/png";

export default function Image() {
  return oczOgImage({ kicker: "Oltre la Comfort Zone · il corso", title: "Dalla mappa", accent: "al primo passo", subtitle: "90 minuti per trasformare la tua mappa in una scelta concreta." });
}
