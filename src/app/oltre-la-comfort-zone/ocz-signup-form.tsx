"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { oczConfig } from "@/config/ocz";
import { trackOcz } from "@/lib/ocz/track";

import styles from "./page.module.css";

type Mode = "simulated" | "live" | "closed";
type SessionOption = { id: string; label: string; detail: string };
type SignupResponse = {
  success?: boolean;
  simulated?: boolean;
  test?: boolean;
  session?: string;
  alreadyRegistered?: boolean;
  dateChanged?: boolean;
  error?: string;
  code?: string;
};

const ackLink = `informativa privacy di ${oczConfig.projectName}`;
const [ackBefore, ackAfter = ""] = oczConfig.privacy.acknowledgementText.includes(ackLink)
  ? oczConfig.privacy.acknowledgementText.split(ackLink)
  : [`${oczConfig.privacy.acknowledgementText} `, ""];
const utmKeys = ["utm_source", "utm_medium", "utm_campaign", "utm_content"] as const;

export function OczSignupForm({ mode, sessions }: { mode: Mode; sessions: SessionOption[] }) {
  const router = useRouter();
  const submittingRef = useRef(false);
  const startedAtRef = useRef(0);
  const requestRef = useRef<{ id: string; payload: string } | null>(null);
  const [state, setState] = useState<"idle" | "submitting" | "error" | "closed">("idle");
  const [errorReference, setErrorReference] = useState("");

  useEffect(() => {
    startedAtRef.current = Date.now();
  }, []);

  if (mode === "closed" || sessions.length === 0) {
    return (
      <div className={styles.formNotice} role="status">
        <strong>Le iscrizioni non sono ancora aperte.</strong>
        <p>Torna su questa pagina nei prossimi giorni.</p>
      </div>
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    const form = event.currentTarget;
    const data = new FormData(form);
    setState("submitting");
    setErrorReference("");

    const fields = {
      name: String(data.get("name") ?? ""),
      email: String(data.get("email") ?? ""),
      session: String(data.get("session") ?? ""),
      privacy: data.get("privacy") === "1" ? "1" : "",
      course: data.get("course") === "1" ? "1" : "",
      website: String(data.get("website") ?? ""),
    };
    const payload = JSON.stringify([fields.name, fields.email, fields.session, fields.course]);
    if (!requestRef.current || requestRef.current.payload !== payload) {
      requestRef.current = { id: window.crypto.randomUUID(), payload };
    }
    const params = new URLSearchParams(window.location.search);
    const utm = Object.fromEntries(utmKeys.flatMap((key) => (params.get(key) ? [[key, params.get(key)]] : [])));

    try {
      const response = await fetch("/api/ocz-signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...fields, ...utm, requestId: requestRef.current.id, startedAt: startedAtRef.current }),
      });
      const result = (await response.json().catch(() => null)) as SignupResponse | null;
      if (!response.ok || result?.success !== true) {
        if (result?.error === "session_closed") {
          setState("closed");
          submittingRef.current = false;
          return;
        }
        if (result?.error && result.code && /^[a-z_]{1,40}$/.test(result.error + result.code)) {
          setErrorReference(`${result.error}/${result.code}`);
        }
        throw new Error("OCZ signup failed");
      }

      // Real signups only: never simulated runs or authorized test addresses.
      if (!result.simulated && !result.test) {
        trackOcz("signup", {
          ocz_session: result.session ?? fields.session,
          course_consent: fields.course === "1",
          date_changed: result.dateChanged === true,
        });
      }
      const next = new URLSearchParams({ data: result.session ?? fields.session });
      if (result.simulated) next.set("simulata", "1");
      if (result.dateChanged) next.set("cambio", "1");
      if (result.alreadyRegistered) next.set("gia", "1");
      form.reset();
      router.push(`/oltre-la-comfort-zone/grazie?${next.toString()}`);
    } catch {
      submittingRef.current = false;
      setState("error");
    }
  }

  const busy = state === "submitting";
  return (
    <form acceptCharset="UTF-8" className={styles.form} onSubmit={handleSubmit}>
      {mode === "simulated" ? (
        <p className={styles.simulated} role="note">
          Modalità simulata: puoi provare il modulo, ma nessun dato viene salvato e nessuna email viene inviata.
        </p>
      ) : null}
      <fieldset className={styles.sessionChoice} disabled={busy}>
        <legend>Scegli la serata</legend>
        {sessions.map((session, index) => (
          <label className={styles.sessionOption} key={session.id}>
            <input
              defaultChecked={sessions.length === 1 && index === 0}
              name="session"
              onChange={() => trackOcz("dateSelect", { ocz_session: session.id })}
              required
              type="radio"
              value={session.id}
            />
            <span>
              <strong>{session.label}</strong>
              <small>{session.detail}</small>
            </span>
          </label>
        ))}
      </fieldset>
      <div className={styles.field}>
        <label htmlFor="ocz-name">Nome</label>
        <input autoComplete="given-name" disabled={busy} id="ocz-name" maxLength={100} name="name" required type="text" />
      </div>
      <div className={styles.field}>
        <label htmlFor="ocz-email">Email</label>
        <input autoComplete="email" disabled={busy} id="ocz-email" maxLength={254} name="email" required type="email" />
        <p>Qui ricevi conferma, link alla diretta e promemoria.</p>
      </div>
      <div className={styles.consentField}>
        <input disabled={busy} id="ocz-privacy" name="privacy" required type="checkbox" value="1" />
        <label htmlFor="ocz-privacy">
          {ackBefore}
          <Link href={oczConfig.privacy.path} target="_blank">{ackLink}</Link>
          {ackAfter}
        </label>
      </div>
      <div className={styles.consentField}>
        <input disabled={busy} id="ocz-course" name="course" type="checkbox" value="1" />
        <label htmlFor="ocz-course">{oczConfig.privacy.courseConsentText}</label>
      </div>
      <div aria-hidden="true" className={styles.honeypot}>
        <label htmlFor="ocz-website">Lascia vuoto</label>
        <input autoComplete="off" id="ocz-website" name="website" tabIndex={-1} type="text" />
      </div>
      <button className={styles.submitButton} disabled={busy} type="submit">
        {busy ? "Invio in corso…" : "Prenota il tuo posto gratis"}
      </button>
      <div aria-live="polite">
        {state === "error" ? (
          <p className={styles.formError}>
            L’iscrizione non è andata a buon fine. Riprova tra poco o scrivi a info@morenofunari.it.
            {errorReference ? ` Riferimento: ${errorReference}.` : ""}
          </p>
        ) : null}
        {state === "closed" ? (
          <p className={styles.formError}>Le iscrizioni per questa serata sono chiuse. Scegli l’altra, se è ancora aperta.</p>
        ) : null}
      </div>
    </form>
  );
}
