import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Container } from "@/components/ui/container";
import { oczConfig, oczPath, oczSession, sessionLabel } from "@/config/ocz";
import { createPageMetadata } from "@/lib/seo/metadata";

import styles from "../page.module.css";

export const metadata: Metadata = createPageMetadata({
  title: `Iscrizione ricevuta · ${oczConfig.projectName}`,
  description: "Conferma di iscrizione all’anteprima gratuita.",
  path: `${oczPath}/grazie`,
  noIndex: true,
});

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function OczThanksPage({ searchParams }: Props) {
  if (process.env.VERCEL_ENV === "production" && !oczConfig.published) notFound();
  const params = await searchParams;
  const session = typeof params.data === "string" ? oczSession(params.data) : undefined;
  const simulated = params.simulata === "1";

  return (
    <main className={`${styles.page} ${styles.simplePage}`} id="main-content">
      <Container className={styles.narrow}>
        <p className={styles.kicker}>{oczConfig.projectName}</p>
        <h1>{simulated ? "Iscrizione simulata" : params.cambio === "1" ? "Data aggiornata" : "Ci sei"}</h1>
        {simulated ? (
          <p className={styles.simulated}>Questa è una prova: nessun dato è stato salvato e nessuna email è stata inviata.</p>
        ) : null}
        {session ? (
          <p>
            Hai scelto la <strong>{session.name.toLowerCase()}</strong>: {sessionLabel(session)}.
            {params.gia === "1" ? " Eri già iscritto a questa data: ti abbiamo rimandato la conferma." : null}
          </p>
        ) : null}
        <h2>E adesso</h2>
        <ul>
          <li>Controlla la tua email: trovi la conferma con il link alla diretta su YouTube. Se non la vedi, guarda nello spam.</li>
          <li>Ti scriviamo di nuovo il giorno prima e un’ora prima dell’inizio.</li>
          <li>Tieni a portata di mano carta e penna per l’esercizio.</li>
        </ul>
        <p>
          Vuoi cambiare data? Iscriviti di nuovo con la stessa email scegliendo l’altra data.
          Per annullare usa il link nell’email di conferma.
        </p>
        <p><Link href={oczPath}>Torna alla pagina dell’anteprima</Link></p>
      </Container>
    </main>
  );
}
