import { NextResponse } from "next/server";

import { oczSession } from "@/config/ocz";
import { brevoApiKey } from "@/lib/brevo-env";
import { OczProviderError, getContact, oczBrevoConfig, syncReminders, updateContact } from "@/lib/ocz/brevo";
import { linkSecret, parseReminderState, signupMode, validCancelToken } from "@/lib/ocz/core";

function fail(status: number, error?: string) {
  return NextResponse.json({ success: false, ...(error ? { error } : {}) }, { status });
}

/**
 * Cancels one registration from the signed link of the confirmation email.
 * Only the OCZ list and the scheduled reminders are touched; optionally the
 * course consent is withdrawn too. Other lists, consents and Brevo
 * unsubscribes are never changed. Idempotent.
 */
export async function POST(request: Request) {
  const mode = signupMode();
  if (mode === "closed") return fail(403, "closed");
  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return fail(400);
  }
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const sessionId = typeof body.session === "string" ? body.session : "";
  const token = typeof body.token === "string" ? body.token : "";
  const revokeCourse = body.revokeCourse === true;
  if (!email || email.length > 254 || !oczSession(sessionId) || !/^[A-Za-z0-9_-]{43}$/.test(token)) return fail(400);
  if (mode === "simulated") return NextResponse.json({ success: true, simulated: true });

  const cfg = oczBrevoConfig(brevoApiKey(), linkSecret());
  if (!cfg) return fail(503, "configuration");
  if (!validCancelToken(cfg.secret, email, sessionId, token)) return fail(403, "token");
  try {
    const contact = await getContact(cfg, email);
    const attributes = contact?.attributes ?? {};
    if (!contact) return NextResponse.json({ success: true, cancelled: false });
    const update: Record<string, unknown> = {};
    const unlink: number[] = [];
    if (attributes.OCZ_STATO === "iscritto" && attributes.OCZ_DATA === sessionId) {
      const reminders = await syncReminders(cfg, { email, name: String(attributes.NOME ?? "") }, null, parseReminderState(attributes.OCZ_PROMEMORIA));
      Object.assign(update, { OCZ_STATO: "annullato", OCZ_PROMEMORIA: JSON.stringify(reminders.state) });
      unlink.push(cfg.listId);
    }
    if (revokeCourse && attributes.OCZ_CORSO_CONSENSO === true) {
      Object.assign(update, {
        OCZ_CORSO_CONSENSO: false,
        OCZ_CORSO_EVIDENZA: JSON.stringify({ version: "v1", revokedAt: new Date().toISOString(), source: "cancel-link" }),
      });
      unlink.push(cfg.courseListId);
    }
    if (Object.keys(update).length) await updateContact(cfg, email, update, [], unlink);
    return NextResponse.json({ success: true, cancelled: unlink.includes(cfg.listId), courseRevoked: unlink.includes(cfg.courseListId) });
  } catch (error) {
    if (error instanceof OczProviderError) return fail(502, error.stage);
    return fail(502, "provider");
  }
}
