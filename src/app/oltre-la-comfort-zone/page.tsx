import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { JsonLd } from "@/components/seo/json-ld";
import { Container } from "@/components/ui/container";
import {
  oczConfig, oczPath, oczPublicationBlockers, sessionDateLabel, sessionOpen, sessionTimeLabel, type OczHost, type OczSession,
} from "@/config/ocz";
import { toAbsoluteUrl } from "@/config/seo";
import { signupMode } from "@/lib/ocz/core";
import { createPageMetadata } from "@/lib/seo/metadata";

import { OczSignupForm } from "./ocz-signup-form";
import styles from "./page.module.css";

// Dates close 10 minutes before the start: refresh the static page regularly.
export const revalidate = 300;

const isProduction = process.env.VERCEL_ENV === "production";
const sessions = oczConfig.sessions as readonly OczSession[];
const hosts = oczConfig.hosts as readonly OczHost[];

export const metadata: Metadata = createPageMetadata({
  title: `${oczConfig.previewTitle} · ${oczConfig.projectName}: anteprime gratuite su YouTube`,
  description:
    "Due anteprime gratuite in diretta su YouTube con Moreno Funari e Alessio Micheli per guardare con più chiarezza la tua situazione prima di decidere se e come cambiare.",
  path: oczPath,
  absoluteTitle: true,
  noIndex: !oczConfig.published,
});

const audience = [
  "devi rimetterti in gioco nel lavoro e non sai bene da dove partire",
  "stai affrontando un cambiamento lavorativo, scelto oppure no",
  "hai chiuso un’attività e vuoi capire come ripartire",
  "il digitale sta cambiando il tuo lavoro e ti chiedi dove collocarti",
  "hai superato i 50 anni e senti che le regole sono cambiate",
];

const steps = [
  {
    title: "Un dialogo, non una lezione",
    copy: "Moreno e Alessio partono da situazioni concrete e le guardano da due punti di vista diversi.",
  },
  {
    title: "Un esercizio da fare con calma",
    copy: `Durante la diretta fai ${oczConfig.exercise.description}. Lo compili tu, in privato: nessuno vede le tue risposte e non le raccogliamo.`,
  },
  {
    title: "Uno sguardo d’insieme",
    copy: "Alla fine osservi dove sei più soddisfatto, dove meno e da quale area può avere senso partire.",
  },
];

const faqs = [
  { q: "Quanto costa?", a: "Niente. Le anteprime sono gratuite." },
  { q: "Dove si svolge?", a: "In diretta su YouTube. Il link arriva via email, con la conferma o con i promemoria." },
  { q: "Le due date sono diverse?", a: "No, il contenuto è lo stesso: scegli la data più comoda." },
  { q: "Devo preparare qualcosa?", a: "Bastano carta e penna, o il telefono per annotare." },
  { q: "Le mie risposte all’esercizio vengono raccolte?", a: "No. L’esercizio è personale e resta a te. Non è un test psicologico e non riceve valutazioni." },
  {
    q: "Ci sarà la registrazione?",
    a: oczConfig.recordingAvailable === null ? "Da confermare." : oczConfig.recordingAvailable ? "Sì." : "No, l’anteprima è solo in diretta.",
  },
  { q: "Posso cambiare data?", a: "Sì. Iscriviti di nuovo con la stessa email e scegli l’altra data: la nuova scelta sostituisce la precedente." },
  { q: "Come annullo l’iscrizione?", a: "Dal link presente nell’email di conferma." },
  { q: "Riceverò email commerciali?", a: "Solo se scegli la casella facoltativa sul corso. Altrimenti ricevi soltanto conferma e promemoria." },
];

function eventJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": sessions.map((session) => ({
      "@type": "Event",
      name: `${oczConfig.previewTitle} · ${oczConfig.projectName}`,
      startDate: session.startsAt,
      eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode",
      eventStatus: "https://schema.org/EventScheduled",
      isAccessibleForFree: true,
      location: { "@type": "VirtualLocation", url: session.youtubeUrl ?? toAbsoluteUrl(oczPath) },
      organizer: hosts.map((host) => ({ "@type": "Person", name: host.name })),
      url: toAbsoluteUrl(oczPath),
    })),
  };
}

function Pending({ show, children = "da confermare" }: { show: boolean; children?: string }) {
  return show ? <span className={styles.pending}>{children}</span> : null;
}

