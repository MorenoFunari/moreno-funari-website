// OCZ-01 · «Oltre la Comfort Zone». Single source of truth for the project:
// titles, dates, times, YouTube links, hosts, consent texts and publication
// state. Pages, form, emails, reminders, structured data and sitemap read only
// from here. Values marked `confirmed: false` are explicit placeholders and are
// shown as «da confermare» outside production.

export type OczSessionId = "anteprima-1" | "anteprima-2";

export type OczSession = {
  id: OczSessionId;
  /** Short name of the appointment, e.g. «Prima anteprima». */
  name: string;
  /** Start in Europe/Rome, ISO 8601 with offset. */
  startsAt: string;
  /** Date confirmed by Moreno and Alessio. */
  dateConfirmed: boolean;
  /** Time confirmed. Until then the page says «in serata, orario da confermare». */
  timeConfirmed: boolean;
  durationMinutes: number;
  /** YouTube live link. Null until it exists: emails then say the link will follow. */
  youtubeUrl: string | null;
};

export type OczHost = {
  name: string;
  displayName: string;
  brand: string;
  role: string;
  bio: string;
  confirmed: boolean;
  photo: string | null;
};

export type OczImage = { src: string; alt: string; credit: string; source: string; license: string; licenseUrl: string };

export const oczPath = "/oltre-la-comfort-zone" as const;

export const oczConfig = {
  projectName: "Oltre la Comfort Zone",
  previewTitle: "Scomodo il giusto",
  previewTitleConfirmed: false,
  timeZone: "Europe/Rome",
  /** Public launch switch: page indexable, in sitemap, signups allowed in production. */
  published: false,
  sessions: [
    {
      id: "anteprima-1",
      name: "Prima anteprima",
      startsAt: "2027-02-01T21:00:00+01:00",
      dateConfirmed: false,
      timeConfirmed: false,
      durationMinutes: 40,
      youtubeUrl: null,
    },
    {
      id: "anteprima-2",
      name: "Seconda anteprima",
      startsAt: "2027-02-02T21:00:00+01:00",
      dateConfirmed: false,
      timeConfirmed: false,
      durationMinutes: 40,
      youtubeUrl: null,
    },
  ] satisfies OczSession[],
  /** The two previews are the same content: the attendee picks one date. */
  sameContentEachDate: true,
  exercise: {
    description: "un esercizio pratico di autovalutazione della soddisfazione in cinque aree della vita",
    areas: [] as string[],
    areasConfirmed: false,
  },
  course: {
    path: `${oczPath}/corso`,
    name: "Oltre la Comfort Zone · il corso",
    durationMinutes: 90,
    /** Not published: placeholders shown as «da definire» only outside production. */
    price: null as string | null,
    date: null as string | null,
    programConfirmed: false,
  },
  recordingAvailable: null as boolean | null,
  /** Listed in alphabetical order: no implicit hierarchy between the two hosts. */
  hosts: [
    {
      name: "Alessio Micheli",
      displayName: "Alessio Micheli",
      brand: "AleSeven",
      role: "Consulente della ripartenza",
      bio: "Da oltre vent’anni accompagna imprenditori e professionisti che devono ripartire.",
      confirmed: false,
      /** Real, authorized photo only. Null until Alessio sends it. */
      photo: null as string | null,
    },
    {
      name: "Moreno Funari",
      displayName: "Moreno Funari",
      brand: "Moreno Funari Mental Coach",
      role: "Mental coach",
      bio: "Lavora con chi è alle prese con blocchi, decisioni rimandate e pressione.",
      confirmed: true,
      photo: "/images/moreno/moreno-about-outdoor.webp" as string | null,
    },
  ] satisfies OczHost[],
  /** What is still needed for Alessio's photo (shown in the empty frame outside production). */
  hostPhotoSpec: "Foto di Alessio da ricevere: ritratto reale e recente, non ritoccato con AI, verticale 4:5, almeno 1200 × 1500 px, JPG, con autorizzazione scritta all’uso su sito, email e social.",
  /** Official logos: MF from the site, AleSeven from aleseven.it (original file, only resized). */
  logos: {
    mf: { src: "/images/brand/logo-mf-vertical.png", alt: "Moreno Funari Mental Coach", width: 1122, height: 1402 },
    /** Horizontal version for the email header, where a small vertical logo is unreadable. */
    mfEmail: { src: "/images/brand/logo-mf-horizontal.png", alt: "Moreno Funari Mental Coach", width: 2172, height: 724 },
    aleSeven: { src: "/images/ocz/aleseven-logo.jpg", alt: "AleSeven", width: 640, height: 639 },
  },
  /** Licensed photos (Wikimedia Commons, CC BY-SA 4.0): credit must stay visible next to them. */
  images: {
    hero: {
      src: "/images/ocz/sentiero-nebbia.jpg",
      alt: "Un sentiero tra l’erba alta che entra nella nebbia del mattino",
      credit: "Foto: Jakub Hałun",
      source: "https://commons.wikimedia.org/wiki/File:20200809_%C5%9Acie%C5%BCka_rowerowa_nad_Wis%C5%82%C4%85_w_Krakowie,_w_porannej_mgle_0610_3487.jpg",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/deed.it",
    },
    course: {
      src: "/images/ocz/sentiero-alba.jpg",
      alt: "Un sentiero di montagna che va verso l’alba",
      credit: "Foto: Diego Delso",
      source: "https://commons.wikimedia.org/wiki/File:Hochries,_Alpes_del_Chiemgau,_Alemania,_2024-10-19,_DD_34-36_HDR.jpg",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/deed.it",
    },
  },
  /** AleSeven palette read from aleseven.it (30/12/2026); used only in the co-brand marks. */
  aleSeven: {
    name: "AleSeven",
    url: "https://aleseven.it",
    colors: { ink: "#3c3c3c", accent: "#e49385", paper: "#f6f3f1" },
  },
  /**
   * AleSeven logo: official file shown in previews (owner's instruction of
   * 30/12/2026); in production only once Alessio confirms in writing.
   */
  aleSevenLogoAuthorized: false,
  reminders: {
    /** Hours before the start for the «day before» reminder. */
    dayBeforeHours: 24,
    /** Minutes before the start for the «one hour before» reminder. */
    hourBeforeMinutes: 60,
  },
  /** Closing of signups before the start (minutes). */
  signupClosesMinutesBefore: 10,
  privacy: {
    path: `${oczPath}/privacy`,
    /** Mandatory acknowledgement on the course waiting list (draft, to validate). */
    courseInterestText:
      "Voglio ricevere un’email quando aprono le iscrizioni al corso Oltre la Comfort Zone e informazioni sul corso. Posso revocare il consenso quando voglio.",
    status: "bozza" as "bozza" | "approvata",
    /** Mandatory acknowledgement, not a consent (draft, to validate). */
    acknowledgementText:
      "Ho letto l’informativa privacy di Oltre la Comfort Zone e chiedo di iscrivermi all’anteprima gratuita scelta.",
    /** Optional, separate, never preselected (draft, to validate). */
    courseConsentText:
      "Voglio ricevere via email informazioni sul corso di approfondimento di Oltre la Comfort Zone. È facoltativo e posso revocarlo quando voglio.",
  },
  sender: {
    name: "Moreno Funari",
  },
  analytics: {
    campaign: "ocz_anteprime_2027",
    signupEvent: "ocz_signup",
    events: {
      signup: "ocz_signup",
      dateSelect: "ocz_date_select",
      addToCalendar: "ocz_add_to_calendar",
      whatsappShare: "ocz_whatsapp_share",
      courseInterest: "ocz_course_interest",
    },
  },
} as const;

