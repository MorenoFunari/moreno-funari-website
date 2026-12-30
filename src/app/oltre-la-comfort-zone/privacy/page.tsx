import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Container } from "@/components/ui/container";
import { legalConfig } from "@/config/legal";
import { oczConfig, oczPath, oczVisible } from "@/config/ocz";
import { oczPageMetadata } from "@/lib/ocz/metadata";

import styles from "../page.module.css";
import { CoBrandBar } from "../co-brand";

export const metadata: Metadata = oczPageMetadata({
  imageAlt: "Informativa privacy · Oltre la Comfort Zone",
  title: `Informativa privacy · ${oczConfig.projectName}`,
  description: "Come vengono trattati i dati per l’iscrizione alle anteprime gratuite di Oltre la Comfort Zone.",
  path: oczConfig.privacy.path,
  noIndex: oczConfig.privacy.status !== "approvata" || !oczConfig.published,
});

// DRAFT (OCZ-01): structure prepared for validation. Every [DA DEFINIRE] is a
// legal decision for Moreno and Alessio, not a fact. Not to be published as is.
function Todo({ children }: { children: string }) {
  return <span className={styles.todo}>[DA DEFINIRE: {children}]</span>;
}

export default function OczPrivacyPage() {
  if (!oczVisible() || (process.env.VERCEL_ENV === "production" && oczConfig.privacy.status !== "approvata")) notFound();
  const draft = oczConfig.privacy.status !== "approvata";
  return (
    <main className={`${styles.page} ${styles.simplePage}`} id="main-content">
      <CoBrandBar showPending={process.env.VERCEL_ENV !== "production"} />
      <Container className={styles.narrow}>
        <p className={styles.kicker}>{oczConfig.projectName}</p>
        <h1>Informativa privacy per le anteprime gratuite</h1>
        {draft ? (
          <p className={styles.draftBanner}>
            Bozza tecnica da verificare con il consulente: ruoli, trattamento congiunto, basi giuridiche, accordi e testi definitivi non sono ancora approvati.
          </p>
        ) : null}

        <h2>1. Chi tratta i dati</h2>
        <p>
          Le anteprime sono organizzate da {legalConfig.controllerName} (contatto {legalConfig.contactEmail}) insieme ad Alessio Micheli (AleSeven).{" "}
          <Todo>trattamento congiunto da verificare con il consulente: titolarità, eventuale contitolarità art. 26 GDPR con il relativo accordo, accesso di Alessio Micheli ai dati, punto di contatto per gli interessati</Todo>
        </p>

        <h2>2. Quali dati</h2>
        <ul>
          <li>Nome ed email che inserisci nel modulo.</li>
          <li>La data di anteprima scelta e le eventuali modifiche o l’annullamento.</li>
          <li>La data e l’ora dell’iscrizione e la presa visione di questa informativa.</li>
          <li>Il consenso facoltativo per le informazioni sul corso, se lo dai (nel modulo di iscrizione o nella lista d’attesa del corso), con data e testo accettato.</li>
          <li>Il canale da cui arrivi (parametri UTM del link), se presente.</li>
          <li>Dati tecnici di invio delle email (consegna, apertura o errore) registrati dal fornitore email.</li>
        </ul>
        <p>Non raccogliamo le risposte all’esercizio di autovalutazione: restano soltanto a te.</p>

        <h2>3. Perché e su quale base</h2>
        <ul>
          <li>Gestire l’iscrizione e inviarti conferma, link e promemoria: esecuzione della tua richiesta (art. 6.1.b GDPR). <Todo>conferma della base giuridica</Todo></li>
          <li>Inviarti informazioni sul corso di approfondimento: solo con il tuo consenso facoltativo (art. 6.1.a), revocabile in ogni momento.</li>
          <li>Prevenire iscrizioni automatiche e abusi: legittimo interesse (art. 6.1.f). <Todo>conferma</Todo></li>
          <li>Statistiche di visita aggregate con Google Analytics: solo con il consenso dato nel banner cookie del sito.</li>
        </ul>

        <h2>4. A chi vengono comunicati</h2>
        <ul>
          <li>Brevo (Sendinblue SAS), per la gestione dei contatti e l’invio delle email.</li>
          <li>Vercel Inc., che ospita il sito.</li>
          <li>Google (YouTube e, se acconsenti, Google Analytics). La diretta si svolge su YouTube, che applica la propria informativa.</li>
          <li><Todo>eventuale accesso di Alessio Micheli ai dati degli iscritti</Todo></li>
        </ul>
        <p><Todo>trasferimenti extra UE e relative garanzie, da allineare con l’informativa generale del sito</Todo></p>

        <h2>5. Per quanto tempo</h2>
        <p>
          <Todo>conservazione dei dati di iscrizione dopo le anteprime (proposta: cancellazione o anonimizzazione entro 90 giorni dall’ultima data)</Todo>{" "}
          <Todo>conservazione dei dati legati al consenso corso, fino a revoca</Todo>
        </p>

        <h2>6. I tuoi diritti</h2>
        <p>
          Puoi chiedere accesso, rettifica, cancellazione, limitazione, portabilità e opporti al trattamento scrivendo a {legalConfig.contactEmail}.
          Puoi annullare l’iscrizione dal link nell’email di conferma e revocare il consenso sul corso in ogni momento, senza effetti sui trattamenti già fatti.
          Puoi presentare reclamo al Garante per la protezione dei dati personali (garanteprivacy.it).
        </p>

        <h2>7. Informativa generale</h2>
        <p>
          Per tutto quanto non indicato qui vale l’<Link href="/privacy-policy">informativa privacy del sito</Link>.{" "}
          <Todo>aggiornamento dell’informativa generale al momento della pubblicazione</Todo>
        </p>
        <p><Link href={oczPath}>Torna alla pagina dell’anteprima</Link></p>
      </Container>
    </main>
  );
}
