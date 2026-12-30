"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";

import { oczPath } from "@/config/ocz";

import styles from "../page.module.css";

type Link_ = { email: string; session: string; token: string };

// The link arrives in the confirmation email with its data in the URL fragment,
// so email and token never reach server logs or analytics page views.
function readFragment(): Link_ | null {
  const params = new URLSearchParams(window.location.hash.slice(1));
  const email = params.get("e") ?? "";
  const session = params.get("s") ?? "";
  const token = params.get("t") ?? "";
  return email && session && /^[A-Za-z0-9_-]{43}$/.test(token) ? { email, session, token } : null;
}

export function OczCancelForm({ sessions }: { sessions: { id: string; name: string }[] }) {
  const [link, setLink] = useState<Link_ | null | undefined>(undefined);
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [simulated, setSimulated] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the fragment exists only in the browser
    setLink(readFragment());
  }, []);

  if (link === undefined) return <p>Verifica del link in corso…</p>;
  if (link === null) {
    return (
      <p>
        Il link non è valido o è incompleto. Usa il link presente nell’email di conferma, oppure scrivi a
        info@morenofunari.it e annulliamo noi l’iscrizione.
      </p>
    );
  }
  const current = link;
  const sessionName = sessions.find((session) => session.id === current.session)?.name.toLowerCase() ?? "anteprima";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "sending") return;
    setState("sending");
    const revokeCourse = new FormData(event.currentTarget).get("revokeCourse") === "1";
    try {
      const response = await fetch("/api/ocz-cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...current, revokeCourse }),
      });
      const result = (await response.json().catch(() => null)) as { success?: boolean; simulated?: boolean } | null;
      if (!response.ok || result?.success !== true) throw new Error("cancel failed");
      setSimulated(result.simulated === true);
      setState("done");
      window.history.replaceState(null, "", window.location.pathname);
    } catch {
      setState("error");
    }
  }

  if (state === "done") {
    return (
      <div role="status">
        {simulated ? <p className={styles.simulated}>Annullamento simulato: nessun dato è stato modificato.</p> : null}
        <p>Fatto: la tua iscrizione alla {sessionName} è annullata e non riceverai più promemoria.</p>
        <p>Se cambi idea puoi iscriverti di nuovo dalla <Link href={oczPath}>pagina dell’anteprima</Link>.</p>
      </div>
    );
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <p>Stai annullando l’iscrizione alla <strong>{sessionName}</strong>. Non riceverai più conferme né promemoria per questa diretta.</p>
      <div className={styles.consentField}>
        <input id="ocz-revoke" name="revokeCourse" type="checkbox" value="1" />
        <label htmlFor="ocz-revoke">
          Revoca anche il consenso a ricevere informazioni sul corso di approfondimento, se l’avevo dato.
        </label>
      </div>
      <p className={styles.small}>Le altre tue iscrizioni e preferenze presso Moreno Funari non cambiano.</p>
      <button className={styles.submitButton} disabled={state === "sending"} type="submit">
        {state === "sending" ? "Annullamento in corso…" : "Annulla l’iscrizione"}
      </button>
      {state === "error" ? (
        <p className={styles.formError} role="alert">Non è stato possibile annullare. Riprova o scrivi a info@morenofunari.it.</p>
      ) : null}
    </form>
  );
}
