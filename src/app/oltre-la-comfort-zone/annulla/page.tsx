import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Container } from "@/components/ui/container";
import { oczConfig, oczPath, oczVisible, type OczSession } from "@/config/ocz";
import { createPageMetadata } from "@/lib/seo/metadata";

import styles from "../page.module.css";
import { OczCancelForm } from "./ocz-cancel-form";
import { CoBrandBar } from "../co-brand";

export const metadata: Metadata = createPageMetadata({
  title: `Annulla l’iscrizione · ${oczConfig.projectName}`,
  description: "Annulla l’iscrizione all’anteprima gratuita.",
  path: `${oczPath}/annulla`,
  noIndex: true,
});

export default function OczCancelPage() {
  if (!oczVisible()) notFound();
  const sessions = (oczConfig.sessions as readonly OczSession[]).map((session) => ({ id: session.id, name: session.name }));
  return (
    <main className={`${styles.page} ${styles.simplePage}`} id="main-content">
      <CoBrandBar showPending={process.env.VERCEL_ENV !== "production"} />
      <Container className={styles.narrow}>
        <p className={styles.kicker}>{oczConfig.projectName}</p>
        <h1>Annulla l’iscrizione</h1>
        <OczCancelForm sessions={sessions} />
      </Container>
    </main>
  );
}
