import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Container } from "@/components/ui/container";
import { oczConfig, oczPath, type OczSession } from "@/config/ocz";
import { cancelUrl, confirmationEmail, followUpEmail, reminderEmail } from "@/lib/ocz/core";
import { createPageMetadata } from "@/lib/seo/metadata";

import { CoBrandBar } from "../co-brand";
import styles from "../page.module.css";

export const metadata: Metadata = createPageMetadata({
  title: `Modelli email (bozza) · ${oczConfig.projectName}`,
  description: "Bozze dei modelli email delle anteprime, solo per revisione interna.",
  path: `${oczPath}/email`,
  noIndex: true,
});

// Internal review of the email drafts: never available in production, no
// sending, sample data only.
export default function OczEmailPreviewPage() {
  if (process.env.VERCEL_ENV === "production") notFound();
  const session = oczConfig.sessions[0] as OczSession;
  // Relative URLs: logos and links resolve on this preview deployment.
  const siteUrl = "";
  const cancel = cancelUrl(siteUrl, "x".repeat(32), "esempio@example.com", session.id);
  const emails = [
    { label: "Conferma di iscrizione (servizio)", content: confirmationEmail({ name: "Giulia", session, siteUrl, cancel }) },
    { label: "Promemoria il giorno prima (servizio)", content: reminderEmail({ name: "Giulia", session, kind: "giorno-prima", siteUrl, cancel }) },
    { label: "Promemoria un’ora prima (servizio)", content: reminderEmail({ name: "Giulia", session, kind: "ora-prima", siteUrl, cancel }) },
    { label: "Dopo la diretta: registrazione e corso (solo con consenso facoltativo, non attivo)", content: followUpEmail({ name: "Giulia", siteUrl, recordingUrl: null }) },
  ];
  return (
    <main className={`${styles.page} ${styles.simplePage}`} id="main-content">
      <CoBrandBar showPending />
      <Container>
        <p className={styles.kicker}>{oczConfig.projectName} · revisione interna</p>
        <h1>Modelli email in bozza</h1>
        <p className={styles.draftBanner}>Bozze con dati di esempio. Nessun invio parte da questa pagina, che non esiste in produzione.</p>
        <div className={styles.emailGrid}>
          {emails.map((email) => (
            <section key={email.label} className={styles.emailCard}>
              <h2>{email.label}</h2>
              <p className={styles.small}><strong>Oggetto:</strong> {email.content.subject}</p>
              <iframe sandbox="" srcDoc={email.content.html} title={email.label} />
            </section>
          ))}
        </div>
      </Container>
    </main>
  );
}
