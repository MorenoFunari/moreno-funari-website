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

const button = (href: string, label: string) =>
  `<a href="${escapeHtml(href)}" style="display:inline-block;background:#071c2d;color:#fffdf8;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:8px">${escapeHtml(label)}</a>`;

const logoCell = (siteUrl: string, logo: { src: string; alt: string }, height: number) =>
  `<td style="width:50%;text-align:center;padding:14px 8px;background:#ffffff"><img src="${escapeHtml(siteUrl + logo.src)}" alt="${escapeHtml(logo.alt)}" height="${height}" style="height:${height}px;width:auto;border:0"></td>`;

function layout(paragraphs: string[], footer: string[], siteUrl: string) {
  const html = `<!doctype html><html lang="it"><body style="margin:0;background:#f5f1e8;font-family:Arial,Helvetica,sans-serif;color:#263538">`
    + `<div style="max-width:560px;margin:0 auto;background:#fffdf8">`
    + `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;border-bottom:1px solid #e6e1d6"><tr>`
    + logoCell(siteUrl, oczConfig.logos.mfEmail, 44) + logoCell(siteUrl, oczConfig.logos.aleSeven, 72) + `</tr></table>`
    + `<div style="background:#071c2d;padding:16px 24px;color:#fffdf8;font-size:13px;letter-spacing:.06em;text-transform:uppercase;border-bottom:4px solid #b7d52a">`
    + `<strong style="color:#b7d52a">${escapeHtml(oczConfig.projectName)}</strong><br>Un progetto di Moreno Funari <span style="color:#e49385">×</span> AleSeven</div>`
    + `<div style="padding:8px 24px 28px">`
    + paragraphs.map((p) => `<p style="font-size:16px;line-height:1.6;margin:16px 0">${p}</p>`).join("")
    + `<hr style="border:0;border-top:1px solid #d8dfd6;margin:28px 0 16px">`
    + footer.map((p) => `<p style="font-size:13px;line-height:1.5;color:#5f6d70;margin:8px 0">${p}</p>`).join("")
    + `</div></div></body></html>`;
  const text = [...paragraphs, "—", ...footer]
    .map((p) => p.replace(/<a href="([^"]+)"[^>]*>([^<]+)<\/a>/g, "$2: $1").replace(/<br>/g, "\n").replace(/<[^>]+>/g, "")
      .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'"))
    .join("\n\n");
  return { html, text };
}

function linkLine(session: OczSession) {
  return session.youtubeUrl
    ? button(session.youtubeUrl, "Apri la diretta su YouTube")
    : "Il link della diretta su YouTube ti arriverà con i promemoria, prima dell’inizio.";
}

function footer(siteUrl: string, cancel: string) {
  return [
    `Ricevi questa email per la tua iscrizione all’anteprima gratuita «${escapeHtml(oczConfig.previewTitle)}». È una comunicazione di servizio legata alla tua iscrizione.`,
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
    `<a href="${escapeHtml(`${siteUrl}${oczPath}/calendario/${session.id}.ics`)}" style="color:#071c2d">Aggiungi la serata al calendario</a>`,
    "Porta un foglio e una penna: faremo insieme un breve esercizio di autovalutazione su cinque aree della tua vita. Le tue risposte restano tue, noi non le raccogliamo.",
    "A presto,<br>Alessio e Moreno",
  ], footer(siteUrl, cancel), siteUrl);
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
    "A presto,<br>Alessio e Moreno",
  ], footer(siteUrl, cancel), siteUrl);
  return { subject: `Promemoria: ${oczConfig.previewTitle} ${when}`, html, text };
}


/**
 * After the live session: recording and course invitation. DRAFT ONLY, never
 * sent by the site: reserved to contacts with OCZ_CORSO_CONSENSO = true and to
 * be loaded in Brevo once privacy and course details are approved.
 */
export function followUpEmail({ name, siteUrl, recordingUrl }: { name: string; siteUrl: string; recordingUrl: string | null }): EmailContent {
  const greeting = name ? `Ciao ${escapeHtml(name)},` : "Ciao,";
  const { html, text } = layout([
    greeting,
    `grazie per aver partecipato a <strong>«${escapeHtml(oczConfig.previewTitle)}»</strong>.`,
    recordingUrl ? button(recordingUrl, "Rivedi la registrazione") : "La registrazione: [link da inserire, se prevista].",
    "Se hai fatto l’esercizio, hai già una prima mappa: cinque aree, cinque voti, un’area da cui partire. Tienila a portata di mano.",
    `Per chi vuole andare più a fondo abbiamo pensato insieme un corso di ${oczConfig.course.durationMinutes} minuti: ti accompagneremo dalla mappa al primo passo concreto.`,
    button(`${siteUrl}${oczConfig.course.path}`, "Scopri il corso"),
    "A presto,<br>Alessio e Moreno",
  ], [
    "Ricevi questa email perché hai chiesto di ricevere informazioni sul corso Oltre la Comfort Zone.",
    "Non vuoi più riceverle? [Link di revoca da definire in Brevo] oppure scrivi a info@morenofunari.it.",
    `<a href="${escapeHtml(siteUrl + oczConfig.privacy.path)}" style="color:#071c2d">Informativa privacy</a> · Moreno Funari · info@morenofunari.it`,
  ], siteUrl);
  return { subject: `Dopo la diretta · ${oczConfig.previewTitle}`, html, text };
}
