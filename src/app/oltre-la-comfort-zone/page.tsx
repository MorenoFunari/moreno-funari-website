import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { JsonLd } from "@/components/seo/json-ld";
import { Container } from "@/components/ui/container";
import {
  oczConfig, oczPath, oczPublicationBlockers, oczVisible, sessionDateLabel, sessionDaysLabel, sessionOpen, sessionTimeLabel,
  type OczSession,
} from "@/config/ocz";
import { signupMode } from "@/lib/ocz/core";
import { oczPageMetadata } from "@/lib/ocz/metadata";
import { oczEventsJsonLd } from "@/lib/ocz/structured-data";

import { CoBrandBar, HostCards, Pending, PhotoCredit } from "./co-brand";
import { OczSignupForm } from "./ocz-signup-form";
import styles from "./page.module.css";

// Dates close 10 minutes before the start: refresh the static page regularly.
export const revalidate = 300;

const isProduction = process.env.VERCEL_ENV === "production";
const sessions = oczConfig.sessions as readonly OczSession[];

export const metadata: Metadata = oczPageMetadata({
  imageAlt: "Scomodo il giusto · anteprima gratuita in diretta su YouTube · Moreno Funari × AleSeven",
  title: `${oczConfig.previewTitle}: anteprima gratuita in diretta su YouTube · Moreno Funari × AleSeven`,
  description:
    "Sai che qualcosa deve cambiare ma non sai da dove partire? Moreno Funari e AleSeven ti aspettano in diretta su YouTube: 40 minuti, gratis, per fare il punto su cinque aree della tua vita.",
  path: oczPath,
  absoluteTitle: true,
  noIndex: !oczConfig.published,
});

const recognition = [
  "Il lavoro non è più quello di prima. E tu nemmeno.",
  "Hai chiuso un capitolo e il prossimo è ancora bianco.",
  "Rimandi una scelta da mesi, aspettando di avere le idee chiare.",
];

const takeaways = [
  { title: "Fotografi dove sei oggi", copy: "Cinque aree, un voto di soddisfazione ciascuna, cinque minuti, solo per te." },
  { title: "Vedi dove pende la bilancia", copy: "Le aree che ti sostengono e quelle che ti pesano, una accanto all’altra." },
  { title: "Scegli da dove partire", copy: "Un’area, un passo, non dieci." },
];

const faqs: { q: string; a: string; link?: { href: string; label: string } }[] = [
  { q: "Chi organizza le anteprime?", a: "Le abbiamo pensate e le conduciamo insieme: Alessio Micheli (AleSeven) e Moreno Funari." },
  { q: "Quanto costa?", a: "Niente. L’anteprima è gratuita." },
  { q: "Dove si svolge?", a: "In diretta su YouTube. Ti mandiamo il link via email, con la conferma e con i promemoria." },
  { q: "Le due serate sono diverse?", a: "No, il contenuto è lo stesso: scegli quella più comoda." },
  { q: "Cosa devo preparare?", a: "Un foglio, una penna e 40 minuti in cui nessuno ti interrompe." },
  { q: "Le mie risposte all’esercizio vengono raccolte?", a: "No. L’autovalutazione la fai sul tuo foglio e resta a te. Non è un test e nessuno la valuta." },
  {
    q: "Ci sarà la registrazione?",
    a: oczConfig.recordingAvailable === null ? "Da confermare." : oczConfig.recordingAvailable ? "Sì, te la mandiamo via email dopo la diretta." : "No, l’anteprima è solo in diretta.",
  },
  { q: "Posso cambiare data?", a: "Sì. Iscriviti di nuovo con la stessa email e scegli l’altra serata: la nuova scelta sostituisce la precedente." },
  { q: "Come annullo l’iscrizione?", a: "Dal link nell’email di conferma." },
  {
    q: "C’è un seguito dopo l’anteprima?",
    a: `Per chi vuole andare più a fondo stiamo preparando insieme un corso di ${oczConfig.course.durationMinutes} minuti. Partecipare all’anteprima non ti impegna a nulla, e ti scriviamo del corso solo se ce lo chiedi.`,
    link: { href: oczConfig.course.path, label: "Scopri il corso" },
  },
  { q: "Riceverò email commerciali?", a: "Solo se spunti la casella facoltativa sul corso. Altrimenti ricevi soltanto conferma e promemoria." },
];

