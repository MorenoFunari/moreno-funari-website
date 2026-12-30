import Image from "next/image";

import { Container } from "@/components/ui/container";
import { oczConfig } from "@/config/ocz";

import styles from "./page.module.css";

export function Pending({ show, children = "da confermare" }: { show: boolean; children?: string }) {
  return show ? <span className={styles.pending}>{children}</span> : null;
}

/**
 * «Moreno Funari × AleSeven». The MF logo is the site's own file. The AleSeven
 * logo is not used until Alessio authorizes it and sends a good-quality file:
 * until then a wordmark placeholder in AleSeven's colors stands in for it.
 */
export function CoBrandBar({ showPending }: { showPending: boolean }) {
  return (
    <div className={styles.coBrand}>
      <Container className={styles.coBrandInner}>
        <span className={styles.coBrandProject}>{oczConfig.projectName}</span>
        <span className={styles.coBrandMarks}>
          <Image alt="Moreno Funari Mental Coach" height={40} src="/images/brand/logo-mf-horizontal.png" width={120} />
          <span className={styles.coBrandTimes} aria-hidden="true">×</span>
          <span className={styles.aleMark} data-placeholder={!oczConfig.aleSevenLogoAuthorized || undefined}>
            <span className={styles.aleDot} aria-hidden="true" />
            AleSeven
          </span>
          <Pending show={showPending && !oczConfig.aleSevenLogoAuthorized}>logo AleSeven da ricevere</Pending>
        </span>
      </Container>
    </div>
  );
}
