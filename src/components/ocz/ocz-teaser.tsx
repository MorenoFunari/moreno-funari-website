import Link from "next/link";

import { Container } from "@/components/ui/container";
import { oczConfig, oczPath, oczVisible, sessionDaysLabel } from "@/config/ocz";

import styles from "./ocz-teaser.module.css";

/**
 * Internal link to the OCZ previews from Home and Blog. Rendered only where
 * the page exists: always in previews and locally, in production only once
 * oczConfig.published is true.
 */
export function OczTeaser({ placement }: { placement: "home" | "blog" }) {
  if (!oczVisible()) return null;
  return (
    <section className={styles.teaser} aria-labelledby={`ocz-teaser-${placement}`}>
      <Container className={styles.inner}>
        <div>
          <p className={styles.kicker}>Anteprima gratuita · Moreno Funari × AleSeven</p>
          <h2 id={`ocz-teaser-${placement}`}>{oczConfig.previewTitle}</h2>
          <p>
            Sai che qualcosa deve cambiare ma non sai da dove partire? In 40 minuti, in diretta su YouTube, fai il punto su cinque aree della tua vita. Ci vediamo {sessionDaysLabel()}.
          </p>
        </div>
        <Link className={styles.cta} href={oczPath}>Prenota il tuo posto gratis</Link>
      </Container>
    </section>
  );
}
