import Link from "next/link";

import { AnalyticsPreferencesButton } from "@/components/analytics/analytics-preferences-button";
import { TrackedYouTubeLink } from "@/components/analytics/tracked-youtube-link";
import { Container } from "@/components/ui/container";
import { siteConfig } from "@/config/site";

import styles from "./site-footer.module.css";

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className={styles.footer}>
      <Container size="wide">
        <div className={styles.inner}>
          <div className={styles.identity}>
            <p className={styles.signature}>Moreno Funari | Mental Coach</p>
            <p className={styles.tagline}>
              Chiarezza, non motivazione. Un passo possibile alla volta.
            </p>
          </div>

          <div className={styles.columns}>
            <nav aria-labelledby="footer-navigation-title">
              <h2 className={styles.columnTitle} id="footer-navigation-title">
                Navigazione
              </h2>
              <ul className={styles.list}>
                {siteConfig.footerNavigation.map((item) => (
                  <li key={item.href}>
                    <Link className={styles.link} href={item.href}>
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <section aria-labelledby="footer-resources-title">
              <h2 className={styles.columnTitle} id="footer-resources-title">
                Risorse
              </h2>
              <ul className={styles.list}>
                <li>
                  <Link className={styles.link} href="/passo">
                    Guida gratuita (PASSO)
                  </Link>
                </li>
                <li>
                  <a className={styles.link} href={siteConfig.appUrl}>
                    Un Passo Possibile AI
                  </a>
                </li>
                <li>
                  <a
                    className={styles.link}
                    href={`mailto:${siteConfig.email}`}
                  >
                    {siteConfig.email}
                  </a>
                </li>
              </ul>
            </section>

            <section aria-labelledby="footer-social-title">
              <h2 className={styles.columnTitle} id="footer-social-title">
                Seguimi
              </h2>
              <ul className={styles.list}>
                {siteConfig.socialLinks.map((item) => (
                  <li key={item.href}>
                    {item.label === "YouTube" ? (
                      <TrackedYouTubeLink
                        className={`${styles.link} ${styles.socialIconLink}`}
                        placement="footer"
                        aria-label={`${item.ariaLabel}, si apre in una nuova scheda`}
                      >
                        <svg aria-hidden="true" focusable="false" width="18" height="18" viewBox="0 0 24 24" fill="none">
                          <rect x="2" y="5" width="20" height="14" rx="4" stroke="currentColor" strokeWidth="2" />
                          <path d="M10 9v6l5-3z" fill="currentColor" />
                        </svg>
                        {item.label}
                      </TrackedYouTubeLink>
                    ) : (
                      <a
                        aria-label={`${item.ariaLabel}, si apre in una nuova scheda`}
                        className={styles.link}
                        href={item.href}
                        rel="noopener noreferrer"
                        target="_blank"
                      >
                        {item.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>

        <div className={styles.legal}>
          <p>© {year} Moreno Funari. Tutti i diritti riservati.</p>
          <p>P.IVA {siteConfig.vatNumber}</p>
          <nav aria-label="Link legali e preferenze">
            <ul className={styles.legalLinks}>
              {siteConfig.legalNavigation.map((item) => (
                <li key={item.href}>
                  <Link className={styles.legalLink} href={item.href}>
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <AnalyticsPreferencesButton />
              </li>
            </ul>
          </nav>
        </div>
      </Container>
    </footer>
  );
}