/** UTM links per channel (utm_medium per channel convention, OCZ-01 §8). */
export const oczUtmSources = [
  { source: "instagram", medium: "social" },
  { source: "threads", medium: "social" },
  { source: "linkedin_alessio", medium: "social" },
  { source: "newsletter", medium: "email" },
  { source: "gbp", medium: "organic" },
  { source: "whatsapp", medium: "messaging" },
] as const;

export function oczTrackedUrl(source: (typeof oczUtmSources)[number]["source"], content?: string) {
  const channel = oczUtmSources.find((item) => item.source === source)!;
  const url = new URL(oczPath, "https://morenofunari.it");
  url.searchParams.set("utm_source", channel.source);
  url.searchParams.set("utm_medium", channel.medium);
  url.searchParams.set("utm_campaign", oczConfig.analytics.campaign);
  if (content) url.searchParams.set("utm_content", content);
  return url.toString();
}

export function oczSession(id: string): OczSession | undefined {
  return (oczConfig.sessions as readonly OczSession[]).find((session) => session.id === id);
}

export function sessionStart(session: OczSession) {
  return new Date(session.startsAt);
}

/** Signups for a session are open until a few minutes before the start. */
export function sessionOpen(session: OczSession, now = Date.now()) {
  return sessionStart(session).getTime() - oczConfig.signupClosesMinutesBefore * 60_000 > now;
}

const dateFormatter = new Intl.DateTimeFormat("it-IT", {
  weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: oczConfig.timeZone,
});
const timeFormatter = new Intl.DateTimeFormat("it-IT", {
  hour: "2-digit", minute: "2-digit", timeZone: oczConfig.timeZone,
});

export function sessionDateLabel(session: OczSession) {
  return dateFormatter.format(sessionStart(session));
}

export function sessionTimeLabel(session: OczSession) {
  return session.timeConfirmed ? `ore ${timeFormatter.format(sessionStart(session))}` : "in serata, orario da confermare";
}

export function sessionLabel(session: OczSession) {
  return `${sessionDateLabel(session)}, ${sessionTimeLabel(session)}`;
}

