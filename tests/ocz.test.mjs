// OCZ-01: signup, date change, reminders, cancellation and cron. Every Brevo
// call is a local mock: no network, no real contact, no real email.
import assert from 'node:assert/strict';
import test from 'node:test';
import { randomUUID } from 'node:crypto';
import { loadSource } from './helpers/tracking-harness.mjs';

const SECRET = 'x'.repeat(40);
const liveEnv = { OCZ_SIGNUP_MODE: 'live', BREVO_API_KEY: 'test', OCZ_BREVO_LIST_ID: '50', OCZ_BREVO_COURSE_LIST_ID: '51', BREVO_SENDER_EMAIL: 'sender@example.com', OCZ_LINK_SECRET: SECRET };
const baseGlobals = { Buffer, URL, URLSearchParams, Intl, Date, JSON, Response, Request };

function modules(env, fetchImpl, now) {
  const process = { env };
  const DateClass = now ? class extends Date { constructor(...a) { super(...(a.length ? a : [now])); } static now() { return now; } } : Date;
  const globals = { ...baseGlobals, Date: DateClass, process, fetch: fetchImpl };
  const config = loadSource('src/config/ocz.ts', {}, globals);
  const core = loadSource('src/lib/ocz/core.ts', { '@/config/ocz': config }, globals);
  const brevo = loadSource('src/lib/ocz/brevo.ts', { '@/config/ocz': config, './core': core }, globals);
  const brevoEnv = loadSource('src/lib/brevo-env.ts', {}, globals);
  const mocks = { 'next/server': { NextResponse: Response }, '@/config/ocz': config, '@/lib/ocz/core': core, '@/lib/ocz/brevo': brevo, '@/lib/brevo-env': brevoEnv };
  const route = name => loadSource(`src/app/api/${name}/route.ts`, mocks, globals);
  return { config, core, brevo, route };
}

/** Brevo mock with an in-memory contact store. */
function provider(initial = {}) {
  const contacts = new Map(Object.entries(initial));
  const calls = [];
  const fetchImpl = async (url, opts = {}) => {
    const method = opts.method ?? 'GET';
    const body = opts.body ? JSON.parse(opts.body) : null;
    calls.push({ url, method, body });
    const path = url.replace('https://api.brevo.com/v3', '');
    if (path.startsWith('/contacts/lists/')) return Response.json({ contacts: [...contacts.entries()].filter(([, c]) => (c.listIds ?? []).includes(50)).map(([email, c]) => ({ email, ...c })) });
    if (path === '/contacts' && method === 'POST') {
      if (contacts.has(body.email)) return Response.json({ code: 'duplicate_parameter' }, { status: 400 });
      contacts.set(body.email, { attributes: body.attributes, listIds: body.listIds });
      return new Response(null, { status: 201 });
    }
    if (path.startsWith('/contacts/')) {
      const email = decodeURIComponent(path.slice('/contacts/'.length));
      const contact = contacts.get(email);
      if (method === 'GET') return contact ? Response.json({ email, ...contact }) : new Response(null, { status: 404 });
      if (method === 'PUT') {
        const next = contact ?? { attributes: {}, listIds: [] };
        next.attributes = { ...next.attributes, ...body.attributes };
        next.listIds = [...new Set([...(next.listIds ?? []), ...(body.listIds ?? [])])].filter(id => !(body.unlinkListIds ?? []).includes(id));
        contacts.set(email, next);
        return new Response(null, { status: 204 });
      }
    }
    if (path === '/smtp/email' && method === 'POST') return Response.json({ messageId: 'm' }, { status: 201 });
    if (path.startsWith('/smtp/email/') && method === 'DELETE') return new Response(null, { status: 204 });
    return new Response(null, { status: 500 });
  };
  return { contacts, calls, fetchImpl };
}

const form = (overrides = {}) => ({ email: 'persona@example.com', name: 'Prova', session: 'anteprima-1', privacy: '1', course: '', requestId: randomUUID(), startedAt: Date.now() - 5000, website: '', ...overrides });
const post = (route, body) => route.POST(new Request('https://morenofunari.it/api/x', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }));
const sends = calls => calls.filter(c => c.url.endsWith('/smtp/email') && c.method === 'POST');

