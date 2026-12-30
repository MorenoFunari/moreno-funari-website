# OCZ-01 · Oltre la Comfort Zone: anteprime gratuite

Stato: **anteprima di lavoro sul branch `feature/ocz-01`, non pubblicata.** Nessun merge su `main` prima della call del 7/1/2027 e dell'approvazione di Moreno e Alessio.

## Architettura

| Elemento | File |
|---|---|
| Configurazione centrale (titolo, date, orari, link YouTube, relatori, testi privacy, interruttore `published`) | `src/config/ocz.ts` |
| Landing | `src/app/oltre-la-comfort-zone/page.tsx` e il modulo `ocz-signup-form.tsx` |
| Conferma | `src/app/oltre-la-comfort-zone/grazie/page.tsx` (noindex) |
| Annullamento da link firmato | `src/app/oltre-la-comfort-zone/annulla/` (noindex) |
| Informativa dedicata, **bozza** | `src/app/oltre-la-comfort-zone/privacy/page.tsx` |
| Logica senza rete: modalità, piano promemoria, token, email | `src/lib/ocz/core.ts` |
| Chiamate Brevo | `src/lib/ocz/brevo.ts` |
| API | `src/app/api/ocz-signup`, `ocz-cancel`, `ocz-reminders` (cron) |
| Articoli SEO, `draft: true` | `content/blog/come-uscire-dalla-comfort-zone.mdx`, `content/blog/cambiare-lavoro-a-50-anni.mdx` |
| Test | `tests/ocz.test.mjs` |

I valori segnati `confirmed: false` compaiono nelle anteprime come «da confermare». L'elenco di ciò che blocca la pubblicazione è generato da `oczPublicationBlockers()` e mostrato nella barra in alto della landing.

## Protezioni dell'anteprima

- **Iscrizioni.** In un deployment Vercel Preview la modalità è sempre `simulated`: il modulo valida i dati ma non salva nulla e non invia email, qualunque variabile sia impostata. Inoltre `brevoApiKey()` non restituisce la chiave in Preview.
- **Indicizzazione.** Le Preview ricevono l'header `X-Robots-Tag: noindex, nofollow`. Le pagine OCZ sono `noindex` finché `published` è `false`, e la landing entra nella sitemap solo con `published: true`.
- **Analytics.** GA4 è disattivato nelle build Preview (`NEXT_PUBLIC_DEPLOYMENT_ENV=preview`), anche se `NEXT_PUBLIC_GA_ENABLED` è impostata per Preview. L'evento `ocz_signup` parte solo se l'iscrizione è reale, non di prova e con consenso analytics.
- **Produzione.** In produzione le pagine OCZ rispondono 404 finché `published` è `false`, e le API rispondono 403 finché `OCZ_SIGNUP_MODE` non vale `live`.
- **Bozze del blog.** Sono visibili in sviluppo e nelle Preview, mai in produzione.

## Flussi

**Iscrizione** (`POST /api/ocz-signup`, JSON)
- Validazione lato server: email, nome, data, presa visione privacy, consenso corso `""|"1"`, `requestId` UUIDv4, tempo di compilazione, honeypot, UTM in whitelist.
- Iscrizioni chiuse 10 minuti prima dell'inizio.
- La stessa richiesta riprovata riusa la stessa chiave di idempotenza Brevo.
- Lo stesso id con dati diversi riceve 409.

**Cambio data.** Si fa iscrivendosi di nuovo con la stessa email: i promemoria della data precedente vengono annullati (`DELETE /smtp/email/{batchId}`) e l'evidenza registra `previousSession`.

**Promemoria.** Sono email di servizio transazionali, programmate con `scheduledAt`. Brevo accetta la programmazione solo fino a 72 ore prima: l'iscrizione programma quelli già nella finestra, il cron giornaliero (`vercel.json`, 07:00 UTC) quelli che vi entrano. Il `batchId` è deterministico, quindi riprovare non duplica gli invii. Non si usano campagne marketing, perché una disiscrizione da campagna toccherebbe anche PASSO e CONFRONTO.

**Annullamento.** Avviene dal link nell'email di conferma: email e token HMAC sono nel frammento `#`, quindi non arrivano nei log.
- Rimuove il contatto solo dalla lista OCZ e cancella i promemoria.
- Su richiesta esplicita revoca il consenso corso.
- Altre liste, consensi e disiscrizioni Brevo non vengono toccati.

**Consenso corso.** È facoltativo, separato e non preselezionato. Viene registrato con evidenza (`OCZ_CORSO_EVIDENZA`) e lista dedicata. Una casella non spuntata non revoca mai un consenso precedente, e un contatto in blocklist non riceve mai il consenso.

## Variabili d'ambiente (solo Production, alla pubblicazione)

| Variabile | Uso |
|---|---|
| `OCZ_SIGNUP_MODE` | `live` per aprire le iscrizioni. Assente = chiuse. |
| `OCZ_BREVO_LIST_ID` | Lista «OCZ — Iscritti anteprime» |
| `OCZ_BREVO_COURSE_LIST_ID` | Lista consenso corso, diversa dalla precedente |
| `OCZ_LINK_SECRET` | Almeno 32 caratteri, firma i link di annullamento |
| `OCZ_TEST_EMAILS` | Indirizzi autorizzati per le prove, separati da virgola; segnati `OCZ_TEST` |
| `OCZ_SITE_URL` | Facoltativa; predefinito https://morenofunari.it |
| `CRON_SECRET` | Protegge `/api/ocz-reminders` (Vercel lo invia come Bearer) |

Si riusano anche `BREVO_API_KEY` e `BREVO_SENDER_EMAIL`, già presenti.

## Predisposizione Brevo (da fare alla pubblicazione)

1. Creare due liste nella cartella «Moreno Funari | Mental Coach»: «OCZ — Iscritti anteprime» e «OCZ — Interesse corso».
2. Creare questi attributi contatto:
   - `OCZ_DATA`, testo;
   - `OCZ_STATO`, testo;
   - `OCZ_TEST`, booleano;
   - `OCZ_ISCRIZIONE`, testo;
   - `OCZ_PROMEMORIA`, testo;
   - `OCZ_CORSO_CONSENSO`, booleano;
   - `OCZ_CORSO_EVIDENZA`, testo.
3. Da verificare nel pannello Brevo prima del via:
   - se le email transazionali rientrano nel limite di 300 al giorno del piano gratuito;
   - come si comportano le disiscrizioni transazionali rispetto a quelle marketing;
   - la cancellazione dei batch programmati.

## Link UTM

`oczTrackedUrl(source)` genera i link con `utm_campaign=ocz_anteprime_2027` per `instagram`, `threads`, `linkedin_alessio`, `newsletter` e `gbp`.

## Pubblicazione

1. Confermare in `src/config/ocz.ts` titolo, date, orari, link YouTube, aree dell'esercizio, registrazione e testi dei relatori.
2. Validare l'informativa e i testi delle caselle (`privacy.status: "approvata"`) e aggiornare l'informativa generale del sito.
3. Predisporre Brevo e le variabili Production, poi fare una prova reale solo con indirizzi in `OCZ_TEST_EMAILS`.
4. Impostare `published: true`, ritirare la bozza degli articoli e fare il merge solo con autorizzazione.

**Ripristino:** togliere `OCZ_SIGNUP_MODE` (iscrizioni chiuse subito) oppure riportare `published: false` e ridistribuire.
