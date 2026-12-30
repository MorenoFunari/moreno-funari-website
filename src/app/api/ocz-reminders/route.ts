import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

import { brevoApiKey } from "@/lib/brevo-env";
import { contactSession, listContacts, oczBrevoConfig, syncReminders, updateContact } from "@/lib/ocz/brevo";
import { linkSecret, parseReminderState, signupMode } from "@/lib/ocz/core";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Daily Vercel cron. Brevo accepts scheduledAt only up to 72 hours ahead:
 *  each run schedules the reminders that entered the window. Idempotent. */
const maxSendsPerRun = 200;

function authorized(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const provided = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}

export async function GET(request: Request) {
  if (!authorized(request)) return new Response("Non autorizzato", { status: 401 });
  if (signupMode() !== "live") return NextResponse.json({ skipped: "mode" });
  const cfg = oczBrevoConfig(brevoApiKey(), linkSecret());
  if (!cfg) return NextResponse.json({ skipped: "configuration" }, { status: 503 });
  let scheduled = 0, cancelled = 0, failed = 0;
  for (const contact of await listContacts(cfg)) {
    if (scheduled >= maxSendsPerRun) break;
    const session = contactSession(contact);
    const attributes = contact.attributes ?? {};
    try {
      const result = await syncReminders(cfg, { email: contact.email, name: String(attributes.NOME ?? "") }, session, parseReminderState(attributes.OCZ_PROMEMORIA));
      if (result.changed) await updateContact(cfg, contact.email, { OCZ_PROMEMORIA: JSON.stringify(result.state) });
      scheduled += result.scheduled;
      cancelled += result.cancelled;
    } catch {
      failed += 1;
    }
  }
  return NextResponse.json({ scheduled, cancelled, failed }, { status: failed ? 207 : 200 });
}
