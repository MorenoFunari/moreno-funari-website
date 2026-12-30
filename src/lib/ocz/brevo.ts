// OCZ-01 Brevo operations. Same rules as PASSO: Brevo unsubscribes and
// blocklists stay authoritative (never unblocked here), an unchecked optional
// box never withdraws an earlier consent, provider messages are never logged.
import { oczConfig, oczSession, type OczSession } from "@/config/ocz";

import {
  cancelUrl, planReminders, reminderEmail, type EmailContent, type ReminderState,
} from "./core";

const api = "https://api.brevo.com/v3";

export type OczBrevoConfig = {
  apiKey: string;
  listId: number;
  courseListId: number;
  senderEmail: string;
  siteUrl: string;
  secret: string;
};

export type BrevoContact = {
  email: string;
  emailBlacklisted?: boolean;
  listIds?: number[];
  attributes?: Record<string, unknown>;
};

export class OczProviderError extends Error {
  constructor(readonly stage: string, readonly status: number, readonly code: string) {
    super(`Brevo ${stage} rejected`);
  }
}

const headers = (apiKey: string) => ({ "api-key": apiKey, "Content-Type": "application/json", accept: "application/json" });

async function reject(response: Response, stage: string): Promise<never> {
  const body = await response.clone().json().catch(() => null) as { code?: unknown; message?: unknown } | null;
  const code = typeof body?.code === "string" ? body.code : "unknown";
  console.error("Brevo OCZ operation rejected.", { stage, status: response.status, code });
  throw new OczProviderError(stage, response.status, code);
}

export async function getContact(cfg: OczBrevoConfig, email: string): Promise<BrevoContact | null> {
  const response = await fetch(`${api}/contacts/${encodeURIComponent(email)}`, { headers: headers(cfg.apiKey), cache: "no-store" });
  if (response.status === 404) return null;
  if (!response.ok) return reject(response, "lookup");
  return await response.json() as BrevoContact;
}

/** Creates the contact, or updates it on a confirmed concurrent creation. */
export async function createContact(cfg: OczBrevoConfig, email: string, attributes: Record<string, unknown>, listIds: number[]) {
  const response = await fetch(`${api}/contacts`, {
    method: "POST", headers: headers(cfg.apiKey), cache: "no-store",
    body: JSON.stringify({ email, attributes, listIds, updateEnabled: false }),
  });
  if (response.ok) return;
  const body = await response.clone().json().catch(() => null) as { code?: unknown } | null;
  if (response.status === 400 && body?.code === "duplicate_parameter") return updateContact(cfg, email, attributes, listIds);
  return reject(response, "create");
}

export async function updateContact(cfg: OczBrevoConfig, email: string, attributes: Record<string, unknown>, listIds: number[] = [], unlinkListIds: number[] = []) {
  const response = await fetch(`${api}/contacts/${encodeURIComponent(email)}`, {
    method: "PUT", headers: headers(cfg.apiKey), cache: "no-store",
    body: JSON.stringify({
      attributes,
      ...(listIds.length ? { listIds } : {}),
      ...(unlinkListIds.length ? { unlinkListIds } : {}),
    }),
  });
  if (!response.ok) return reject(response, "update");
}

export async function sendEmail(cfg: OczBrevoConfig, to: { email: string; name: string }, content: EmailContent, options: { idempotencyKey: string; scheduledAt?: Date; batchId?: string }) {
  const response = await fetch(`${api}/smtp/email`, {
    method: "POST", headers: headers(cfg.apiKey), cache: "no-store",
    body: JSON.stringify({
      sender: { email: cfg.senderEmail, name: oczConfig.sender.name },
      to: [{ email: to.email, ...(to.name ? { name: to.name } : {}) }],
      subject: content.subject,
      htmlContent: content.html,
      textContent: content.text,
      tags: ["ocz", options.scheduledAt ? "ocz-promemoria" : "ocz-conferma"],
      headers: { idempotencyKey: options.idempotencyKey },
      ...(options.scheduledAt ? { scheduledAt: options.scheduledAt.toISOString(), batchId: options.batchId } : {}),
    }),
  });
  if (response.ok) return;
  const body = await response.clone().json().catch(() => null) as { code?: unknown; message?: unknown } | null;
  // Only Brevo's explicit idempotency rejection confirms an earlier accepted send.
  if (response.status === 400 && body?.code === "duplicate_parameter" && typeof body?.message === "string" && /idempotenc/i.test(body.message)) return;
  return reject(response, options.scheduledAt ? "schedule" : "email");
}

