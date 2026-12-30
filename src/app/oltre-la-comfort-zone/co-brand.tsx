import Image from "next/image";

import { Container } from "@/components/ui/container";
import { oczConfig, type OczHost, type OczImage } from "@/config/ocz";

import styles from "./page.module.css";

export function Pending({ show, children = "da confermare" }: { show: boolean; children?: string }) {
  return show ? <span className={styles.pending}>{children}</span> : null;
}

const showProduction = process.env.VERCEL_ENV === "production";

/** AleSeven's official logo appears in production only after Alessio's written confirmation. */
function aleSevenLogoVisible() {
  return oczConfig.aleSevenLogoAuthorized || !showProduction;
}

/** Two official marks on identical tiles: same size, same weight. */
export function BrandPair({ size = "medium" }: { size?: "medium" | "small" }) {
  const { mf, aleSeven } = oczConfig.logos;
  return (
    <span className={`${styles.brandPair} ${size === "small" ? styles.brandPairSmall : ""}`}>
      <span className={styles.brandTile}>
        <Image alt={mf.alt} data-logo="mf" height={mf.height} sizes="120px" src={mf.src} width={mf.width} />
      </span>
      <span className={styles.brandTimes} aria-hidden="true">×</span>
      <span className={styles.brandTile}>
        {aleSevenLogoVisible() ? (
          <Image alt={aleSeven.alt} height={aleSeven.height} sizes="120px" src={aleSeven.src} width={aleSeven.width} />
        ) : (
          <span className={styles.brandWord}>AleSeven</span>
        )}
      </span>
    </span>
  );
}

export function CoBrandBar({ showPending }: { showPending: boolean }) {
  return (
    <div className={styles.coBrand}>
      <Container className={styles.coBrandInner}>
        <BrandPair />
        <p className={styles.coBrandText}>
          <strong>{oczConfig.projectName}</strong>
          <span>Un progetto di Moreno Funari e Alessio Micheli · AleSeven</span>
          <Pending show={showPending && !oczConfig.aleSevenLogoAuthorized}>logo AleSeven ufficiale, uso da confermare con Alessio</Pending>
        </p>
      </Container>
    </div>
  );
}

/** Same frame, same size for both hosts; an empty frame until a real authorized photo exists. */
export function HostCards({ showPending }: { showPending: boolean }) {
  return (
    <div className={styles.hosts}>
      {(oczConfig.hosts as readonly OczHost[]).map((host) => (
        <article className={styles.host} key={host.name}>
          <div className={styles.hostPhoto}>
            {host.photo ? (
              <Image alt={host.name} fill sizes="(max-width: 700px) 90vw, 360px" src={host.photo} />
            ) : (
              <div className={styles.hostPhotoEmpty}>
                <span>Foto di {host.name.split(" ")[0]}</span>
                {showPending ? <small>{oczConfig.hostPhotoSpec}</small> : null}
              </div>
            )}
          </div>
          <div className={styles.hostBody}>
            <p className={styles.hostBrand}>{host.brand}</p>
            <h3>{host.displayName}</h3>
            <p className={styles.role}>{host.role}</p>
            <p>{host.bio} <Pending show={showPending && !host.confirmed}>da confermare</Pending></p>
          </div>
        </article>
      ))}
    </div>
  );
}

export function PhotoCredit({ image, className }: { image: OczImage; className?: string }) {
  return (
    <p className={`${styles.photoCredit} ${className ?? ""}`}>
      <a href={image.source} rel="noopener noreferrer" target="_blank">{image.credit}</a>, licenza{" "}
      <a href={image.licenseUrl} rel="license noopener noreferrer" target="_blank">{image.license}</a>, via Wikimedia Commons
    </p>
  );
}
