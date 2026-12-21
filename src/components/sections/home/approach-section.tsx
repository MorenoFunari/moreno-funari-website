import Link from "next/link";

import { ButtonLink } from "@/components/ui/button-link";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { approachSteps } from "@/config/home";

import styles from "./approach-section.module.css";

export function ApproachSection() {
  return (
    <section className={styles.band} aria-labelledby="approach-title">
      <Container className={styles.inner}>
        <div className={styles.intro}>
          <SectionHeading
            className={styles.heading}
            eyebrow="Il mio approccio"
            id="approach-title"
            title="Non si tratta di dirti cosa fare."
            description="Chiarezza, non motivazione. Non serve capire tutto prima di muoverti: un passo ragionato può diventare un modo per capire. La chiarezza arriva mentre cammini."
          />

          <p>
            Se vuoi capire meglio il ruolo e i suoi confini, puoi leggere{" "}
            <Link href="/coaching/cosa-fa-un-mental-coach">
              cosa fa un mental coach
            </Link>.
          </p>

          <p>
            Se cerchi un riferimento nella zona, puoi approfondire come si svolge
            il{" "}
            <Link href="/coaching/mental-coach-frascati">
              mental coaching a Frascati e nei Castelli Romani
            </Link>, anche online.
          </p>

          <ButtonLink href="/coaching" variant="secondary">
            Scopri come lavoro
          </ButtonLink>
        </div>

        <ol className={styles.steps}>
          {approachSteps.map((step, index) => (
            <li className={styles.step} key={step}>
              <span className={styles.number}>{index + 1}</span>
              <p>{step}</p>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