/** Deletes a scheduled batch. Already sent or unknown batches count as done. */
export async function cancelBatch(cfg: OczBrevoConfig, batchId: string) {
  const response = await fetch(`${api}/smtp/email/${encodeURIComponent(batchId)}`, { method: "DELETE", headers: headers(cfg.apiKey), cache: "no-store" });
  if (response.ok || response.status === 404) return;
  return reject(response, "cancel");
}

/**
 * Brings the scheduled reminders of one contact in line with its current
 * session: cancels obsolete batches, schedules those inside the Brevo window.
 * Returns the new state (to store in OCZ_PROMEMORIA) and whether it changed.
 */
export async function syncReminders(cfg: OczBrevoConfig, contact: { email: string; name: string }, session: OczSession | null, state: ReminderState, now = Date.now()) {
  const plan = planReminders(contact.email, session, state, now);
  const next: ReminderState = {};
  for (const [key, entry] of Object.entries(state)) {
    if (!plan.cancel.includes(entry.batchId) && session && key.startsWith(`${session.id}:`)) next[key] = entry;
  }
  for (const batchId of plan.cancel) await cancelBatch(cfg, batchId);
  for (const item of plan.schedule) {
    if (!session) break;
    const content = reminderEmail({ name: contact.name, session, kind: item.kind, siteUrl: cfg.siteUrl, cancel: cancelUrl(cfg.siteUrl, cfg.secret, contact.email, session.id) });
    await sendEmail(cfg, contact, content, { idempotencyKey: item.batchId, scheduledAt: item.at, batchId: item.batchId });
    next[item.key] = { batchId: item.batchId, at: item.at.toISOString() };
  }
  const changed = JSON.stringify(next) !== JSON.stringify(state);
  return { state: next, changed, scheduled: plan.schedule.length, cancelled: plan.cancel.length };
}

/** All contacts of the OCZ list (paged). */
export async function listContacts(cfg: OczBrevoConfig) {
  const contacts: BrevoContact[] = [];
  for (let offset = 0; offset < 10_000; offset += 500) {
    const response = await fetch(`${api}/contacts/lists/${cfg.listId}/contacts?limit=500&offset=${offset}`, { headers: headers(cfg.apiKey), cache: "no-store" });
    if (!response.ok) return reject(response, "list");
    const page = await response.json() as { contacts?: BrevoContact[] };
    contacts.push(...(page.contacts ?? []));
    if ((page.contacts ?? []).length < 500) break;
  }
  return contacts;
}

export function contactSession(contact: BrevoContact) {
  const attributes = contact.attributes ?? {};
  return attributes.OCZ_STATO === "iscritto" ? oczSession(String(attributes.OCZ_DATA ?? "")) ?? null : null;
}

/** Live configuration, or null when anything required is missing. */
export function oczBrevoConfig(apiKey: string | undefined, secret: string | null, env: Record<string, string | undefined> = process.env): OczBrevoConfig | null {
  const listId = Number(env.OCZ_BREVO_LIST_ID);
  const courseListId = Number(env.OCZ_BREVO_COURSE_LIST_ID);
  const senderEmail = env.BREVO_SENDER_EMAIL ?? "";
  if (!apiKey || !secret || !Number.isInteger(listId) || listId <= 0 || !Number.isInteger(courseListId) || courseListId <= 0
    || listId === courseListId || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(senderEmail)) return null;
  return { apiKey, listId, courseListId, senderEmail, siteUrl: env.OCZ_SITE_URL || "https://morenofunari.it", secret };
}
