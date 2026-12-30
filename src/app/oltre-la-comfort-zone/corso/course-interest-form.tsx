"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";

import { oczConfig } from "@/config/ocz";
import { trackOcz } from "@/lib/ocz/track";

import styles from "../page.module.css";

type Mode = "simulated" | "live" | "closed";

export function CourseInterestForm({ mode }: { mode: Mode }) {
  const startedAtRef = useRef(0);
  const requestRef = useRef<{ id: string; payload: string } | null>(null);
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [simulated, setSimulated] = useState(false);

  useEffect(() => {
    startedAtRef.current = Date.now();
  }, []);

  if (mode === "closed") {
    return (
      <div className={styles.formNotice} role="status">
        <strong>La lista d’attesa non è ancora aperta.</strong>
      </div>
    );
  }

  if (state === "done") {
    return (
      <div className={styles.formNotice} role="status">
        {simulated ? <p className={styles.simulated}>Prova simulata: nessun dato è stato salvato.</p> : null}
        <strong>Fatto. Ti scriviamo quando aprono le iscrizioni.</strong>
        <p>Puoi revocare il consenso in qualsiasi momento scrivendo a info@morenofunari.it.</p>
      </div>
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "sending") return;
    setState("sending");
    const data = new FormData(event.currentTarget);
    const fields = {
      name: String(data.get("name") ?? ""),
      email: String(data.get("email") ?? ""),
      consent: data.get("consent") === "1" ? "1" : "",
      website: String(data.get("website") ?? ""),
    };
    const payload = JSON.stringify([fields.name, fields.email]);
    if (!requestRef.current || requestRef.current.payload !== payload) requestRef.current = { id: window.crypto.randomUUID(), payload };
    const params = new URLSearchParams(window.location.search);
    const utm = Object.fromEntries(["utm_source", "utm_medium", "utm_campaign", "utm_content"].flatMap((key) => (params.get(key) ? [[key, params.get(key)]] : [])));
    try {
      const response = await fetch("/api/ocz-course-interest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...fields, ...utm, requestId: requestRef.current.id, startedAt: startedAtRef.current }),
      });
      const result = (await response.json().catch(() => null)) as { success?: boolean; simulated?: boolean; test?: boolean } | null;
      if (!response.ok || result?.success !== true) throw new Error("course interest failed");
      if (!result.simulated && !result.test) trackOcz("courseInterest", { source: "corso" });
      setSimulated(result.simulated === true);
      setState("done");
    } catch {
      setState("error");
    }
  }

  const busy = state === "sending";
  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      {mode === "simulated" ? (
        <p className={styles.simulated} role="note">Modalità simulata: nessun dato viene salvato.</p>
      ) : null}
      <div className={styles.field}>
        <label htmlFor="ocz-course-name">Nome <span>facoltativo</span></label>
        <input autoComplete="given-name" disabled={busy} id="ocz-course-name" maxLength={100} name="name" type="text" />
      </div>
      <div className={styles.field}>
        <label htmlFor="ocz-course-email">Email</label>
        <input autoComplete="email" disabled={busy} id="ocz-course-email" maxLength={254} name="email" required type="email" />
      </div>
      <div className={styles.consentField}>
        <input disabled={busy} id="ocz-course-consent" name="consent" required type="checkbox" value="1" />
        <label htmlFor="ocz-course-consent">
          {oczConfig.privacy.courseInterestText}{" "}
          <Link href={oczConfig.privacy.path} target="_blank">Informativa privacy</Link>.
        </label>
      </div>
      <div aria-hidden="true" className={styles.honeypot}>
        <label htmlFor="ocz-course-website">Lascia vuoto</label>
        <input autoComplete="off" id="ocz-course-website" name="website" tabIndex={-1} type="text" />
      </div>
      <button className={styles.submitButton} disabled={busy} type="submit">
        {busy ? "Invio in corso…" : "Avvisami quando aprono le iscrizioni"}
      </button>
      {state === "error" ? (
        <p className={styles.formError} role="alert">Non è andata a buon fine. Riprova tra poco o scrivi a info@morenofunari.it.</p>
      ) : null}
    </form>
  );
}
