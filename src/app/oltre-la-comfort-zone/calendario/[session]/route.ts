import { oczSession, oczVisible, sessionIcs } from "@/config/ocz";

/** «Aggiungi al calendario»: .ics file for one preview session. */
export async function GET(_request: Request, { params }: { params: Promise<{ session: string }> }) {
  const { session: id } = await params;
  const session = oczSession(id.replace(/\.ics$/, ""));
  if (!oczVisible() || !session) return new Response("Non trovato", { status: 404 });
  return new Response(sessionIcs(session), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="oltre-la-comfort-zone-${session.id}.ics"`,
      "Cache-Control": "public, max-age=300",
      "X-Robots-Tag": "noindex",
    },
  });
}
