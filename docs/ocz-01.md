# OCZ-01 · Oltre la Comfort Zone: anteprime gratuite

Stato: **anteprima di lavoro sul branch `feature/ocz-01`, non pubblicata.** Nessun merge su `main` prima della call del 7/1/2027 e dell'approvazione di Moreno e Alessio.

## Architettura

| Elemento | File |
|---|---|
| Configurazione centrale (titolo, date, orari, link YouTube, relatori, testi privacy, interruttore `published`) | `src/config/ocz.ts` |
| Landing | `src/app/oltre-la-comfort-zone/page.tsx` e il modulo `ocz-signup-form.tsx` |
| Testata co-brandizzata «Moreno Funari × AleSeven» | `src/app/oltre-la-comfort-zone/co-brand.tsx` (logo AleSeven: segnaposto finché non è autorizzato e ricevuto) |
| Conferma, con calendario (.ics e Google) e invito WhatsApp | `src/app/oltre-la-comfort-zone/grazie/` (noindex) |
| File calendario | `src/app/oltre-la-comfort-zone/calendario/[session]/route.ts` |
| Corso e lista d'attesa «Avvisami» | `src/app/oltre-la-comfort-zone/corso/` e `src/app/api/ocz-course-interest` |
| Modelli email in bozza (revisione interna, mai in produzione) | `/oltre-la-comfort-zone/email` |
| Immagini di condivisione e dati strutturati Event/Course | `src/lib/ocz/og-image.tsx`, `src/lib/ocz/structured-data.ts` |
| Eventi GA4 | `src/lib/ocz/track.ts` |
| Link dalla home e dal blog (visibili solo dove la pagina esiste) | `src/components/ocz/ocz-teaser.tsx` |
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

**Eventi GA4.** Partono solo con Analytics configurato e consenso cookie concesso, e mai nelle Preview:
- `ocz_signup`: iscrizione reale, non di prova;
- `ocz_date_select`;
- `ocz_add_to_calendar`, con `method` ics o google;
- `ocz_whatsapp_share`;
- `ocz_course_interest`.

I parametri non contengono dati personali.

**Email.** Ci sono quattro modelli:
- conferma, promemoria del giorno prima e promemoria dell'ora prima, inviati dal sito come email di servizio;
- email dopo la diretta (registrazione e invito al corso): **solo bozza**, nessun invio dal sito. È riservata a chi ha `OCZ_CORSO_CONSENSO`, ed è da caricare in Brevo dopo l'approvazione dei testi e della privacy.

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

1. Creare due liste nella cartella «Moreno Funari | Mental Coach»: «OCZ — Iscritti anteprime» e «OCZ — Interessati corso». La seconda raccoglie sia la casella facoltativa dell'iscrizione sia la lista d'attesa del corso.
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

`oczTrackedUrl(source)` genera i link con `utm_campaign=ocz_anteprime_2027`:

| Sorgente | `utm_medium` |
|---|---|
| `instagram` | social |
| `threads` | social |
| `linkedin_alessio` | social |
| `newsletter` | email |
| `gbp` | organic |
| `whatsapp` | messaging |

L'invito WhatsApp della pagina di ringraziamento usa `utm_content=invito_amico`. I link interni dalla home e dal blog non hanno UTM.

## Pubblicazione

1. Confermare in `src/config/ocz.ts` titolo, date, orari, link YouTube, aree dell'esercizio, registrazione e testi dei relatori.
2. Validare l'informativa e i testi delle caselle (`privacy.status: "approvata"`) e aggiornare l'informativa generale del sito.
3. Predisporre Brevo e le variabili Production, poi fare una prova reale solo con indirizzi in `OCZ_TEST_EMAILS`.
4. Impostare `published: true`, ritirare la bozza degli articoli e fare il merge solo con autorizzazione.

**Ripristino:** togliere `OCZ_SIGNUP_MODE` (iscrizioni chiuse subito) oppure riportare `published: false` e ridistribuire.

