// MS-CRM-01: the Brevo key of the site, never in a Vercel preview. Preview
// deployments share the production key today: without this guard a form
// sent from a preview would write a real contact (and send a real email).
// In a preview the lead routes answer «not configured» (503), as when the
// key is absent; local development and production are unchanged.
export function brevoApiKey(): string | undefined {
  if (process.env.VERCEL_ENV === "preview") return undefined;
  return process.env.BREVO_API_KEY;
}
