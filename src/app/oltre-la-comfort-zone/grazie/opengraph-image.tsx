import { oczOgImage, oczOgSize } from "@/lib/ocz/og-image";

export const alt = "Posto prenotato · Scomodo il giusto";
export const size = oczOgSize;
export const contentType = "image/png";

export default function Image() {
  return oczOgImage({ kicker: "Oltre la Comfort Zone", title: "Il tuo posto", accent: "è prenotato", subtitle: "Ci vediamo in diretta su YouTube. Porta un foglio e una penna." });
}
