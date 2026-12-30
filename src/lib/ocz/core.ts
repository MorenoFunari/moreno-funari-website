// OCZ-01 server logic without network access: signup mode, reminder plan,
// signed cancellation links and email content. Brevo calls live in ./brevo.ts.
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

import {
  oczConfig, oczPath, sessionLabel, sessionStart, type OczSession,
} from "@/config/ocz";

export type SignupMode = "closed" | "simulated" | "live";
type Env = Record<string, string | undefined>;

/**
 * Preview deployments never collect data: always simulated, whatever the
 * variables say. Production stays closed until OCZ_SIGNUP_MODE=live (after
 * the privacy unlock). Local development defaults to simulated.
 */
export function signupMode(env: Env = process.env): SignupMode {
  if (env.VERCEL_ENV === "preview") return "simulated";
  if (env.VERCEL_ENV === "production") return env.OCZ_SIGNUP_MODE === "live" ? "live" : "closed";
  if (env.OCZ_SIGNUP_MODE === "live") return "live";
  return env.OCZ_SIGNUP_MODE === "closed" ? "closed" : "simulated";
}

/** Brevo accepts scheduledAt up to 72 hours ahead; keep a safety margin. */
export const scheduleWindowMs = 72 * 3_600_000 - 30 * 60_000;
const minimumLeadMs = 10 * 60_000;

export type ReminderKind = "giorno-prima" | "ora-prima";
export const reminderKinds: ReminderKind[] = ["giorno-prima", "ora-prima"];

export function reminderTime(session: OczSession, kind: ReminderKind) {
  const start = sessionStart(session).getTime();
  const offset = kind === "giorno-prima"
    ? oczConfig.reminders.dayBeforeHours * 3_600_000
    : oczConfig.reminders.hourBeforeMinutes * 60_000;
  return new Date(start - offset);
}

/** Stored per contact in OCZ_PROMEMORIA: key `${session}:${kind}`. */
export type ReminderState = Record<string, { batchId: string; at: string }>;

export function parseReminderState(value: unknown): ReminderState {
  if (typeof value !== "string" || !value) return {};
  try {
    const parsed = JSON.parse(value) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const state: ReminderState = {};
    for (const [key, entry] of Object.entries(parsed as Record<string, unknown>)) {
      const item = entry as { batchId?: unknown; at?: unknown };
      if (typeof item?.batchId === "string" && typeof item?.at === "string") state[key] = { batchId: item.batchId, at: item.at };
    }
    return state;
  } catch {
    return {};
  }
}

export type ReminderPlan = {
  /** Scheduled batches to delete (other session, changed time). */
  cancel: string[];
  /** Reminders to schedule now. */
  schedule: { key: string; kind: ReminderKind; at: Date; batchId: string }[];
};

/**
 * Pure planning: which batches to cancel and which reminders to schedule now.
 * Reminders further than the Brevo window are left to the daily job; reminders
 * whose time has passed are skipped (the confirmation already carries the info).
 */
export function planReminders(email: string, session: OczSession | null, state: ReminderState, now = Date.now()): ReminderPlan {
  const cancel: string[] = [];
  const schedule: ReminderPlan["schedule"] = [];
  const wanted = new Map<string, Date>();
  if (session) for (const kind of reminderKinds) wanted.set(`${session.id}:${kind}`, reminderTime(session, kind));
  for (const [key, entry] of Object.entries(state)) {
    const at = wanted.get(key);
    if (!at || at.toISOString() !== entry.at) {
      if (Date.parse(entry.at) > now) cancel.push(entry.batchId);
    }
  }
  for (const [key, at] of wanted) {
    const existing = state[key];
    if (existing && existing.at === at.toISOString()) continue;
    const lead = at.getTime() - now;
    if (lead < minimumLeadMs || lead > scheduleWindowMs) continue;
    schedule.push({ key, kind: key.endsWith("giorno-prima") ? "giorno-prima" : "ora-prima", at, batchId: stableUuid(`${email}|${key}|${at.toISOString()}`) });
  }
  return { cancel, schedule };
}