## Identità condivisa e materiali visivi (30/12/2026)

**Loghi.** La testata affianca, su riquadri identici, il logo verticale MF del sito e il logo ufficiale AleSeven. Quest'ultimo è il file originale preso da aleseven.it (`public/images/ocz/aleseven-logo.jpg`), solo ridimensionato. Nelle Preview il logo AleSeven è visibile; in produzione compare solo quando `aleSevenLogoAuthorized` vale `true`, cioè dopo la conferma scritta di Alessio. Fino ad allora al suo posto c'è la sola parola «AleSeven».

**Immagini evocative.** Vengono da Wikimedia Commons, licenza CC BY-SA 4.0. Sono ridimensionate senza altre modifiche e il credito resta visibile accanto a ciascuna:

| Immagine | File | Autore | Fonte |
|---|---|---|---|
| Hero, sentiero nella nebbia | `sentiero-nebbia.jpg` | Jakub Hałun | [File:20200809 Ścieżka rowerowa nad Wisłą w Krakowie, w porannej mgle 0610 3487.jpg](https://commons.wikimedia.org/wiki/File:20200809_%C5%9Acie%C5%BCka_rowerowa_nad_Wis%C5%82%C4%85_w_Krakowie,_w_porannej_mgle_0610_3487.jpg) |
| Corso, sentiero verso l'alba | `sentiero-alba.jpg` | Diego Delso | [File:Hochries, Alpes del Chiemgau, Alemania, 2024-10-19, DD 34-36 HDR.jpg](https://commons.wikimedia.org/wiki/File:Hochries,_Alpes_del_Chiemgau,_Alemania,_2024-10-19,_DD_34-36_HDR.jpg) |

**Sostituzione prevista (31/12/2026, da completare).** Le foto Wikimedia vanno sostituite con immagini utilizzabili commercialmente senza attribuzione. Scelte da ISO Republic, licenza CC0 («free for personal and commercial use… without purchase, permission, or giving attribution», https://isorepublic.com/license/), verificata sulla pagina di ciascuna foto («CC0. No attribution.»):

| Uso | Foto | Pagina | Dimensioni originali |
|---|---|---|---|
| Hero landing e ringraziamento | Misty Landscape | https://isorepublic.com/photo/misty-landscape/ | 5000 × 3333 |
| Hero corso | Winding Road Forest | https://isorepublic.com/photo/winding-road-forest/ | 4460 × 2973 |
| Alternativa | Morning Mist | https://isorepublic.com/photo/morning-mist/ | 5026 × 3353 |

Il download automatico dei file originali non è stato eseguito. Dopo la sostituzione, il credito visibile va rimosso; fonte, licenza e data di download restano in questa tabella. Unsplash, Pexels e StockSnap rispondono con una verifica anti-bot, che non è stata aggirata.

**Testata e footer.** Le pagine sotto `/oltre-la-comfort-zone` non mostrano l'header, il menu e il footer standard del sito (`SiteChromeGate` in `src/components/layout/site-shell.tsx`, attivo solo finché `oczVisible()`). Al loro posto: la testata co-brand (`layout.tsx`), con i loghi che riportano alla landing, e un footer con anteprima, corso, privacy delle anteprime, annullamento, Privacy e Cookie Policy del sito, P.IVA e preferenze cookie.

Le immagini di condivisione social non usano foto: mostrano i due loghi a pari dimensione.

**Relatori.** Sono presentati in ordine alfabetico, con riquadri foto identici. La foto di Alessio resta vuota finché non arriva un ritratto reale e autorizzato: verticale 4:5, almeno 1200 × 1500 px, non ritoccato con AI. Le foto presenti su aleseven.it non sono usate, perché manca un'autorizzazione all'uso.

**Voce.** I testi sono scritti al plurale («Abbiamo pensato», «Ti accompagneremo», «Insieme») e le email sono firmate «Alessio e Moreno».
