import type { ReactNode } from "react";

import { oczPath, oczVisible } from "@/config/ocz";

import { SiteChromeGate } from "./site-chrome-gate";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";
import styles from "./site-shell.module.css";

type SiteShellProps = {
  children: ReactNode;
};

export function SiteShell({ children }: SiteShellProps) {
  // OCZ pages carry their own co-branded header and footer, only while they exist.
  const ownChrome = oczVisible() ? [oczPath] : [];
  return (
    <div className={styles.shell}>
      <a className="skip-link" href="#main-content">
        Salta al contenuto
      </a>
      <SiteChromeGate hiddenOn={ownChrome}>
        <SiteHeader />
      </SiteChromeGate>
      {children}
      <SiteChromeGate hiddenOn={ownChrome}>
        <SiteFooter />
      </SiteChromeGate>
    </div>
  );
}
