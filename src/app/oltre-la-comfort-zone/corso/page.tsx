import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { JsonLd } from "@/components/seo/json-ld";
import { Container } from "@/components/ui/container";
import { oczConfig, oczPath, oczVisible } from "@/config/ocz";
import { signupMode } from "@/lib/ocz/core";
import { oczCourseJsonLd } from "@/lib/ocz/structured-data";
import { oczPageMetadata } from "@/lib/ocz/metadata";

import Image from "next/image";

import { CoBrandBar, HostCards, Pending, PhotoCredit } from "../co-brand";
import styles from "../page.module.css";
import { CourseInterestForm } from "./course-interest-form";

export const metadata: Metadata = oczPageMetadata({
  imageAlt: "Oltre la Comfort Zone · il corso: dalla mappa al primo passo",
  title: `Il corso · ${oczConfig.projectName} · Moreno Funari × AleSeven`,
  description: `Il corso di Moreno Funari e AleSeven: ${oczConfig.course.durationMinutes} minuti, insieme, per passare dalla mappa delle cinque aree a un primo passo concreto. Lasciaci la tua email: ti avvisiamo quando aprono le iscrizioni.`,
  path: oczConfig.course.path,
  absoluteTitle: true,
  noIndex: !oczConfig.published,
});

const steps = [
  { title: "Riprendi la tua mappa", copy: "Si riparte dalle cinque aree e dai voti che ti sei dato, con più tempo per guardarli." },
  { title: "Scegli l’area da muovere", copy: "Una sola, quella che oggi ha più senso per te. Non quella che dovresti scegliere." },
  { title: "Disegni il primo passo", copy: "Piccolo, concreto, verificabile. Abbastanza scomodo da farti muovere, abbastanza sostenibile da ripeterlo." },
];

const audience = [
  "hai partecipato all’anteprima e vuoi andare oltre la fotografia",
  "stai ripartendo nel lavoro o hai chiuso un capitolo",
  "preferisci un passo chiaro a un cambiamento a tutti i costi",
];

export default function OczCoursePage() {
  if (!oczVisible()) notFound();
  const showPending = process.env.VERCEL_ENV !== "production";
  return (
    <main className={styles.page} id="main-content">
      <JsonLd data={oczCourseJsonLd()} />
      <CoBrandBar showPending={showPending} />
      <section className={`${styles.courseHero} ${styles.photoHero}`} aria-labelledby="ocz-course-title">
        <div className={styles.heroImage}>
          <Image alt={oczConfig.images.course.alt} fill priority sizes="100vw" src={oczConfig.images.course.src} />
        </div>
        <Container className={styles.heroInner}>
          <div className={styles.heroCopy}>
          <p className={styles.eyebrow}>{oczConfig.projectName} · il corso</p>
          <h1 id="ocz-course-title">Dalla mappa <span>al primo passo</span></h1>
          <p className={styles.lead}>
            Abbiamo pensato {oczConfig.course.durationMinutes} minuti, insieme, per trasformare quello che hai visto nell’anteprima in una scelta concreta. Ti accompagneremo dalla mappa al primo passo.
          </p>
          <ul className={styles.facts} aria-label="In breve">
            <li>{oczConfig.course.durationMinutes} minuti</li>
            {oczConfig.course.date ? <li>{oczConfig.course.date}</li> : null}
            {showPending && !oczConfig.course.date ? <li className={styles.factPending}>Data: da definire</li> : null}
            {showPending ? <li className={styles.factPending}>Prezzo: da definire, non pubblicato</li> : null}
          </ul>
          </div>
          <PhotoCredit className={styles.heroCredit} image={oczConfig.images.course} />
        </Container>
      </section>

      <section className={styles.section} aria-labelledby="ocz-course-what">
        <Container>
          <p className={styles.kicker}>Cosa si fa</p>
          <h2 id="ocz-course-what" className={styles.sectionTitle}>Tre momenti, un solo obiettivo: sapere da dove partire</h2>
          <ol className={styles.steps}>
            {steps.map((step, index) => (
              <li key={step.title}>
                <span className={styles.stepNumber}>{index + 1}</span>
                <h3>{step.title}</h3>
                <p>{step.copy}</p>
              </li>
            ))}
          </ol>
          <p className={styles.note}><Pending show={showPending && !oczConfig.course.programConfirmed}>programma e modalità da confermare</Pending></p>
          <p className={styles.limits}>Non è una terapia e non promettiamo risultati: è un lavoro pratico, che facciamo insieme, sulle tue scelte.</p>
        </Container>
      </section>

      <section className={`${styles.section} ${styles.sectionAlt}`} aria-labelledby="ocz-course-who">
        <Container className={styles.narrow}>
          <p className={styles.kicker}>Per chi è</p>
          <h2 id="ocz-course-who" className={styles.sectionTitle}>Fa per te se</h2>
          <ul className={styles.checkList}>
            {audience.map((item) => <li key={item}>{item}</li>)}
          </ul>
          <p className={styles.note}>
            Non hai ancora visto l’anteprima? <Link href={oczPath}>Parti da lì: è gratuita</Link>.
          </p>
        </Container>
      </section>

      <section className={styles.section} aria-labelledby="ocz-course-hosts">
        <Container>
          <p className={styles.kicker}>Chi ti accompagna</p>
          <h2 id="ocz-course-hosts" className={styles.sectionTitle}>Lo conduciamo insieme</h2>
          <HostCards showPending={showPending} />
        </Container>
      </section>

      <section className={`${styles.section} ${styles.signup}`} aria-labelledby="ocz-course-notify">
        <Container className={styles.signupGrid}>
          <div className={styles.signupCopy}>
            <p className={styles.kicker}>Lista d’attesa</p>
            <h2 id="ocz-course-notify" className={styles.sectionTitle}>Avvisami quando aprono le iscrizioni</h2>
            <p>Ti scriviamo quando date e modalità sono definite. Lasciare l’email non ti impegna a nulla.</p>
          </div>
          <CourseInterestForm mode={signupMode()} />
        </Container>
      </section>
    </main>
  );
}