/** What still blocks publication. Empty list = ready. */
export function oczPublicationBlockers() {
  const blockers: string[] = [];
  if (!oczConfig.previewTitleConfirmed) blockers.push("Titolo definitivo delle anteprime");
  for (const session of oczConfig.sessions as readonly OczSession[]) {
    if (!session.dateConfirmed) blockers.push(`Data della ${session.name.toLowerCase()}`);
    if (!session.timeConfirmed) blockers.push(`Orario della ${session.name.toLowerCase()}`);
    if (!session.youtubeUrl) blockers.push(`Link YouTube della ${session.name.toLowerCase()}`);
  }
  if (!oczConfig.exercise.areasConfirmed) blockers.push("Le cinque aree dell’esercizio");
  if (oczConfig.recordingAvailable === null) blockers.push("Disponibilità della registrazione");
  for (const host of oczConfig.hosts as readonly OczHost[]) {
    if (!host.confirmed) blockers.push(`Presentazione di ${host.name}`);
    if (!host.photo) blockers.push(`Foto autorizzata di ${host.name}`);
  }
  if (!oczConfig.aleSevenLogoAuthorized) blockers.push("Conferma scritta di Alessio sull’uso del logo AleSeven");
  if (oczConfig.privacy.status !== "approvata") blockers.push("Informativa e caselle privacy approvate");
  return blockers;
}

/** Pages exist outside production, and in production only once published. */
export function oczVisible(env: Record<string, string | undefined> = process.env) {
  return oczConfig.published || env.VERCEL_ENV !== "production";
}

const dayFormatter = new Intl.DateTimeFormat("it-IT", { day: "numeric", timeZone: oczConfig.timeZone });
const monthFormatter = new Intl.DateTimeFormat("it-IT", { month: "long", timeZone: oczConfig.timeZone });

/** «il 1° o il 2 febbraio»: Italian ordinal for the first of the month. */
export function sessionDaysLabel() {
  const sessions = oczConfig.sessions as readonly OczSession[];
  const days = sessions.map((session) => {
    const day = dayFormatter.format(sessionStart(session));
    return day === "1" ? "1°" : day;
  });
  const months = [...new Set(sessions.map((session) => monthFormatter.format(sessionStart(session))))];
  const joined = days.length > 1 ? `il ${days.slice(0, -1).join(", il ")} o il ${days[days.length - 1]}` : `il ${days[0]}`;
  return months.length === 1 ? `${joined} ${months[0]}` : sessions.map((s) => sessionDateLabel(s)).join(" o ");
}

const siteOrigin = "https://morenofunari.it";

function calendarStamp(date: Date) {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function calendarText(session: OczSession) {
  const link = session.youtubeUrl ?? "Il link alla diretta arriva via email.";
  return `${oczConfig.projectName} · anteprima gratuita in diretta su YouTube con Moreno Funari e Alessio Micheli. Porta un foglio e una penna. ${link}`;
}

export function sessionEnd(session: OczSession) {
  return new Date(sessionStart(session).getTime() + session.durationMinutes * 60_000);
}

export function googleCalendarUrl(session: OczSession) {
  const url = new URL("https://calendar.google.com/calendar/render");
  url.searchParams.set("action", "TEMPLATE");
  url.searchParams.set("text", `${oczConfig.previewTitle} · ${oczConfig.projectName}`);
  url.searchParams.set("dates", `${calendarStamp(sessionStart(session))}/${calendarStamp(sessionEnd(session))}`);
  url.searchParams.set("details", calendarText(session));
  url.searchParams.set("location", session.youtubeUrl ?? "YouTube");
  return url.toString();
}

function icsEscape(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

export function sessionIcs(session: OczSession, now = new Date()) {
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Moreno Funari//Oltre la Comfort Zone//IT",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${session.id}@morenofunari.it`,
    `DTSTAMP:${calendarStamp(now)}`,
    `DTSTART:${calendarStamp(sessionStart(session))}`,
    `DTEND:${calendarStamp(sessionEnd(session))}`,
    `SUMMARY:${icsEscape(`${oczConfig.previewTitle} · ${oczConfig.projectName}`)}`,
    `DESCRIPTION:${icsEscape(calendarText(session))}`,
    `LOCATION:${icsEscape(session.youtubeUrl ?? "YouTube")}`,
    `URL:${siteOrigin}${oczPath}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT60M",
    "ACTION:DISPLAY",
    `DESCRIPTION:${icsEscape(oczConfig.previewTitle)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

/** Pre-filled WhatsApp invitation, tracked with utm_source=whatsapp. */
export function whatsappShareUrl() {
  const text = `Ho prenotato un posto all’anteprima gratuita «${oczConfig.previewTitle}» di Moreno Funari e Alessio Micheli: 40 minuti in diretta su YouTube per fare il punto su cinque aree della propria vita. Ti va di esserci anche tu? ${oczTrackedUrl("whatsapp", "invito_amico")}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
