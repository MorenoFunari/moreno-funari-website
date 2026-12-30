import Image from "next/image";
import Link from "next/link";

import { AnalyticsPreferencesButton } from "@/components/analytics/analytics-preferences-button";
import { Container } from "@/components/ui/container";
import { oczConfig, oczPath, type OczHost, type OczImage } from "@/config/ocz";
import { siteConfig } from "@/config/site";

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
    <header className={styles.coBrand}>
      <Container className={styles.coBrandInner}>
        <Link className={styles.coBrandHome} href={oczPath} aria-label={`${oczConfig.projectName}, pagina principale`}>
          <BrandPair />
        </Link>
        <p className={styles.coBrandText}>
          <strong>{oczConfig.projectName}</strong>
          <span>Un progetto di Moreno Funari e Alessio Micheli · AleSeven</span>
          <Pending show={showPending && !oczConfig.aleSevenLogoAuthorized}>logo AleSeven ufficiale, uso da confermare con Alessio</Pending>
        </p>
      </Container>
    </header>
  );
}

/** OCZ footer: only the links of the path, its privacy and cancellation, plus the site's legal duties. */
export function OczFooter() {
  const year = new Date().getFullYear();
  const links = [
    { href: oczPath, label: "Anteprima gratuita" },
    { href: oczConfig.course.path, label: "Il corso" },
    { href: oczConfig.privacy.path, label: "Privacy delle anteprime" },
    { href: `${oczPath}/annulla`, label: "Annulla l’iscrizione" },
  ];
  return (
    <footer className={styles.oczFooter}>
      <Container className={styles.oczFooterInner}>
        <p className={styles.oczFooterName}>
          <strong>{oczConfig.projectName}</strong>
          <span>Un progetto di Moreno Funari e Alessio Micheli · AleSeven</span>
        </p>
        <nav aria-label={`Percorso ${oczConfig.projectName}`}>
          <ul className={styles.oczFooterLinks}>
            {links.map((link) => (
              <li key={link.href}>
                <Link href={link.href}>{link.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className={styles.oczFooterLegal}>
          <p>© {year} Moreno Funari · P.IVA {siteConfig.vatNumber}</p>
          <ul>
            {siteConfig.legalNavigation.map((item) => (
              <li key={item.href}>
                <Link href={item.href}>{item.label}</Link>
              </li>
            ))}
            <li>
              <AnalyticsPreferencesButton className={styles.oczFooterButton} />
            </li>
          </ul>
        </div>
      </Container>
    </footer>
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
