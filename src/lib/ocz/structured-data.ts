// OCZ-01 JSON-LD: Event for each free preview (online, YouTube), Course for the
// follow-up course. No price is ever published: the Course has no offers.
import { oczConfig, oczPath, sessionEnd, type OczSession } from "@/config/ocz";
import { toAbsoluteUrl } from "@/config/seo";

const organizers = () => [
  { "@type": "Person", name: "Moreno Funari", url: toAbsoluteUrl("/chi-sono") },
  { "@type": "Person", name: "Alessio Micheli", url: oczConfig.aleSeven.url },
];

export function oczEventsJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": (oczConfig.sessions as readonly OczSession[]).map((session) => ({
      "@type": "Event",
      "@id": toAbsoluteUrl(`${oczPath}#${session.id}`),
      name: `${oczConfig.previewTitle} · ${oczConfig.projectName}`,
      description: "Anteprima gratuita in diretta su YouTube: un’autovalutazione della soddisfazione in cinque aree della vita per scegliere da dove ripartire.",
      startDate: session.startsAt,
      endDate: sessionEnd(session).toISOString(),
      eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode",
      eventStatus: "https://schema.org/EventScheduled",
      isAccessibleForFree: true,
      inLanguage: "it-IT",
      location: { "@type": "VirtualLocation", url: session.youtubeUrl ?? toAbsoluteUrl(oczPath) },
      image: [toAbsoluteUrl(`${oczPath}/opengraph-image`)],
      organizer: organizers(),
      performer: organizers(),
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "EUR",
        availability: "https://schema.org/InStock",
        url: toAbsoluteUrl(oczPath),
      },
      url: toAbsoluteUrl(oczPath),
    })),
  };
}

export function oczCourseJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Course",
    name: oczConfig.course.name,
    description: `Corso di ${oczConfig.course.durationMinutes} minuti per passare dalla mappa delle cinque aree a un primo passo concreto.`,
    inLanguage: "it-IT",
    url: toAbsoluteUrl(oczConfig.course.path),
    provider: organizers(),
  };
}
