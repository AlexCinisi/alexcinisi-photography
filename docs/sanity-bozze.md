# Testi in Sanity come bozze

`scripts/sanity-bozze.mjs` scrive in Sanity **solo bozze**. Pubblica Alex, da Studio.

## Il giro

| Passo | Comando | Cosa fa |
|---|---|---|
| 1 | `node scripts/sanity-bozze.mjs leggi` | Scarica i documenti in `.sanity-bozze/copie/`, fuori da git. È la copia di sicurezza: sul piano Free la cronologia di Sanity dura 3 giorni |
| 2 | `node scripts/sanity-bozze.mjs prova <file>` | Mostra "oggi → nuovo", gli avvisi e gli errori. Non scrive niente |
| 3 | Alex dice sì alla tabella | |
| 4 | `node scripts/sanity-bozze.mjs scrivi <file>` | Crea le bozze, le rilegge e stampa il link a Studio |
| 5 | Alex rilegge e pubblica, o butta la bozza | Poi si rifà `leggi`: fino ad allora i controlli sui doppioni contano ancora le bozze di prima |

`leggi`, `prova` e `alt` funzionano senza chiave. `scrivi` vuole `SANITY_BOZZE_TOKEN` in `.env.local`.

I file con le modifiche stanno in `.sanity-bozze/`, che git ignora. Il repo è pubblico: niente bozze di testi qui.

## Correggere testi: un file `.json`

```json
[
  {
    "documento": "slug-o-id",
    "modifiche": [
      { "campo": "metaTitle", "oggi": "Testo di oggi", "nuovo": "Testo nuovo" },
      { "campo": "faqs[a1b2c3].answer", "oggi": "avaible", "nuovo": "available", "parte": true },
      { "campo": "pillars[a1b2c3].quote", "oggi": "Testo di oggi", "svuota": true },
      { "campo": "seoContent[a1b2c3]", "oggi": "my venue guides", "link": "https://example.com/pagina" },
      { "campo": "faqs[d4e5f6]", "oggi": { "question": "Domanda", "answer": "Risposta" }, "togli": true }
    ]
  }
]
```

- Fra parentesi quadre c'è la `_key` dell'elemento, che si legge nella copia.
- `oggi` è obbligatorio. Se in Sanity c'è altro, la voce si salta e viene detto. Per un campo vuoto si scrive `""`.
- `parte` cambia solo quel pezzo di testo, che deve comparire una volta sola. Nei paragrafi salva grassetti e link.
- `link` collega parole che ci sono già in un paragrafo, scritte in `oggi`: devono comparire una volta sola e non essere già in un link. Il testo non cambia. L'indirizzo si scrive intero.
- In `togli`, `oggi` è il testo intero, per un paragrafo. Per gli altri elementi può essere il riferimento della foto o alcuni campi.

## Un documento nuovo: un file `.md`

Valgono i tipi `journalPost`, `locationPage` e `testimonial`. Le landing sono pagine uniche, con un modello ciascuna: qui si correggono i testi di quelle che ci sono, una nuova vuole prima il codice. I nomi dei campi sono quelli degli schemi.

```markdown
---
tipo: journalPost
title: Titolo
slug: titolo-della-storia
coupleName: Nome & Nome
location: Venue, Città
locationRef: slug-della-location
date: 2026-06-12
tags: Film + Digital, Sicily
vendorCredits:
- role: Planner | name: Nome | url: https://example.com
---
## Un sottotitolo

Un paragrafo con **grassetto**, *corsivo* e [un link](https://example.com).
```

- Il testo accetta `##`, `###`, `####`, `>`, elenchi con `-` e `1.`, una voce per riga. Il resto dà errore.
- Se il tipo ha più campi di testo lungo, una riga `=== nomeDelCampo ===` dice dove va quello che segue.
- I link si scrivono interi, anche quelli verso pagine del sito.
- Le foto le carica Alex nella bozza.

## Gli alt

`node scripts/sanity-bozze.mjs alt <slug>` scarica le miniature delle foto senza alt e prepara `alt.txt`. Si scrive un alt dopo ogni freccia, solo con quello che si vede, poi `prova` e `scrivi` su quel file.

Se la bozza l'ha aperta Alex, per esempio per caricare le foto, si aggiunge `--sulla-bozza` a ogni comando, dopo un `leggi` nuovo: cambia solo i campi nominati.

## Cosa ferma la scrittura

- Un documento cambiato dopo `leggi` o dopo `prova`, o un file cambiato dopo `prova`.
- Una bozza aperta da Alex, senza `--sulla-bozza`.
- Un campo che non è nello schema, uno slug da cambiare, un campo obbligatorio svuotato.
- Un segnaposto `[DA VERIFICARE` o `[ALEX`.
- Se li aggiunge il testo nuovo: una parola vietata, "24 hours", un prezzo, in qualsiasi valuta, che non c'è in nessun testo pubblicato, il nome del sito in un title (non vale per home, landing delle ads e guida, dove il codice non lo aggiunge).
- Title, description o alt uguali a quelli di un'altra pagina o foto, bozze comprese; un alt che comincia con "A photo of".

Il testo di una recensione si riporta fedele: lì si ferma solo sui segnaposto.

## Cosa non fa

Non pubblica, non ritira, non cancella e non cambia mai un documento online. Tutte le scritture passano da `soloBozze()`, che accetta solo creazioni e modifiche su id `drafts.…`.

Serve perché la chiave, da sola, potrebbe pubblicare: sul piano Free le chiavi sono solo Editor o Viewer, e il ruolo limitato alle bozze parte dal piano Growth ([ruoli](https://www.sanity.io/docs/content-lake/roles-concepts), letto il 28/12/2026).

## Tornare indietro

- **Prima di pubblicare:** in Studio Alex butta la bozza. La pagina online non è mai cambiata.
- **Dopo aver pubblicato:** il testo di prima è nella copia fatta con `leggi`. Un testo cambiato o svuotato si rimette con un file `.json` che scambia "oggi" e "nuovo".
- **Un elemento tolto con `togli`** (una FAQ, un paragrafo, una foto) si rimette a mano in Studio, copiandolo dalla copia: lo script non aggiunge elementi agli elenchi.

## Le prove

`node --test scripts/sanity-bozze.test.mjs`. Il dataset vero non si tocca: il client parla con un finto Sanity sul computer, che accetterebbe qualsiasi operazione.