/** Deterministic UUIDv4-shaped id: retries reuse the same Brevo batch. */
export function stableUuid(seed: string) {
  const hex = createHash("sha256").update(`ocz:${seed}`).digest("hex");
  const variant = ((parseInt(hex[16], 16) & 0x3) | 0x8).toString(16);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-${variant}${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

export function linkSecret(env: Env = process.env) {
  const secret = env.OCZ_LINK_SECRET ?? "";
  return secret.length >= 32 ? secret : null;
}

export function cancelToken(secret: string, email: string, sessionId: string) {
  return createHmac("sha256", secret).update(`ocz-cancel|${email}|${sessionId}`).digest("base64url");
}

export function validCancelToken(secret: string, email: string, sessionId: string, token: string) {
  const expected = Buffer.from(cancelToken(secret, email, sessionId));
  const provided = Buffer.from(token);
  return expected.length === provided.length && timingSafeEqual(expected, provided);
}

export function cancelUrl(siteUrl: string, secret: string, email: string, sessionId: string) {
  // Fragment, not query: the address never reaches server logs.
  const params = new URLSearchParams({ e: email, s: sessionId, t: cancelToken(secret, email, sessionId) });
  return `${siteUrl}${oczPath}/annulla#${params.toString()}`;
}

const utmKeys = ["utm_source", "utm_medium", "utm_campaign", "utm_content"] as const;
export type Utm = Partial<Record<(typeof utmKeys)[number], string>>;

/** Only well-formed campaign tags are kept; anything else is dropped. */
export function cleanUtm(input: Record<string, unknown>): Utm {
  const utm: Utm = {};
  for (const key of utmKeys) {
    const value = input[key];
    if (typeof value === "string" && /^[a-z0-9_.-]{1,64}$/i.test(value)) utm[key] = value.toLowerCase();
  }
  return utm;
}

/** Test registrations: addresses listed in OCZ_TEST_EMAILS (comma separated). */
export function isTestAddress(email: string, env: Env = process.env) {
  return (env.OCZ_TEST_EMAILS ?? "").split(",").map((item) => item.trim().toLowerCase()).filter(Boolean).includes(email);
}

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);

export type EmailContent = { subject: string; html: string; text: string };

function layout(paragraphs: string[], footer: string[]) {
  const html = `<!doctype html><html lang="it"><body style="margin:0;background:#f5f1e8;font-family:Arial,Helvetica,sans-serif;color:#263538">`
    + `<div style="max-width:560px;margin:0 auto;padding:32px 24px;background:#fffdf8">`
    + `<div style="width:48px;height:4px;background:#b7d52a;margin-bottom:20px"></div>`
    + `<p style="margin:0 0 4px;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#5f762e;font-weight:bold">${escapeHtml(oczConfig.projectName)}</p>`
    + paragraphs.map((p) => `<p style="font-size:16px;line-height:1.6;margin:16px 0">${p}</p>`).join("")
    + `<hr style="border:0;border-top:1px solid #d8dfd6;margin:28px 0 16px">`
    + footer.map((p) => `<p style="font-size:13px;line-height:1.5;color:#5f6d70;margin:8px 0">${p}</p>`).join("")
    + `</div></body></html>`;
  const text = [...paragraphs, "—", ...footer].map((p) => p.replace(/<a href="([^"]+)"[^>]*>([^<]+)<\/a>/g, "$2: $1").replace(/<[^>]+>/g, "")).join("\n\n");
  return { html, text };
}

function linkLine(session: OczSession) {
  return session.youtubeUrl
    ? `Il link della diretta: <a href="${escapeHtml(session.youtubeUrl)}" style="color:#071c2d">${escapeHtml(session.youtubeUrl)}</a>`
    : "Il link della diretta su YouTube ti arriverà con i promemoria, prima dell’inizio.";
}

function footer(siteUrl: string, cancel: string) {
  return [
    `Ricevi questa email perché ti sei iscritto all’anteprima gratuita «${escapeHtml(oczConfig.previewTitle)}». È una comunicazione di servizio legata alla tua iscrizione.`,
    `Vuoi cambiare data? Iscriviti di nuovo con la stessa email scegliendo l’altra data: la nuova scelta sostituisce la precedente.`,
    `Non puoi partecipare? <a href="${escapeHtml(cancel)}" style="color:#071c2d">Annulla l’iscrizione</a>.`,
    `<a href="${escapeHtml(siteUrl + oczConfig.privacy.path)}" style="color:#071c2d">Informativa privacy</a> · Moreno Funari · info@morenofunari.it`,
  ];
}

export function confirmationEmail({ name, session, siteUrl, cancel }: { name: string; session: OczSession; siteUrl: string; cancel: string }): EmailContent {
  const greeting = name ? `Ciao ${escapeHtml(name)},` : "Ciao,";
  const { html, text } = layout([
    greeting,
    `la tua iscrizione all’anteprima gratuita <strong>«${escapeHtml(oczConfig.previewTitle)}»</strong> è confermata.`,
    `<strong>${escapeHtml(sessionLabel(session))}</strong> · diretta su YouTube, circa ${session.durationMinutes} minuti.`,
    linkLine(session),
    "Tieni a portata di mano carta e penna: faremo insieme un breve esercizio di autovalutazione. Le tue risposte restano tue, non le raccogliamo.",
    "A presto,<br>Moreno e Alessio",
  ], footer(siteUrl, cancel));
  return { subject: `Iscrizione confermata · ${oczConfig.previewTitle}, ${sessionLabel(session)}`, html, text };
}

export function reminderEmail({ name, session, kind, siteUrl, cancel }: { name: string; session: OczSession; kind: ReminderKind; siteUrl: string; cancel: string }): EmailContent {
  const when = kind === "giorno-prima" ? "domani" : "tra un’ora";
  const greeting = name ? `Ciao ${escapeHtml(name)},` : "Ciao,";
  const { html, text } = layout([
    greeting,
    `ti ricordiamo che <strong>${when}</strong> ci vediamo in diretta per l’anteprima gratuita <strong>«${escapeHtml(oczConfig.previewTitle)}»</strong>.`,
    `<strong>${escapeHtml(sessionLabel(session))}</strong> · circa ${session.durationMinutes} minuti.`,
    linkLine(session),
    "A presto,<br>Moreno e Alessio",
  ], footer(siteUrl, cancel));
  return { subject: `Promemoria: ${oczConfig.previewTitle} ${when}`, html, text };
}

