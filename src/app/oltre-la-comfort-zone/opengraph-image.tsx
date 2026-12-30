import { oczOgImage, oczOgSize } from "@/lib/ocz/og-image";

export const alt = "Scomodo il giusto · anteprima gratuita in diretta su YouTube · Moreno Funari × AleSeven";
export const size = oczOgSize;
export const contentType = "image/png";

export default function Image() {
  return oczOgImage({ kicker: "Anteprima gratuita · diretta YouTube", title: "Scomodo", accent: "il giusto", subtitle: "40 minuti per fare il punto su cinque aree della tua vita." });
}