/** Decorative «map»: five satisfaction bars, no real data. */
const mapBars = [72, 38, 84, 55, 46];

export default function OczPage() {
  if (!oczVisible()) notFound();
  const showPending = !isProduction;
  const blockers = showPending ? oczPublicationBlockers() : [];
  const openSessions = sessions.filter((session) => sessionOpen(session));
  const mode = signupMode();
  const hero = oczConfig.images.hero;

  return (
    <main className={styles.page} id="main-content">
      <JsonLd data={oczEventsJsonLd()} />
      {showPending ? (
        <div className={styles.previewBar} role="note">
          <Container>
            <strong>Anteprima di lavoro, non pubblicata.</strong> Le parti segnate «da confermare» sono provvisorie.
            {mode === "simulated" ? " Il modulo è simulato: nessun dato viene salvato o inviato." : null}
            {blockers.length ? (
              <details>
                <summary>In attesa: {blockers.length} elementi</summary>
                {blockers.join(" · ")}.
              </details>
            ) : null}
          </Container>
        </div>
      ) : null}

      <CoBrandBar showPending={showPending} />

      <section className={styles.hero} aria-labelledby="ocz-title">
        <div className={styles.heroImage}>
          <Image alt={hero.alt} fill priority sizes="100vw" src={hero.src} />
        </div>
        <Container className={styles.heroGrid}>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>Anteprima gratuita · In diretta su YouTube</p>
            <h1 id="ocz-title">
              Scomodo <span>il giusto</span>
            </h1>
            <p className={styles.lead}>
              Sai che qualcosa deve cambiare. Non sai da dove partire. In 40 minuti fai il punto su cinque aree della tua vita e scegli la prima da muovere.
            </p>
            <a className={styles.heroCta} href="#iscrizione">Prenota il tuo posto gratis</a>
            <p className={styles.heroMeta}>Due serate, scegli tu · 40 minuti · Porta un foglio e una penna</p>
          </div>
          <div className={styles.mapCard} aria-hidden="true">
            <span className={styles.mapTitle}>La tua mappa</span>
            {mapBars.map((value, index) => (
              <span className={styles.mapRow} key={index}>
                <span className={styles.mapLabel}>{index + 1}</span>
                <span className={styles.mapTrack}><span style={{ width: `${value}%` }} /></span>
              </span>
            ))}
          </div>
        </Container>
        <Container>
          <PhotoCredit className={styles.heroCredit} image={hero} />
        </Container>
      </section>

      <section className={styles.section} aria-labelledby="ocz-recognition">
        <Container>
          <h2 id="ocz-recognition" className={styles.sectionTitle}>Ti riconosci?</h2>
          <ul className={styles.recognition}>
            {recognition.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </Container>
      </section>

      <section className={styles.highlight} aria-label="In evidenza">
        <Container>
          <blockquote>
            <p>La comfort zone non è sempre comoda. <span>A volte è solo familiare.</span></p>
          </blockquote>
        </Container>
      </section>

      <section className={`${styles.section} ${styles.why}`} aria-labelledby="ocz-why">
        <Container className={styles.whyGrid}>
          <div>
            <p className={styles.kicker}>Perché l’abbiamo pensato</p>
            <h2 id="ocz-why" className={styles.sectionTitle}>Due strade diverse, la stessa domanda: da dove si riparte?</h2>
          </div>
          <div className={styles.whyCopy}>
            <p>
              Abbiamo pensato <em>{oczConfig.projectName}</em> per chi sente che qualcosa deve cambiare ma non vuole buttare all’aria tutto.
            </p>
            <p>
              Ognuno di noi incontra ogni giorno questa domanda: nel mental coaching, tra blocchi e decisioni rimandate; nella consulenza, accanto a chi deve rimettere in piedi un lavoro o un’attività.
            </p>
            <p>
              Insieme ti accompagneremo per 40 minuti a guardare la tua situazione con calma, e a scegliere da dove cominciare.
            </p>
          </div>
        </Container>
      </section>

      <section className={`${styles.section} ${styles.sectionAlt}`} aria-labelledby="ocz-takeaway">
        <Container>
          <p className={styles.kicker}>Cosa porti a casa</p>
          <h2 id="ocz-takeaway" className={styles.sectionTitle}>Una mappa, non un discorso motivazionale</h2>
          <ol className={styles.steps}>
            {takeaways.map((step, index) => (
              <li key={step.title}>
                <span className={styles.stepNumber}>{index + 1}</span>
                <h3>{step.title}</h3>
                <p>{step.copy}</p>
              </li>
            ))}
          </ol>
          {showPending && !oczConfig.exercise.areasConfirmed ? (
            <p className={styles.note}><Pending show>nomi delle cinque aree da confermare</Pending></p>
          ) : null}
          <p className={styles.limits}>
            È un’autovalutazione personale, non un test né una terapia, e non promettiamo risultati: ti lasciamo uno strumento per guardare meglio la tua situazione e decidere tu il prossimo passo.
          </p>
        </Container>
      </section>

      <section className={styles.section} aria-labelledby="ocz-hosts">
        <Container>
          <p className={styles.kicker}>Chi siamo</p>
          <h2 id="ocz-hosts" className={styles.sectionTitle}>Ti aspettiamo in due, alla pari</h2>
          <HostCards showPending={showPending} />
        </Container>
      </section>

      <section className={`${styles.section} ${styles.signup}`} id="iscrizione" aria-labelledby="ocz-signup">
        <Container className={styles.signupGrid}>
          <div className={styles.signupCopy}>
            <p className={styles.kicker}>Iscrizione gratuita</p>
            <p className={styles.closing}>
              Non devi avere già un piano. Devi solo avere 40 minuti e un po’ di onestà con te stesso.
            </p>
            <h2 id="ocz-signup" className={styles.sectionTitle}>Ci vediamo {sessionDaysLabel()}?</h2>
            <ul className={styles.dates}>
              {sessions.map((session) => (
                <li key={session.id}>
                  <strong>{sessionDateLabel(session)}</strong>
                  <span>{sessionTimeLabel(session)} · {session.durationMinutes} minuti</span>
                  <Pending show={showPending && !session.dateConfirmed}>data da confermare</Pending>
                </li>
              ))}
            </ul>
            <p className={styles.small}>Dopo l’iscrizione ti mandiamo la conferma con il link alla diretta, poi un promemoria il giorno prima e uno un’ora prima.</p>
          </div>
          <OczSignupForm
            mode={mode}
            sessions={openSessions.map((session) => ({ id: session.id, label: sessionDateLabel(session), detail: sessionTimeLabel(session) }))}
          />
        </Container>
      </section>

      <section className={styles.section} aria-labelledby="ocz-faq">
        <Container className={styles.narrow}>
          <p className={styles.kicker}>Domande frequenti</p>
          <h2 id="ocz-faq" className={styles.sectionTitle}>Prima di iscriverti</h2>
          <div className={styles.faq}>
            {faqs.map((item) => (
              <details key={item.q}>
                <summary>{item.q}</summary>
                <p>
                  {item.a}
                  {item.link ? <> <Link href={item.link.href}>{item.link.label}</Link></> : null}
                </p>
              </details>
            ))}
          </div>
        </Container>
      </section>

      <section className={`${styles.section} ${styles.sectionAlt}`} aria-labelledby="ocz-privacy">
        <Container className={styles.narrow}>
          <h2 id="ocz-privacy" className={styles.privacyTitle}>I tuoi dati</h2>
          <p>
            Usiamo nome, email e serata scelta solo per gestire l’iscrizione e mandarti conferma e promemoria. Ti scriviamo del corso solo se ce lo chiedi con la casella facoltativa, e puoi revocare il consenso quando vuoi.
            {" "}Tutti i dettagli sono nell’<Link href={oczConfig.privacy.path}>informativa privacy di {oczConfig.projectName}</Link>.
          </p>
          <Pending show={showPending && oczConfig.privacy.status !== "approvata"}>informativa da verificare con il consulente</Pending>
        </Container>
      </section>
    </main>
  );
}
