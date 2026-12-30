import { NextResponse } from "next/server";

import { oczConfig } from "@/config/ocz";
import { brevoApiKey } from "@/lib/brevo-env";
import { OczProviderError, createContact, getContact, oczBrevoConfig, updateContact } from "@/lib/ocz/brevo";
import { cleanUtm, isTestAddress, linkSecret, signupMode } from "@/lib/ocz/core";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const requestWindowMs = 25 * 60 * 1000;

function fail(status: number, error?: string, code?: string) {
  return NextResponse.json({ success: false, ...(error ? { error } : {}), ...(code ? { code } : {}) }, { status });
}

/**
 * «Avvisami quando aprono le iscrizioni»: records the course consent with its
 * evidence and adds the contact to the course list. No email is sent here.
 * A Brevo blocklist is never lifted: a blocklisted contact gets no consent.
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
  if (!body || typeof body !== "object" || Array.isArray(body)) return fail(400);
  const text = (key: string) => (typeof body[key] === "string" ? (body[key] as string).trim() : "");
  const email = text("email").toLowerCase();
  const name = text("name");
  const requestId = text("requestId");
  const startedAt = Number(body.startedAt);
  if (text("website") || !emailPattern.test(email) || email.length > 254 || name.length > 100 || text("consent") !== "1"
    || !uuidPattern.test(requestId) || !Number.isFinite(startedAt) || startedAt > Date.now() + 5000
    || Date.now() - startedAt > requestWindowMs || Date.now() - startedAt < 1500) {
    return fail(400);
  }
  if (mode === "simulated") return NextResponse.json({ success: true, simulated: true, test: true });

  const cfg = oczBrevoConfig(brevoApiKey(), linkSecret());
  if (!cfg) return fail(503, "configuration");
  const test = isTestAddress(email);
  try {
    const contact = await getContact(cfg, email);
    if (contact?.emailBlacklisted) return NextResponse.json({ success: true, test });
    const attributes: Record<string, unknown> = {
      OCZ_CORSO_CONSENSO: true,
      OCZ_CORSO_EVIDENZA: JSON.stringify({
        version: "v1", at: new Date().toISOString(), requestId, source: oczConfig.course.path,
        text: oczConfig.privacy.courseInterestText, privacyStatus: oczConfig.privacy.status, utm: cleanUtm(body),
      }),
      OCZ_TEST: test,
      ...(name && !contact?.attributes?.NOME ? { NOME: name } : {}),
    };
    if (contact) await updateContact(cfg, email, attributes, [cfg.courseListId]);
    else await createContact(cfg, email, attributes, [cfg.courseListId]);
    return NextResponse.json({ success: true, test });
  } catch (error) {
    if (error instanceof OczProviderError) return fail(502, error.stage, /^[a-z_]{1,40}$/.test(error.code) ? error.code : "provider_error");
    return fail(502, "provider");
  }
}
