import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Container } from "@/components/ui/container";
import { googleCalendarUrl, oczConfig, oczPath, oczSession, oczVisible, sessionLabel, whatsappShareUrl } from "@/config/ocz";
import { oczPageMetadata } from "@/lib/ocz/metadata";

import Image from "next/image";
import { CoBrandBar, PhotoCredit } from "../co-brand";
import styles from "../page.module.css";
import { ThanksActions } from "./thanks-actions";

export const metadata: Metadata = oczPageMetadata({
  imageAlt: "Posto prenotato · Scomodo il giusto",
  title: `Posto prenotato · ${oczConfig.previewTitle}`,
  description: "Iscrizione all’anteprima gratuita Oltre la Comfort Zone ricevuta: aggiungi la serata al calendario.",
  path: `${oczPath}/grazie`,
  noIndex: true,
});

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const prepare = [
  "Un foglio e una penna: l’esercizio si fa a mano.",
  "40 minuti in un posto tranquillo, senza interruzioni.",
  "Il link YouTube che ti abbiamo mandato con la conferma (lo ritrovi anche nei promemoria).",
  "Una situazione concreta a cui stai pensando in questo periodo.",
];

export default async function OczThanksPage({ searchParams }: Props) {
  if (!oczVisible()) notFound();
  const params = await searchParams;
  const session = typeof params.data === "string" ? oczSession(params.data) : undefined;
  const simulated = params.simulata === "1";
  const showPending = process.env.VERCEL_ENV !== "production";

  return (
    <main className={styles.page} id="main-content">
      <CoBrandBar showPending={showPending} />
      <section className={`${styles.thanksHero} ${styles.photoHero}`}>
        <div className={styles.heroImage}>
          <Image alt="" fill priority sizes="100vw" src={oczConfig.images.hero.src} />
        </div>
        <Container className={styles.heroInner}>
          <div className={styles.heroCopy}>
          <p className={styles.eyebrow}>{oczConfig.projectName}</p>
          <h1>{simulated ? "Iscrizione simulata" : params.cambio === "1" ? "Serata aggiornata" : <>Ti aspettiamo <span>in diretta</span></>}</h1>
          {session ? (
            <p className={styles.lead}>
              Il tuo posto è prenotato: ci vediamo {sessionLabel(session)}, in diretta su YouTube.
              {params.gia === "1" ? " L’iscrizione a questa serata c’era già: ti abbiamo rimandato la conferma." : null}
            </p>
          ) : null}
          <p className={styles.signature}>Alessio e Moreno</p>
          {simulated ? (
            <p className={styles.simulatedDark}>Questa è una prova: nessun dato è stato salvato e nessuna email è stata inviata.</p>
          ) : null}
          </div>
          <PhotoCredit className={styles.heroCredit} image={oczConfig.images.hero} />
        </Container>
      </section>
      <section className={styles.section}>
        <Container className={styles.thanksGrid}>
          <ThanksActions
            googleUrl={session ? googleCalendarUrl(session) : null}
            icsUrl={session ? `${oczPath}/calendario/${session.id}.ics` : null}
            sessionId={session?.id ?? null}
            whatsappUrl={whatsappShareUrl()}
          />
          <div className={styles.prepare}>
            <h2>Cosa preparare per la serata</h2>
            <ul className={styles.checkList}>
              {prepare.map((item) => <li key={item}>{item}</li>)}
            </ul>
            <p className={styles.small}>
              Controlla la posta: ti abbiamo mandato la conferma con il link alla diretta (se non la vedi, guarda nello spam). Ti scriviamo di nuovo il giorno prima e un’ora prima.
              Per cambiare serata iscriviti di nuovo con la stessa email; per annullare usa il link nella conferma.
            </p>
            <p><Link href={oczPath}>Torna alla pagina dell’anteprima</Link></p>
          </div>
        </Container>
      </section>
    </main>
  );
}