test('signup mode: preview always simulated, production closed until live, local simulated', () => {
  const { core } = modules({}, null);
  assert.equal(core.signupMode({ VERCEL_ENV: 'preview', OCZ_SIGNUP_MODE: 'live' }), 'simulated');
  assert.equal(core.signupMode({ VERCEL_ENV: 'production' }), 'closed');
  assert.equal(core.signupMode({ VERCEL_ENV: 'production', OCZ_SIGNUP_MODE: 'live' }), 'live');
  assert.equal(core.signupMode({}), 'simulated');
});

test('preview: brevo key hidden and signup simulated without any network call', async () => {
  const p = provider();
  const { route } = modules({ ...liveEnv, VERCEL_ENV: 'preview' }, p.fetchImpl);
  const r = await post(route('ocz-signup'), form());
  assert.equal(r.status, 200);
  const json = await r.json();
  assert.equal(json.simulated, true); assert.equal(json.test, true);
  assert.equal(p.calls.length, 0);
});

test('production closed: signup and cancel refused', async () => {
  const p = provider();
  const { route } = modules({ ...liveEnv, VERCEL_ENV: 'production', OCZ_SIGNUP_MODE: '' }, p.fetchImpl);
  assert.equal((await post(route('ocz-signup'), form())).status, 403);
  assert.equal((await post(route('ocz-cancel'), { email: 'a@b.it', session: 'anteprima-1', token: 'a'.repeat(43) })).status, 403);
  assert.equal(p.calls.length, 0);
});

test('server validation: honeypot, missing privacy, bad session, preselected course value, bot timing', async () => {
  const { route } = modules({}, null);
  const signup = route('ocz-signup');
  for (const bad of [{ website: 'x' }, { privacy: '' }, { session: 'altro' }, { course: 'yes' }, { email: 'no' }, { name: '' }, { startedAt: Date.now() }, { requestId: 'abc' }, { name: 'x'.repeat(101) }]) {
    assert.equal((await post(signup, form(bad))).status, 400, JSON.stringify(bad));
  }
});

