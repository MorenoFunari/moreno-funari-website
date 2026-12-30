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
  role: string;
  bio: string;
  confirmed: boolean;
};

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
    durationMinutes: 90,
    // Price and date are intentionally absent (OCZ-01 §3).
  },
  recordingAvailable: null as boolean | null,
  hosts: [
    {
      name: "Moreno Funari",
      displayName: "Moreno Funari",
      role: "Mental Coach",
      bio: "Accompagna persone bloccate o sotto pressione a rimettere ordine e a trovare il prossimo passo possibile.",
      confirmed: false,
    },
    {
      name: "Alessio Micheli",
      displayName: "Alessio Micheli (AleSeven)",
      role: "Ruolo da confermare con Alessio",
      bio: "Presentazione e qualifiche da concordare con Alessio prima della pubblicazione.",
      confirmed: false,
    },
  ] satisfies OczHost[],
  /** AleSeven logo: only after Alessio's written authorization. */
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
  },
} as const;

/** UTM links per channel (utm_medium per channel convention, OCZ-01 §8). */
export const oczUtmSources = [
  { source: "instagram", medium: "social" },
  { source: "threads", medium: "social" },
  { source: "linkedin_alessio", medium: "social" },
  { source: "newsletter", medium: "email" },
  { source: "gbp", medium: "organic" },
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
  }
  if (oczConfig.privacy.status !== "approvata") blockers.push("Informativa e caselle privacy approvate");
  return blockers;
}
