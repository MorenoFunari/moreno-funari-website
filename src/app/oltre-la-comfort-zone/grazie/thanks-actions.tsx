"use client";

import { trackOcz } from "@/lib/ocz/track";

import styles from "../page.module.css";

type Props = { sessionId: string | null; icsUrl: string | null; googleUrl: string | null; whatsappUrl: string };

export function ThanksActions({ sessionId, icsUrl, googleUrl, whatsappUrl }: Props) {
  const session = sessionId ?? "none";
  return (
    <div className={styles.actions}>
      {icsUrl && googleUrl ? (
        <div className={styles.actionGroup}>
          <h2>Aggiungi al calendario</h2>
          <div className={styles.actionButtons}>
            <a className={styles.actionPrimary} download href={icsUrl} onClick={() => trackOcz("addToCalendar", { method: "ics", ocz_session: session })}>
              Apple, Outlook e altri (.ics)
            </a>
            <a className={styles.actionSecondary} href={googleUrl} onClick={() => trackOcz("addToCalendar", { method: "google", ocz_session: session })} rel="noopener noreferrer" target="_blank">
              Google Calendar
            </a>
          </div>
        </div>
      ) : null}
      <div className={styles.actionGroup}>
        <h2>Invita un amico</h2>
        <p>C’è qualcuno a cui farebbe bene fare il punto con te? Ti abbiamo preparato l’invito già scritto.</p>
        <a className={styles.whatsapp} href={whatsappUrl} onClick={() => trackOcz("whatsappShare", { ocz_session: session })} rel="noopener noreferrer" target="_blank">
          Invita su WhatsApp
        </a>
      </div>
    </div>
  );
}
