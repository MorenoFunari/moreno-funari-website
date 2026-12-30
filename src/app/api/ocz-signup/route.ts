import { createHash } from "node:crypto";
import { NextResponse } from "next/server";

import { oczConfig, oczSession, sessionOpen } from "@/config/ocz";
import { brevoApiKey } from "@/lib/brevo-env";
import {
  OczProviderError, createContact, getContact, oczBrevoConfig, sendEmail, syncReminders, updateContact,
} from "@/lib/ocz/brevo";
import {
  cancelUrl, cleanUtm, confirmationEmail, isTestAddress, linkSecret, parseReminderState, signupMode, type Utm,
} from "@/lib/ocz/core";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const requestWindowMs = 25 * 60 * 1000;
const minimumFillMs = 1500;

type Body = Record<string, unknown>;
type Signup = { email: string; name: string; sessionId: string; course: boolean; requestId: string; utm: Utm };

function fail(status: number, error?: string, code?: string) {
  return NextResponse.json({ success: false, ...(error ? { error } : {}), ...(code ? { code } : {}) }, { status });
}

const text = (body: Body, key: string) => (typeof body[key] === "string" ? (body[key] as string).trim() : "");

type Submission = { fingerprint: string; expiresAt: number; pending: Promise<Response> };
const submissions = new Map<string, Submission>();

export async function POST(request: Request) {
  const mode = signupMode();
  if (mode === "closed") return fail(403, "closed");
  let body: Body;
  try {
    body = await request.json() as Body;
  } catch {
    return fail(400);
  }
  const email = text(body, "email").toLowerCase();
  const name = text(body, "name");
  const sessionId = text(body, "session");
  const privacy = text(body, "privacy");
  const courseValue = text(body, "course");
  const requestId = text(body, "requestId");
  const startedAt = Number(body.startedAt);
  const session = oczSession(sessionId);
  if (text(body, "website") || !emailPattern.test(email) || email.length > 254 || !name || name.length > 100
    || !session || privacy !== "1" || !["", "1"].includes(courseValue) || !uuidPattern.test(requestId)
    || !Number.isFinite(startedAt) || startedAt > Date.now() + 5000 || Date.now() - startedAt > requestWindowMs
    || Date.now() - startedAt < minimumFillMs) {
    return fail(400);
  }
  if (!sessionOpen(session)) return fail(409, "session_closed");
  const signup: Signup = { email, name, sessionId, course: courseValue === "1", requestId, utm: cleanUtm(body) };

  if (mode === "simulated") {
    // Preview and local runs: validated, nothing stored, nothing sent.
    return NextResponse.json({ success: true, simulated: true, session: sessionId, test: true });
  }

  const fingerprint = createHash("sha256").update(JSON.stringify([email, name, sessionId, signup.course])).digest("hex");
  for (const [key, entry] of submissions) if (entry.expiresAt < Date.now()) submissions.delete(key);
  const previous = submissions.get(requestId);
  if (previous) return previous.fingerprint === fingerprint ? (await previous.pending).clone() : fail(409);
  if (submissions.size >= 1000) return fail(503);
  const pending = deliver(signup);
  submissions.set(requestId, { fingerprint, expiresAt: Date.now() + requestWindowMs, pending });
  const response = await pending;
  if (!response.ok) submissions.delete(requestId);
  return response.clone();
}

async function deliver(signup: Signup) {
  const cfg = oczBrevoConfig(brevoApiKey(), linkSecret());
  if (!cfg) {
    console.error("OCZ signup is missing its live configuration.");
    return fail(503, "configuration");
  }
  const session = oczSession(signup.sessionId)!;
  const test = isTestAddress(signup.email);
  const at = new Date().toISOString();
  try {
    const contact = await getContact(cfg, signup.email);
    const previous = contact?.attributes ?? {};
    const wasRegistered = previous.OCZ_STATO === "iscritto";
    const alreadyRegistered = wasRegistered && previous.OCZ_DATA === session.id;
    const dateChanged = wasRegistered && previous.OCZ_DATA !== session.id;
    const attributes: Record<string, unknown> = {
      NOME: signup.name,
      OCZ_DATA: session.id,
      OCZ_STATO: "iscritto",
      OCZ_TEST: test,
      OCZ_ISCRIZIONE: JSON.stringify({
        version: "v1", at, requestId: signup.requestId, session: session.id, source: "/oltre-la-comfort-zone",
        acknowledgementText: oczConfig.privacy.acknowledgementText, privacyStatus: oczConfig.privacy.status,
        courseSelected: signup.course, utm: signup.utm, previousSession: dateChanged ? previous.OCZ_DATA : undefined,
      }),
    };
    const listIds = [cfg.listId];
    // Optional consent: recorded only when given and the contact is not blocklisted.
    // An unchecked box never withdraws an earlier consent.
    if (signup.course && !contact?.emailBlacklisted) {
      attributes.OCZ_CORSO_CONSENSO = true;
      attributes.OCZ_CORSO_EVIDENZA = JSON.stringify({ version: "v1", at, requestId: signup.requestId, text: oczConfig.privacy.courseConsentText });
      listIds.push(cfg.courseListId);
    } else if (previous.OCZ_CORSO_CONSENSO === undefined || previous.OCZ_CORSO_CONSENSO === null) {
      attributes.OCZ_CORSO_CONSENSO = false;
    }
    if (contact) await updateContact(cfg, signup.email, attributes, listIds);
    else await createContact(cfg, signup.email, attributes, listIds);

    const cancel = cancelUrl(cfg.siteUrl, cfg.secret, signup.email, session.id);
    await sendEmail(cfg, { email: signup.email, name: signup.name }, confirmationEmail({ name: signup.name, session, siteUrl: cfg.siteUrl, cancel }), { idempotencyKey: signup.requestId });

    const reminders = await syncReminders(cfg, { email: signup.email, name: signup.name }, session, parseReminderState(previous.OCZ_PROMEMORIA));
    if (reminders.changed || dateChanged) await updateContact(cfg, signup.email, { OCZ_PROMEMORIA: JSON.stringify(reminders.state) });
    return NextResponse.json({ success: true, session: session.id, test, alreadyRegistered, dateChanged });
  } catch (error) {
    if (error instanceof OczProviderError) return fail(502, error.stage, /^[a-z_]{1,40}$/.test(error.code) ? error.code : "provider_error");
    console.error("OCZ signup request failed.");
    return fail(502, "provider");
  }
}