test('new contact: OCZ list only, evidence stored, confirmation sent, no course consent', async () => {
  const p = provider();
  const { route } = modules(liveEnv, p.fetchImpl);
  const r = await post(route('ocz-signup'), form({ utm_source: 'instagram', utm_campaign: 'ocz_anteprime_2027', utm_medium: '<script>' }));
  assert.equal(r.status, 200);
  const contact = p.contacts.get('persona@example.com');
  assert.deepEqual(contact.listIds, [50]);
  assert.equal(contact.attributes.OCZ_STATO, 'iscritto');
  assert.equal(contact.attributes.OCZ_CORSO_CONSENSO, false);
  const evidence = JSON.parse(contact.attributes.OCZ_ISCRIZIONE);
  assert.deepEqual(evidence.utm, { utm_source: 'instagram', utm_campaign: 'ocz_anteprime_2027' });
  const confirmation = sends(p.calls)[0].body;
  assert.deepEqual(confirmation.tags, ['ocz', 'ocz-conferma']);
  assert(!('scheduledAt' in confirmation));
  assert.match(confirmation.htmlContent, /annulla#e=/);
});

test('course consent: recorded with evidence and course list only when checked', async () => {
  const p = provider();
  const { route } = modules(liveEnv, p.fetchImpl);
  await post(route('ocz-signup'), form({ course: '1' }));
  const contact = p.contacts.get('persona@example.com');
  assert.deepEqual(contact.listIds, [50, 51]);
  assert.equal(contact.attributes.OCZ_CORSO_CONSENSO, true);
  assert.match(JSON.parse(contact.attributes.OCZ_CORSO_EVIDENZA).text, /facoltativo/);
});

test('unchecked box never withdraws an earlier course consent; other lists untouched', async () => {
  const p = provider({ 'persona@example.com': { attributes: { OCZ_CORSO_CONSENSO: true, OCZ_STATO: 'iscritto', OCZ_DATA: 'anteprima-1' }, listIds: [4, 50, 51] } });
  const { route } = modules(liveEnv, p.fetchImpl);
  const r = await post(route('ocz-signup'), form());
  assert.equal((await r.json()).alreadyRegistered, true);
  const contact = p.contacts.get('persona@example.com');
  assert.equal(contact.attributes.OCZ_CORSO_CONSENSO, true);
  assert.deepEqual(contact.listIds.sort(), [4, 50, 51]);
  assert(!p.calls.some(c => c.body?.unlinkListIds));
});

test('blocklisted contact: no course consent recorded, Brevo blocklist never lifted', async () => {
  const p = provider({ 'persona@example.com': { emailBlacklisted: true, attributes: {}, listIds: [4] } });
  const { route } = modules(liveEnv, p.fetchImpl);
  await post(route('ocz-signup'), form({ course: '1' }));
  const put = p.calls.find(c => c.method === 'PUT');
  assert.notEqual(put.body.attributes.OCZ_CORSO_CONSENSO, true);
  assert(!p.calls.some(c => c.body && 'emailBlacklisted' in c.body));
  assert(!(put.body.listIds ?? []).includes(51));
});

test('retry of the same request reuses idempotency key; changed payload with same id is rejected', async () => {
  let failEmail = true;
  const p = provider();
  const wrapped = async (url, opts) => (url.endsWith('/smtp/email') && failEmail ? new Response(null, { status: 503 }) : p.fetchImpl(url, opts));
  const { route } = modules(liveEnv, async (url, opts) => { const r = await wrapped(url, opts); if (url.endsWith('/smtp/email')) p.calls.push({ url, method: 'POST', body: JSON.parse(opts.body), failed: r.status !== 201 }); return r; });
  const signup = route('ocz-signup');
  const body = form();
  assert.equal((await post(signup, body)).status, 502);
  failEmail = false;
  assert.equal((await post(signup, body)).status, 200);
  const keys = p.calls.filter(c => c.url.endsWith('/smtp/email') && c.method === 'POST' && !c.body.scheduledAt).map(c => c.body.headers.idempotencyKey);
  assert.equal(new Set(keys).size, 1);
  assert.equal((await post(signup, { ...body, name: 'Altro' })).status, 409);
});

test('date change: old reminders cancelled, new reminders scheduled inside the Brevo window', async () => {
  // 31 January 2027 at 10:00 Rome: both reminders of the first date are within 72 hours.
  const now = Date.parse('2027-01-31T10:00:00+01:00');
  const p = provider();
  const { route, core, config } = modules(liveEnv, p.fetchImpl, now);
  const signup = route('ocz-signup');
  await post(signup, form({ startedAt: now - 5000 }));
  let state = JSON.parse(p.contacts.get('persona@example.com').attributes.OCZ_PROMEMORIA);
  assert.deepEqual(Object.keys(state).sort(), ['anteprima-1:giorno-prima', 'anteprima-1:ora-prima']);
  const scheduled = sends(p.calls).filter(c => c.body.scheduledAt);
  assert.equal(scheduled.length, 2);
  assert.equal(scheduled[0].body.scheduledAt, core.reminderTime(config.oczSession('anteprima-1'), 'giorno-prima').toISOString());
  assert.deepEqual(scheduled[0].body.tags, ['ocz', 'ocz-promemoria']);

  const r = await post(signup, form({ session: 'anteprima-2', startedAt: now - 5000 }));
  assert.equal((await r.json()).dateChanged, true);
  const deletes = p.calls.filter(c => c.method === 'DELETE').map(c => c.url.split('/').pop());
  assert.deepEqual(deletes.sort(), Object.values(state).map(s => s.batchId).sort());
  state = JSON.parse(p.contacts.get('persona@example.com').attributes.OCZ_PROMEMORIA);
  assert.deepEqual(Object.keys(state).sort(), ['anteprima-2:giorno-prima', 'anteprima-2:ora-prima']);
  assert.equal(JSON.parse(p.contacts.get('persona@example.com').attributes.OCZ_ISCRIZIONE).previousSession, 'anteprima-1');
});

test('reminder plan: nothing beyond 72 hours, nothing in the past, stable batch ids', () => {
  const { core, config } = modules({}, null);
  const session = config.oczSession('anteprima-1');
  const start = Date.parse(session.startsAt);
  assert.equal(core.planReminders('a@b.it', session, {}, start - 10 * 86_400_000).schedule.length, 0);
  const inside = core.planReminders('a@b.it', session, {}, start - 48 * 3_600_000);
  assert.equal(inside.schedule.length, 2);
  assert.deepEqual(core.planReminders('a@b.it', session, {}, start - 48 * 3_600_000).schedule.map(s => s.batchId), inside.schedule.map(s => s.batchId));
  assert.match(inside.schedule[0].batchId, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  const late = core.planReminders('a@b.it', session, {}, start - 2 * 3_600_000);
  assert.equal(late.schedule.map(s => s.kind).join(), 'ora-prima');
  assert.equal(core.planReminders('a@b.it', session, {}, start - 5 * 60_000).schedule.length, 0);
});

test('session closed 10 minutes before start', async () => {
  const p = provider();
  const { route } = modules(liveEnv, p.fetchImpl, Date.parse('2027-02-01T20:55:00+01:00'));
  const r = await post(route('ocz-signup'), form({ startedAt: Date.parse('2027-02-01T20:54:00+01:00') }));
  assert.equal(r.status, 409);
  assert.equal(p.calls.length, 0);
});

test('cancel: valid token unlinks only the OCZ list, cancels reminders, keeps other consents', async () => {
  const now = Date.parse('2027-01-31T10:00:00+01:00');
  const p = provider();
  const { route, core } = modules(liveEnv, p.fetchImpl, now);
  await post(route('ocz-signup'), form({ course: '1', startedAt: now - 5000 }));
  p.contacts.get('persona@example.com').listIds.push(4);
  const token = core.cancelToken(SECRET, 'persona@example.com', 'anteprima-1');
  const cancel = route('ocz-cancel');
  assert.equal((await post(cancel, { email: 'persona@example.com', session: 'anteprima-1', token: 'A'.repeat(43) })).status, 403);
  const r = await post(cancel, { email: 'persona@example.com', session: 'anteprima-1', token });
  assert.deepEqual(await r.json(), { success: true, cancelled: true, courseRevoked: false });
  const contact = p.contacts.get('persona@example.com');
  assert.deepEqual(contact.listIds.sort(), [4, 51]);
  assert.equal(contact.attributes.OCZ_STATO, 'annullato');
  assert.equal(contact.attributes.OCZ_CORSO_CONSENSO, true);
  assert.equal(p.calls.filter(c => c.method === 'DELETE').length, 2);
  const again = await post(cancel, { email: 'persona@example.com', session: 'anteprima-1', token, revokeCourse: true });
  assert.deepEqual(await again.json(), { success: true, cancelled: false, courseRevoked: true });
  assert.deepEqual(p.contacts.get('persona@example.com').listIds, [4]);
});

test('cron: requires the bearer secret, schedules reminders entering the window once', async () => {
  const now = Date.parse('2027-01-30T08:00:00+01:00');
  const p = provider({ 'persona@example.com': { attributes: { NOME: 'Prova', OCZ_STATO: 'iscritto', OCZ_DATA: 'anteprima-2' }, listIds: [50] } });
  const { route } = modules({ ...liveEnv, CRON_SECRET: 'c'.repeat(32) }, p.fetchImpl, now);
  const cron = route('ocz-reminders');
  assert.equal((await cron.GET(new Request('https://x/api/ocz-reminders'))).status, 401);
  assert.equal((await cron.GET(new Request('https://x/api/ocz-reminders', { headers: { authorization: 'Bearer wrong' } }))).status, 401);
  const auth = { headers: { authorization: `Bearer ${'c'.repeat(32)}` } };
  const first = await (await cron.GET(new Request('https://x/api/ocz-reminders', auth))).json();
  assert.deepEqual(first, { scheduled: 1, cancelled: 0, failed: 0 });
  const second = await (await cron.GET(new Request('https://x/api/ocz-reminders', auth))).json();
  assert.deepEqual(second, { scheduled: 0, cancelled: 0, failed: 0 });
});

test('cron is skipped outside live mode even with the secret', async () => {
  const p = provider();
  const { route } = modules({ VERCEL_ENV: 'preview', CRON_SECRET: 'c'.repeat(32) }, p.fetchImpl);
  const r = await route('ocz-reminders').GET(new Request('https://x', { headers: { authorization: `Bearer ${'c'.repeat(32)}` } }));
  assert.deepEqual(await r.json(), { skipped: 'mode' });
  assert.equal(p.calls.length, 0);
});

test('test addresses are flagged and emails escape user input', async () => {
  const p = provider();
  const { route } = modules({ ...liveEnv, OCZ_TEST_EMAILS: 'persona@example.com' }, p.fetchImpl);
  const r = await post(route('ocz-signup'), form({ name: '<b>x</b>' }));
  assert.equal((await r.json()).test, true);
  assert.equal(p.contacts.get('persona@example.com').attributes.OCZ_TEST, true);
  assert(!sends(p.calls)[0].body.htmlContent.includes('<b>x</b>'));
});

test('analytics is disabled on preview deployments', () => {
  const load = env => loadSource('src/config/analytics.ts', {}, { process: { env } });
  assert.equal(load({ NEXT_PUBLIC_GA_ENABLED: 'true', NEXT_PUBLIC_DEPLOYMENT_ENV: 'preview' }).analyticsConfig.isConfigured, false);
});

test('course interest: simulated in preview, live records consent and course list only', async () => {
  const body = () => ({ email: 'persona@example.com', name: 'Prova', consent: '1', requestId: randomUUID(), startedAt: Date.now() - 5000, website: '' });
  const pv = provider();
  const preview = modules({ ...liveEnv, VERCEL_ENV: 'preview' }, pv.fetchImpl).route('ocz-course-interest');
  assert.equal((await (await post(preview, body())).json()).simulated, true);
  assert.equal(pv.calls.length, 0);

  const p = provider({ 'persona@example.com': { attributes: {}, listIds: [4] } });
  const live = modules(liveEnv, p.fetchImpl).route('ocz-course-interest');
  for (const bad of [{ consent: '' }, { website: 'bot' }, { email: 'x' }]) assert.equal((await post(live, { ...body(), ...bad })).status, 400);
  assert.equal((await post(live, body())).status, 200);
  const contact = p.contacts.get('persona@example.com');
  assert.deepEqual(contact.listIds.sort(), [4, 51]);
  assert.equal(contact.attributes.OCZ_CORSO_CONSENSO, true);
  assert.equal(JSON.parse(contact.attributes.OCZ_CORSO_EVIDENZA).source, '/oltre-la-comfort-zone/corso');
  assert.equal(sends(p.calls).length, 0);
});

test('course interest never records consent for a blocklisted contact', async () => {
  const p = provider({ 'persona@example.com': { emailBlacklisted: true, attributes: {}, listIds: [] } });
  const live = modules(liveEnv, p.fetchImpl).route('ocz-course-interest');
  assert.equal((await post(live, { email: 'persona@example.com', consent: '1', requestId: randomUUID(), startedAt: Date.now() - 5000 })).status, 200);
  assert.equal(p.calls.filter(c => c.method !== 'GET').length, 0);
});

test('calendar: ics and Google links use the configured session times', () => {
  const { config } = modules({}, null);
  const session = config.oczSession('anteprima-1');
  const ics = config.sessionIcs(session, new Date('2026-12-30T10:00:00Z'));
  assert.match(ics, /DTSTART:20270201T200000Z\r\n/);
  assert.match(ics, /DTEND:20270201T204000Z\r\n/);
  assert.match(ics, /BEGIN:VALARM/);
  const google = new URL(config.googleCalendarUrl(session));
  assert.equal(google.searchParams.get('dates'), '20270201T200000Z/20270201T204000Z');
  assert.equal(config.sessionDaysLabel(), 'il 1° o il 2 febbraio');
});

test('whatsapp invitation carries the tracked landing link, no personal data', () => {
  const { config } = modules({}, null);
  const text = decodeURIComponent(new URL(config.whatsappShareUrl()).searchParams.get('text'));
  assert.match(text, /utm_source=whatsapp&utm_medium=messaging&utm_campaign=ocz_anteprime_2027&utm_content=invito_amico/);
  assert.deepEqual(config.oczUtmSources.map(s => s.source).join(), 'instagram,threads,linkedin_alessio,newsletter,gbp,whatsapp');
});

test('GA4 events fire only with Analytics configured and consent granted, without personal data', () => {
  const events = [];
  const load = (configured, consent) => loadSource('src/lib/ocz/track.ts', {
    '@/config/analytics': { analyticsConfig: { isConfigured: configured } },
    '@/config/ocz': modules({}, null).config,
    '@/lib/analytics/consent': { readAnalyticsConsent: () => (consent ? { status: consent } : null) },
  }, { window: { gtag: (...args) => events.push(args) } });
  assert.equal(load(false, 'granted').trackOcz('signup', { ocz_session: 'anteprima-1' }), false);
  assert.equal(load(true, 'denied').trackOcz('signup'), false);
  assert.equal(load(true, null).trackOcz('signup'), false);
  assert.equal(events.length, 0);
  const track = load(true, 'granted').trackOcz;
  for (const [event, name] of [['signup', 'ocz_signup'], ['dateSelect', 'ocz_date_select'], ['addToCalendar', 'ocz_add_to_calendar'], ['whatsappShare', 'ocz_whatsapp_share'], ['courseInterest', 'ocz_course_interest']]) {
    assert.equal(track(event, { ocz_session: 'anteprima-2' }), true);
    assert.equal(events.at(-1)[1], name);
  }
  for (const [, , params] of events) for (const key of ['email', 'name', 'requestId']) assert(!(key in params));
});

test('email drafts: co-branded, escaped, follow-up only as a draft with revocation notice', () => {
  const { core, config } = modules({}, null);
  const session = config.oczSession('anteprima-2');
  const confirmation = core.confirmationEmail({ name: 'A & B', session, siteUrl: 'https://morenofunari.it', cancel: 'https://morenofunari.it/x' });
  assert.match(confirmation.html, /Moreno Funari <span[^>]*>×<\/span> AleSeven/);
  assert.match(confirmation.html, /calendario\/anteprima-2\.ics/);
  assert.match(confirmation.text, /Ciao A & B,/);
  const follow = core.followUpEmail({ name: '', siteUrl: 'https://morenofunari.it', recordingUrl: null });
  assert.match(follow.html, /oltre-la-comfort-zone\/corso/);
  assert.match(follow.text, /revoca/);
  assert(!/€|prezzo/i.test(follow.html));
});

test('sitemap lists the OCZ pages only once published', async () => {
  const load = published => loadSource('src/app/sitemap.ts', {
    '@/config/giovani-atleti': { athletePublicationReady: false, athletePath: '/x' },
    '@/config/ocz': { oczConfig: { published, course: { path: '/oltre-la-comfort-zone/corso' } }, oczPath: '/oltre-la-comfort-zone' },
    '@/config/seo': { toAbsoluteUrl: p => 'https://morenofunari.it' + p },
    '@/lib/blog/blog-content': { getPublishedBlogPosts: async () => [] },
    '@/lib/blog/blog-date': { editorialDateToIso: x => x },
  });
  assert.equal((await load(false).default()).filter(e => e.url.includes('comfort')).length, 0);
  assert.equal((await load(true).default()).filter(e => e.url.includes('comfort')).length, 2);
});