export default function OczPage() {
  if (isProduction && !oczConfig.published) notFound();
  const showPending = !isProduction;
  const blockers = showPending ? oczPublicationBlockers() : [];
  const openSessions = sessions.filter((session) => sessionOpen(session));
  const mode = signupMode();

  return (
    <main className={styles.page} id="main-content">
      {oczConfig.published && sessions.every((s) => s.dateConfirmed) ? <JsonLd data={eventJsonLd()} /> : null}
      {showPending ? (
        <div className={styles.previewBar} role="note">
          <Container>
            <strong>Anteprima di lavoro, non pubblicata.</strong> I contenuti segnati «da confermare» sono provvisori.
            {mode === "simulated" ? " Il modulo è simulato: nessun dato viene salvato o inviato." : null}
            {blockers.length ? <> Mancano: {blockers.join(" · ")}.</> : null}
          </Container>
        </div>
      ) : null}

      <section className={styles.hero} aria-labelledby="ocz-title">
        <Container className={styles.heroInner}>
          <span className={styles.accentBar} aria-hidden="true" />
          <p className={styles.eyebrow}>{oczConfig.projectName} · Moreno Funari × Alessio Micheli</p>
          <h1 id="ocz-title">
            {oczConfig.previewTitle} <Pending show={showPending && !oczConfig.previewTitleConfirmed}>titolo provvisorio</Pending>
          </h1>
          <p className={styles.lead}>
            Due anteprime gratuite in diretta su YouTube per guardare con più chiarezza dove sei oggi, prima di decidere se e come cambiare.
          </p>
          <ul className={styles.facts} aria-label="In breve">
            <li>Diretta su YouTube</li>
            <li>Circa {sessions[0].durationMinutes} minuti</li>
            <li>Gratuita</li>
            <li>Due date a scelta</li>
          </ul>
          <a className={styles.heroCta} href="#iscrizione">Scegli la data e iscriviti</a>
        </Container>
      </section>

      <section className={styles.section} aria-labelledby="ocz-audience">
        <Container className={styles.narrow}>
          <p className={styles.kicker}>Per chi è</p>
          <h2 id="ocz-audience">Se senti che è il momento di ripartire, ma non sai ancora come</h2>
          <ul className={styles.checkList}>
            {audience.map((item) => <li key={item}>{item}</li>)}
          </ul>
          <p className={styles.note}>Non serve avere già un piano. Serve solo un po’ di tempo per guardare la tua situazione con calma.</p>
        </Container>
      </section>

      <section className={`${styles.section} ${styles.sectionAlt}`} aria-labelledby="ocz-what">
        <Container>
          <p className={styles.kicker}>Cosa succede durante l’anteprima</p>
          <h2 id="ocz-what">Quaranta minuti per fermarti e guardare</h2>
          <ol className={styles.steps}>
            {steps.map((step, index) => (
              <li key={step.title}>
                <span className={styles.stepNumber}>{String(index + 1).padStart(2, "0")}</span>
                <h3>{step.title}</h3>
                <p>{step.copy}</p>
              </li>
            ))}
          </ol>
          {showPending && !oczConfig.exercise.areasConfirmed ? <p className={styles.note}><Pending show>le cinque aree dell’esercizio sono da confermare</Pending></p> : null}
          <div className={styles.takeaway}>
            <h3>Cosa porti a casa</h3>
            <p>Una prima mappa della tua situazione: dove ti senti soddisfatto, dove meno e da dove può avere senso iniziare.</p>
          </div>
          <p className={styles.limits}>
            Non è una terapia né una valutazione psicologica e non promettiamo risultati. Ti lasciamo uno strumento per guardare meglio la tua situazione e decidere tu il prossimo passo.
          </p>
        </Container>
      </section>

      <section className={styles.section} aria-labelledby="ocz-hosts">
        <Container>
          <p className={styles.kicker}>Chi conduce</p>
          <h2 id="ocz-hosts">Due punti di vista sullo stesso tema</h2>
          <div className={styles.hosts}>
            {hosts.map((host) => (
              <article className={styles.host} key={host.name}>
                <span className={styles.initials} aria-hidden="true">{host.name.split(" ").map((part) => part[0]).join("")}</span>
                <div>
                  <h3>{host.displayName}</h3>
                  <p className={styles.role}>{host.role}</p>
                  <p>{host.bio} <Pending show={showPending && !host.confirmed}>testo da confermare</Pending></p>
                </div>
              </article>
            ))}
          </div>
        </Container>
      </section>

      <section className={`${styles.section} ${styles.signup}`} id="iscrizione" aria-labelledby="ocz-signup">
        <Container className={styles.signupGrid}>
          <div className={styles.signupCopy}>
            <p className={styles.kicker}>Iscrizione gratuita</p>
            <h2 id="ocz-signup">Scegli la data</h2>
            <ul className={styles.dates}>
              {sessions.map((session) => (
                <li key={session.id}>
                  <strong>{session.name}</strong>
                  <span>{sessionDateLabel(session)}, {sessionTimeLabel(session)}</span>
                  <Pending show={showPending && !session.dateConfirmed}>data provvisoria</Pending>
                </li>
              ))}
            </ul>
            <p>Dopo l’iscrizione ricevi un’email di conferma, poi un promemoria il giorno prima e uno un’ora prima della diretta.</p>
            <p className={styles.small}>
              Dopo le anteprime presenteremo a chi lo desidera un corso di approfondimento di {oczConfig.course.durationMinutes} minuti. Partecipare all’anteprima non comporta alcun impegno.
            </p>
          </div>
          <OczSignupForm
            mode={mode}
            sessions={openSessions.map((session) => ({ id: session.id, label: `${session.name} · ${sessionDateLabel(session)}, ${sessionTimeLabel(session)}` }))}
          />
        </Container>
      </section>

      <section className={styles.section} aria-labelledby="ocz-faq">
        <Container className={styles.narrow}>
          <p className={styles.kicker}>Domande frequenti</p>
          <h2 id="ocz-faq">Prima di iscriverti</h2>
          <div className={styles.faq}>
            {faqs.map((item) => (
              <details key={item.q}>
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </Container>
      </section>

      <section className={`${styles.section} ${styles.sectionAlt}`} aria-labelledby="ocz-privacy">
        <Container className={styles.narrow}>
          <h2 id="ocz-privacy" className={styles.privacyTitle}>I tuoi dati</h2>
          <p>
            Usiamo nome, email e data scelta solo per gestire l’iscrizione e inviarti conferma e promemoria. Le informazioni sul corso arrivano solo se le chiedi con la casella facoltativa, e puoi revocarle quando vuoi.
            {" "}Tutti i dettagli sono nell’<Link href={oczConfig.privacy.path}>informativa privacy di {oczConfig.projectName}</Link>.
          </p>
          <Pending show={showPending && oczConfig.privacy.status !== "approvata"}>informativa in bozza, da validare</Pending>
        </Container>
      </section>
    </main>
  );
}
