import Image from "next/image";

import { TrackedYouTubeLink } from "@/components/analytics/tracked-youtube-link";
import { Container } from "@/components/ui/container";
import { Eyebrow } from "@/components/ui/eyebrow";
import { youtubeInterview } from "@/config/site";
import { transparencyItems } from "@/config/about";

import styles from "./transparency-section.module.css";

export function TransparencySection() {
  return (
    <Container
      as="section"
      aria-labelledby="transparency-title"
      className={styles.section}
    >
      <div className={styles.panel}>
        <div className={styles.intro}>
          <Eyebrow>Con trasparenza</Eyebrow>
          <h2 className={styles.title} id="transparency-title">
            Cosa non prometto.
          </h2>
          <p className={styles.text}>
            Non prometto di eliminare paura, dubbi o difficoltà. Non sarebbe
            realistico e non sarebbe rispettoso della persona.
          </p>
        </div>
        <ul className={styles.list}>
          {transparencyItems.map((item) => (
            <li className={styles.item} key={item}>
              {item}
            </li>
          ))}
        </ul>
        <p className={styles.closing}>
          Posso offrire ascolto, domande, strumenti e uno spazio concreto in cui
          lavorare su ciò che dipende da te.
        </p>
        <TrackedYouTubeLink className={styles.interview} placement="about">
          <Image
            src="/images/moreno/intervista-youtube.jpg"
            width={480}
            height={360}
            alt=""
            loading="lazy"
            sizes="(max-width: 560px) 85vw, 22rem"
            className={styles.interviewImage}
          />
          <span>
            <span className={styles.interviewTitle}>{youtubeInterview.title}</span>
            <span className={styles.interviewHint}>Guarda su YouTube · si apre in una nuova scheda</span>
          </span>
        </TrackedYouTubeLink>
      </div>
    </Container>
  );
}
