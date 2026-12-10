import Link from "next/link";

import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { coachingFaqs } from "@/config/coaching";

import styles from "./coaching-faq-section.module.css";

export function CoachingFaqSection() {
  return (
    <Container
      as="section"
      aria-labelledby="coaching-faq-title"
      className={styles.section}
    >
      <SectionHeading
        eyebrow="Domande frequenti"
        id="coaching-faq-title"
        title="Dubbi che è normale avere prima di iniziare."
      />
      <div className={styles.list}>
        {coachingFaqs.map((faq) => {
          const label = "primo incontro conoscitivo";
          const [before, after] = faq.answer.split(label);

          return (
            <details className={styles.item} key={faq.question}>
              <summary className={styles.summary}>{faq.question}</summary>
              <p className={styles.answer}>
                {faq.question === "Posso iniziare con un solo confronto?" && after !== undefined ? (
                  <>{before}<Link href="/blog/primo-incontro-mental-coach">{label}</Link>{after}</>
                ) : faq.answer}
              </p>
            </details>
          );
        })}
      </div>
    </Container>
  );
}
