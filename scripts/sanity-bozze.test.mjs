/**
 * Prove di sanity-bozze: node --test scripts/sanity-bozze.test.mjs
 *
 * Il dataset vero non si tocca: il client parla con un finto Sanity su 127.0.0.1, che
 * applica le modifiche con il motore di Sanity stessa e accetta qualsiasi operazione.
 * Se una pubblicazione o una cancellazione non passa, l'ha fermata lo script.
 */

import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, beforeEach, test } from 'node:test';
import { createClient } from '@sanity/client';
import { Mutation } from '@sanity/mutator';
import { main, soloBozze } from './sanity-bozze.mjs';
import { daMarkdown } from './sanity-bozze-testo.mjs';

const SEGRETO = 'sk-finto-da-non-stampare';
const LOC = 'aaaa-location';
const STORIA = 'bbbb-storia';

const span = (_key, text, marks = []) => ({ _key, _type: 'span', marks, text });
const foto = (n, resto = {}) => ({ _type: 'image', asset: { _type: 'reference', _ref: `image-${String(n).repeat(8)}-300x200-jpg` }, ...resto });
const documenti = () => [
  {
    _id: LOC, _type: 'locationPage', _rev: 'r1', _createdAt: '2026-01-01T00:00:00Z', _updatedAt: '2026-01-01T00:00:00Z', _system: { base: { id: LOC, rev: 'r0' } },
    title: 'Castle Wedding Photographer', slug: { _type: 'slug', current: 'castle' }, venueName: 'Castle', city: 'Trabia',
    metaTitle: 'Castle Wedding Photographer | Alex Cinisi', metaDescription: 'A stunning castle.', investmentPrice: '€ 2,500',
    heroImage: foto(1, { alt: 'The castle at dusk', hotspot: { _type: 'sanity.imageHotspot', x: 0.4, y: 0.6, width: 1, height: 1 } }),
    venueIntroText: [
      { _key: 'p1', _type: 'block', style: 'normal', markDefs: [], children: [span('s1', 'Couples find they way here.')] },
      { _key: 'p2', _type: 'block', style: 'normal', markDefs: [{ _key: 'l1', _type: 'link', href: 'https://example.com' }], children: [span('s2', 'Sea ClubTerrasini and '), span('s3', 'the garden', ['strong', 'l1'])] },
    ],
    faqs: [
      { _key: 'f1', question: 'Can we dance?', answer: 'Until 2 AM.' },
      { _key: 'f2', question: 'Can we dance?', answer: 'Yes, avaible all night.' },
      { _key: 'f3', question: 'Rain?', answer: 'Covered spaces.' },
    ],
    galleryImages: [{ _key: 'g1', image: foto(2) }, { _key: 'g2', image: foto(3) }, { _key: 'g3', image: foto(4, { alt: 'Already described' }) }],
    pillars: [{ _key: 'q1', number: '01', title: 'One', quote: 'Fake', quoteAuthor: 'Nobody' }],
  },
  {
    _id: STORIA, _type: 'journalPost', _rev: 'r1', title: 'Lucy & Marcello', slug: { _type: 'slug', current: 'lucy' }, coupleName: 'Lucy & Marcello', location: 'Terrasini', category: 'wedding',
    metaTitle: 'Lucy & Marcello', heroImage: foto(5), gallery: [{ _key: 'h1', ...foto(6) }],
  },
  { _id: 'cccc-recensione', _type: 'testimonial', _rev: 'r1', coupleName: 'Gaia V.', quote: 'Bravo.', source: 'Google', sourceUrl: 'https://example.com', reviewDate: '2024-10-09' },
];

let server, porta, lago, ricevute, contatore, primaDiScrivere;
before(async () => {
  server = createServer(async (richiesta, risposta) => {
    const url = new URL(richiesta.url, 'http://x');
    const autorizzata = richiesta.headers.authorization === `Bearer ${SEGRETO}`;
    const manda = (corpo, stato = 200) => {
      risposta.writeHead(stato, { 'content-type': 'application/json' });
      risposta.end(JSON.stringify(corpo));
    };
    const visibili = [...lago.values()].filter((d) => autorizzata || !d._id.startsWith('drafts.'));
    if (url.pathname.includes('/data/doc/')) {
      const id = decodeURIComponent(url.pathname.split('/').pop());
      return manda({ documents: visibili.filter((d) => d._id === id) });
    }
    if (url.pathname.includes('/data/query/')) return manda({ result: visibili, ms: 1, query: '' });
    let testo = '';
    for await (const pezzo of richiesta) testo += pezzo;
    if (!autorizzata) return manda({ error: { description: `no ${richiesta.headers.authorization}` } }, 401);
    const { mutations } = JSON.parse(testo);
    primaDiScrivere?.();
    ricevute.push(...mutations);
    contatore += 1;
    const _rev = `tx${contatore}`;
    for (const mutazione of mutations) {
      const [[tipo, corpo]] = Object.entries(mutazione);
      const id = corpo._id ?? corpo.id;
      const attuale = lago.get(id);
      if (tipo === 'create' && attuale) return manda({ error: { description: `il documento ${id} esiste già`, type: 'mutationError' } }, 409);
      if (corpo.ifRevisionID && attuale?._rev !== corpo.ifRevisionID) return manda({ error: { description: 'revisione diversa', type: 'mutationError' } }, 409);
      const { ifRevisionID, ...patch } = corpo;
      const dopo = tipo === 'create' ? structuredClone(corpo) : new Mutation({ mutations: [{ [tipo]: patch }] }).apply(structuredClone(attuale));
      if (dopo) lago.set(id, { ...dopo, _rev, _updatedAt: '2026-12-28T00:00:00Z' });
      else lago.delete(id);
    }
    return manda({ transactionId: _rev, results: [] });
  });
  await new Promise((pronto) => server.listen(0, '127.0.0.1', pronto));
  porta = server.address().port;
});
after(() => server.close());

let cartella, uscita;
beforeEach(() => {
  lago = new Map(documenti().map((d) => [d._id, d]));
  ricevute = [];
  contatore = 0;
  primaDiScrivere = undefined;
  cartella = mkdtempSync(join(tmpdir(), 'bozze-'));
  uscita = '';
});

let orologio = Date.parse('2026-12-28T10:00:00Z');
const lancia = (argomenti, { chiave = true } = {}) => main(argomenti, {
  client: createClient({ projectId: 'finto', dataset: 'prova', apiVersion: '2026-03-01', useCdn: false, useProjectHostname: false, apiHost: `http://127.0.0.1:${porta}`, token: chiave ? SEGRETO : undefined, maxRetries: 0 }),
  chiave, segreto: chiave ? SEGRETO : undefined, progetto: 'finto', dataset: 'prova', cartella,
  adesso: () => new Date((orologio += 1000)),
  stampa: (testo) => { uscita += `${testo}\n`; },
  scarica: async (url) => Buffer.from(url),
});
const file = (nome, contenuto) => {
  const percorso = join(cartella, nome);
  writeFileSync(percorso, typeof contenuto === 'string' ? contenuto : JSON.stringify(contenuto));
  return percorso;
};
const modifiche = (...voci) => file('m.json', { documento: 'castle', modifiche: voci });
const bozza = (id = LOC) => lago.get(`drafts.${id}`);
const senzaSistema = ({ _id, _rev, _updatedAt, _createdAt, _system, ...resto }) => resto;
/** leggi → prova → scrivi; restituisce il codice dell'ultimo passo riuscito. */
async function giro(percorso, ...opzioni) {
  assert.equal(await lancia(['leggi']), 0, uscita);
  const esito = await lancia(['prova', percorso, ...opzioni]);
  assert.equal(ricevute.length, 0, '"prova" ha scritto qualcosa');
  if (esito === 1) return 1;
  return lancia(['scrivi', percorso, ...opzioni]);
}
/** La prova deve fermarsi, e scrivi anche se lanciato lo stesso. */
async function fermato(percorso, motivo, ...opzioni) {
  uscita = '';
  assert.equal(await giro(percorso, ...opzioni), 1, uscita);
  assert.match(uscita, motivo);
  assert.equal(await lancia(['scrivi', percorso, ...opzioni]), 1);
  assert.equal(ricevute.length, 0);
}

test('passano solo create e patch su drafts.', () => {
  const rifiutate = [
    [{ create: { _id: LOC, _type: 'locationPage' } }],
    [{ create: { _id: `versions.r1.${LOC}`, _type: 'locationPage' } }],
    [{ create: { _id: 'drafts.', _type: 'locationPage' } }],
    [{ create: { _type: 'locationPage' } }],
    [{ createOrReplace: { _id: `drafts.${LOC}`, _type: 'locationPage' } }],
    [{ createIfNotExists: { _id: `drafts.${LOC}`, _type: 'locationPage' } }],
    [{ delete: { id: `drafts.${LOC}` } }],
    [{ delete: { id: LOC } }],
    [{ patch: { id: LOC, ifRevisionID: 'r1', set: { title: 'x' } } }],
    [{ patch: { query: '*', ifRevisionID: 'r1', set: { title: 'x' } } }],
    [{ patch: { id: `drafts.${LOC}`, set: { title: 'x' } } }],
    [{ patch: { id: `drafts.${LOC}`, ifRevisionID: 'r1', query: '*', set: {} } }],
    [{ patch: { id: `drafts.${LOC}`, ifRevisionID: 'r1', set: {} } }, { delete: { id: LOC } }],
    [{ create: { _id: `drafts.${LOC}` }, delete: { id: LOC } }],
    [],
  ];
  for (const mutazioni of rifiutate) assert.throws(() => soloBozze(mutazioni), JSON.stringify(mutazioni));
  soloBozze([{ create: { _id: `drafts.${LOC}`, _type: 'locationPage' } }]);
  soloBozze([{ patch: { id: `drafts.${LOC}`, ifRevisionID: 'r1', set: { title: 'x' } } }]);
});

test('nel codice non c\'è un\'altra strada per scrivere', () => {
  const codice = ['', '-schema', '-testo'].map((n) => readFileSync(new URL(`./sanity-bozze${n}.mjs`, import.meta.url), 'utf8')).join('\n');
  assert.equal(codice.match(/client\s*\.\s*mutate\(/g).length, 1);
  assert.doesNotMatch(codice, /\.(?:delete|createOrReplace|createIfNotExists|transaction|commit|action|request|patch|create)\(/);
  assert.doesNotMatch(codice, /sanity\.action|document\.publish/);
});

test('sostituisce, svuota e toglie: il resto è identico e la pagina online non cambia', async () => {
  const prima = structuredClone(lago.get(LOC));
  const esito = await giro(modifiche(
    { campo: 'metaTitle', oggi: 'Castle Wedding Photographer | Alex Cinisi', nuovo: 'Castle Wedding Photographer' },
    { campo: 'faqs[f1]', oggi: { question: 'Can we dance?', answer: 'Until 2 AM.' }, togli: true },
    { campo: 'faqs[f2].answer', oggi: 'avaible', nuovo: 'available', parte: true },
    { campo: 'pillars[q1].quote', oggi: 'Fake', svuota: true },
    { campo: 'venueIntroText[p1]', oggi: 'Couples find they way here.', nuovo: 'Couples find their way here.' },
    { campo: 'venueIntroText[p2]', oggi: 'ClubTerrasini', nuovo: 'Club Terrasini', parte: true },
    { campo: 'galleryImages[g3]', oggi: 'image-44444444-300x200-jpg', togli: true },
  ));
  assert.equal(esito, 0, uscita);
  const atteso = structuredClone(prima);
  atteso.metaTitle = 'Castle Wedding Photographer';
  atteso.faqs.splice(0, 1);
  atteso.faqs[0].answer = 'Yes, available all night.';
  delete atteso.pillars[0].quote;
  atteso.venueIntroText[0].children[0].text = 'Couples find their way here.';
  atteso.venueIntroText[1].children[0].text = 'Sea Club Terrasini and ';
  atteso.galleryImages.splice(2, 1);
  assert.deepEqual(senzaSistema(bozza()), senzaSistema(atteso));
  assert.deepEqual(lago.get(LOC), prima);
  assert.match(uscita, /bozza scritta e riletta · pagina online invariata/);
});

test('la nostra bozza si aggiorna; quella toccata da Alex no', async () => {
  assert.equal(await giro(modifiche({ campo: 'city', oggi: 'Trabia', nuovo: 'Trabia, Palermo' })), 0, uscita);
  ricevute = [];
  const secondo = modifiche({ campo: 'venueName', oggi: 'Castle', nuovo: 'The Castle' });
  assert.equal(await giro(secondo), 0, uscita);
  assert.equal(bozza().city, 'Trabia, Palermo');
  assert.equal(bozza().venueName, 'The Castle');
  assert.ok(ricevute.every((m) => m.patch));

  lago.set(`drafts.${LOC}`, { ...bozza(), region: 'Alex', _rev: 'alex' });
  ricevute = [];
  await fermato(modifiche({ campo: 'city', oggi: 'Trabia, Palermo', nuovo: 'Trabia' }), /già una bozza di Alex/);
});

test('con --sulla-bozza cambia solo il campo nominato, e solo se la copia è fresca', async () => {
  const diAlex = { ...structuredClone(lago.get(LOC)), _id: `drafts.${LOC}`, _rev: 'alex', region: 'Scritto da Alex' };
  lago.set(diAlex._id, diAlex);
  const m = modifiche({ campo: 'galleryImages[g1].image.alt', oggi: '', nuovo: 'x'.repeat(130) });
  assert.equal(await giro(m, '--sulla-bozza'), 0, uscita);
  const atteso = structuredClone(diAlex);
  atteso.galleryImages[0].image.alt = 'x'.repeat(130);
  assert.deepEqual(senzaSistema(bozza()), senzaSistema(atteso));

  lago.set(`drafts.${LOC}`, { ...bozza(), region: 'Ancora Alex', _rev: 'alex2' });
  assert.equal(await lancia(['prova', m, '--sulla-bozza']), 1);
  assert.match(uscita, /cambiata dopo "leggi"/);
});

test('se Alex apre una bozza fra prova e scrivi, non viene sovrascritta', async () => {
  const m = modifiche({ campo: 'city', oggi: 'Trabia', nuovo: 'Palermo' });
  await lancia(['leggi']);
  assert.equal(await lancia(['prova', m]), 0, uscita);
  lago.set(`drafts.${LOC}`, { ...structuredClone(lago.get(LOC)), _id: `drafts.${LOC}`, _rev: 'alex', region: 'Alex' });
  assert.equal(await lancia(['scrivi', m]), 1);
  assert.equal(bozza()._rev, 'alex');
  assert.equal(ricevute.length, 0);
});

test('se Alex salva nell\'istante della scrittura, vince il suo lavoro', async () => {
  const m = modifiche({ campo: 'city', oggi: 'Trabia', nuovo: 'Palermo' });
  const diAlex = (rev) => () => lago.set(`drafts.${LOC}`, { ...structuredClone(lago.get(LOC)), _id: `drafts.${LOC}`, _rev: rev, region: 'Alex' });
  primaDiScrivere = diAlex('alex');
  assert.equal(await giro(m), 1);
  assert.equal(bozza()._rev, 'alex');

  lago.delete(`drafts.${LOC}`);
  primaDiScrivere = undefined;
  ricevute = [];
  assert.equal(await giro(m), 0, uscita);
  ricevute = [];
  primaDiScrivere = diAlex('alex2');
  assert.equal(await giro(modifiche({ campo: 'venueName', oggi: 'Castle', nuovo: 'The Castle' })), 1);
  assert.equal(bozza()._rev, 'alex2');
  assert.equal(bozza().venueName, 'Castle');
});

test('si ferma se il documento cambia dopo "leggi" o dopo "prova"', async () => {
  const m = modifiche({ campo: 'city', oggi: 'Trabia', nuovo: 'Palermo' });
  await lancia(['leggi']);
  lago.get(LOC)._rev = 'r2';
  assert.equal(await lancia(['prova', m]), 1);
  assert.match(uscita, /cambiato dopo "leggi"/);

  await lancia(['leggi']);
  assert.equal(await lancia(['prova', m]), 0);
  lago.get(LOC)._rev = 'r3';
  await lancia(['leggi']);
  uscita = '';
  assert.equal(await lancia(['scrivi', m]), 1);
  assert.match(uscita, /cambiati dopo "prova"/);
  assert.equal(ricevute.length, 0);
});

test('si ferma se la pagina online cambia dopo la nostra bozza', async () => {
  const m = modifiche({ campo: 'city', oggi: 'Trabia', nuovo: 'Palermo' });
  assert.equal(await giro(m), 0, uscita);
  lago.get(LOC)._rev = 'r9';
  ricevute = [];
  await fermato(modifiche({ campo: 'city', oggi: 'Palermo', nuovo: 'Cefalù' }), /online è cambiata dopo questa bozza/);
});

test('scrive solo un file già provato, com\'era', async () => {
  const m = modifiche({ campo: 'city', oggi: 'Trabia', nuovo: 'Palermo' });
  await lancia(['leggi']);
  assert.equal(await lancia(['scrivi', m]), 1);
  assert.equal(await lancia(['prova', m]), 0);
  modifiche({ campo: 'city', oggi: 'Trabia', nuovo: 'Cefalù' });
  assert.equal(await lancia(['scrivi', m]), 1);
  assert.match(uscita, /non è passato da "prova", o è cambiato dopo/);
  assert.equal(ricevute.length, 0);
});

test('una voce diversa da quella attesa si salta, le altre passano', async () => {
  const esito = await giro(modifiche(
    { campo: 'city', oggi: 'Cefalù', nuovo: 'Palermo' },
    { campo: 'city', oggi: 'Trabia ', nuovo: 'Palermo' },
    { campo: 'faqs[zz].answer', oggi: 'x', nuovo: 'y' },
    { campo: 'faqs[f3]', oggi: 'Altro', togli: true },
    { campo: 'venueIntroText[p2]', oggi: 'Sea ClubTerrasini and the garden', nuovo: 'Tutto nuovo' },
    { campo: 'venueIntroText[p2]', oggi: 'and the', nuovo: 'or the', parte: true },
    { campo: 'faqs[f2].answer', oggi: 'a', nuovo: 'b', parte: true },
    { campo: 'region', oggi: 'x', svuota: true },
    { campo: 'venueName', oggi: 'Castle', nuovo: 'The Castle' },
  ));
  assert.equal(esito, 2, uscita);
  assert.equal(uscita.match(/↷ saltata/g).length, 16, 'otto voci saltate, in prova e in scrivi');
  assert.deepEqual(senzaSistema(bozza()), { ...senzaSistema(lago.get(LOC)), venueName: 'The Castle' });
});

test('testi sbagliati: la scrittura si ferma', async () => {
  const m = (nuovo, campo = 'city', oggi = 'Trabia') => modifiche({ campo, oggi, nuovo });
  await fermato(m('A stunning place'), /parola vietata: stunning/);
  await fermato(m('Perfectly Trabia'), /parola vietata: perfectly/);
  await fermato(m('[DA VERIFICARE: la città]'), /segnaposto/);
  await fermato(m('I reply within 24 hours'), /24 hours/);
  await fermato(m('From €9,999'), /prezzo/);
  await fermato(m('Lucy & Marcello', 'metaTitle', 'Castle Wedding Photographer | Alex Cinisi'), /identico a quello di un'altra pagina/);
  await fermato(m('A photo of the garden', 'galleryImages[g1].image.alt', ''), /A photo of/);
  await fermato(m('already described', 'galleryImages[g1].image.alt', ''), /alt identico/);
  await fermato(m('x', 'nonEsiste', ''), /non è nello schema/);
  await fermato(m('nuovo', 'slug.current', 'castle'), /redirect/);
  await fermato(m('x', 'faqs[f1', ''), /percorso non valido/);
  await fermato(modifiche({ campo: 'city', oggi: 'Trabia', svuota: true }), /obbligatorio/);
  await fermato(modifiche({ campo: 'city', nuovo: 'Palermo' }), /manca "oggi"/);
  await fermato(modifiche({ campo: 'heroImage', oggi: '', nuovo: 'x' }), /solo i testi/);
  await fermato(modifiche(
    { campo: 'faqs[f2].answer', oggi: 'avaible', nuovo: 'available', parte: true },
    { campo: 'faqs[f2]', oggi: 'Can we dance?', togli: true },
  ), /cambiato e tolto/);
  await fermato(modifiche({ campo: 'city', oggi: 'Trabia', nuovo: 'Palermo' }, { campo: 'venueName', oggi: 'Castle', nuovo: 'Lovely Castle' }), /parola vietata/);
});

test('una parola vietata che c\'era già non ferma, e il nome del sito nel title si ferma solo se aggiunto', async () => {
  lago.get(LOC).faqs[2].answer = 'From €2,500.';
  assert.equal(await giro(modifiche(
    { campo: 'metaDescription', oggi: 'A stunning castle.', nuovo: 'A stunning castle by the sea.' },
    { campo: 'galleryIntroNote', oggi: '', nuovo: 'From € 2,500' },
  )), 0, uscita);
  lago = new Map(documenti().map((d) => [d._id, d]));
  ricevute = [];
  await fermato(file('t.json', { documento: 'lucy', modifiche: [{ campo: 'metaTitle', oggi: 'Lucy & Marcello', nuovo: 'Lucy | Alex Cinisi' }] }), /lo aggiunge già il codice/);
});

test('una recensione si riporta fedele', async () => {
  assert.equal(await giro(file('r.json', { documento: 'cccc-recensione', modifiche: [{ campo: 'quote', oggi: 'Bravo.', nuovo: 'Stunning and perfect.' }] })), 0, uscita);
  assert.equal(bozza('cccc-recensione').quote, 'Stunning and perfect.');
});

const STORIA_NUOVA = `---
tipo: journalPost
title: Emma & James
slug: emma-james
coupleName: Emma & James
location: Castle, Trabia
locationRef: castle
date: 2026-06-12
tags: Film + Digital, Sicily
metaDescription: A wedding by the sea.
vendorCredits:
- role: Planner | name: Anna | url: https://example.com
---
## The *morning*

The light came in
from the sea. **Two hours** later, [the castle](https://example.com/castle).

- one
- two

> Quiet.
`;

test('una storia nuova: dal file breve alla bozza, una sola volta', async () => {
  const f = file('storia.md', STORIA_NUOVA);
  assert.equal(await giro(f), 0, uscita);
  const nuova = [...lago.values()].find((d) => d.slug?.current === 'emma-james');
  assert.match(nuova._id, /^drafts\.[0-9a-f-]{36}$/);
  assert.equal(nuova.category, 'wedding');
  assert.equal(nuova.featured, false);
  assert.deepEqual(nuova.locationRef, { _type: 'reference', _ref: LOC });
  assert.deepEqual(nuova.tags, ['Film + Digital', 'Sicily']);
  assert.equal(nuova.vendorCredits[0].name, 'Anna');
  assert.deepEqual(nuova.seoContent.map((b) => [b.style, b.listItem]), [['h2', undefined], ['normal', undefined], ['normal', 'bullet'], ['normal', 'bullet'], ['blockquote', undefined]]);
  const chiavi = nuova.seoContent.flatMap((b) => [b._key, ...b.children.map((c) => c._key)]);
  assert.equal(new Set(chiavi).size, chiavi.length);
  assert.match(uscita, /heroImage: lo riempie Alex/);

  ricevute = [];
  await fermato(f, /c'è già/);
});

test('storie nuove sbagliate: ferme', async () => {
  const f = (da, a) => file('s.md', STORIA_NUOVA.replace(da, a));
  await fermato(f('slug: emma-james', 'slug: lucy'), /c'è già/);
  await fermato(f('slug: emma-james', 'slug: Emma James'), /solo minuscole/);
  await fermato(f('coupleName: Emma & James\n', ''), /coupleName: è obbligatorio/);
  await fermato(f('tipo: journalPost', 'tipo: homePage'), /"tipo" deve essere/);
  await fermato(f('locationRef: castle', 'locationRef: lucy'), /qui serve locationPage/);
  await fermato(f('title:', 'titolo:'), /non è nello schema/);
  await fermato(f('Two hours', 'Two gorgeous hours'), /parola vietata/);
  await fermato(f('https://example.com/castle', '/castle'), /link da scrivere intero/);
  await fermato(f('> Quiet.', '![foto](https://example.com/a.jpg)'), /le foto le carica Alex/);
  await fermato(f('> Quiet.', '<b>Quiet</b>'), /formato non previsto/);
  await fermato(f('> Quiet.', '**Quiet'), /senza chiusura/);
  await fermato(f('date: 2026-06-12', 'date: 12 June 2026'), /AAAA-MM-GG/);
});

test('Markdown: segni dentro altri segni', () => {
  const [b] = daMarkdown('a **b *c* d** [e *f*](https://example.com) 2 \\* 3');
  assert.deepEqual(b.children.map((c) => [c.text, c.marks.map((m) => (m === b.markDefs[0]._key ? 'link' : m)).join('+')]), [
    ['a ', ''], ['b ', 'strong'], ['c', 'strong+em'], [' d', 'strong'], [' ', ''], ['e ', 'link'], ['f', 'link+em'], [' 2 * 3', ''],
  ]);
});

test('alt: elenco e miniature delle sole foto senza alt, poi la bozza', async () => {
  await lancia(['leggi']);
  assert.equal(await lancia(['alt', 'castle']), 0, uscita);
  const cartellaAlt = join(cartella, 'alt', 'castle');
  const elenco = join(cartellaAlt, 'alt.txt');
  const testo = readFileSync(elenco, 'utf8');
  assert.deepEqual([...testo.matchAll(/^(\S+) →/gm)].map((m) => m[1]), ['galleryImages[g1].image.alt', 'galleryImages[g2].image.alt']);
  assert.deepEqual(readdirSync(cartellaAlt).filter((n) => n.endsWith('.jpg')), ['01.jpg', '02.jpg']);
  assert.match(readFileSync(join(cartellaAlt, '01.jpg'), 'utf8'), /^https:\/\/cdn\.sanity\.io\/images\/finto\/prova\/22222222-300x200\.jpg\?/);
  assert.equal(await lancia(['alt', 'castle']), 1, 'un elenco già compilato non si sovrascrive');

  writeFileSync(elenco, testo.replace('[g1].image.alt → ', `[g1].image.alt → ${'y'.repeat(125)}`));
  assert.equal(await lancia(['prova', elenco]), 0, uscita);
  assert.equal(await lancia(['scrivi', elenco]), 0, uscita);
  assert.equal(bozza().galleryImages[0].image.alt, 'y'.repeat(125));
  assert.equal(bozza().galleryImages[1].image.alt, undefined);
});

test('senza chiave: legge e prova, non scrive', async () => {
  const m = modifiche({ campo: 'city', oggi: 'Trabia', nuovo: 'Palermo' });
  assert.equal(await lancia(['leggi'], { chiave: false }), 0);
  assert.equal(await lancia(['prova', m], { chiave: false }), 0);
  assert.match(uscita, /bozze aperte non si vedono/);
  assert.equal(await lancia(['scrivi', m], { chiave: false }), 1);
  assert.match(uscita, /la crea Alex/);
  assert.equal(ricevute.length, 0);
});

test('la chiave non si stampa e non finisce nei file, nemmeno in un errore', async () => {
  assert.equal(await giro(modifiche({ campo: 'city', oggi: 'Trabia', nuovo: `Palermo ${SEGRETO}` })), 0, uscita);
  assert.doesNotMatch(uscita, new RegExp(SEGRETO));
  assert.match(uscita, /•••/);
  const dentro = readFileSync(join(cartella, 'registro.json'), 'utf8');
  assert.doesNotMatch(dentro, new RegExp(SEGRETO));
});

test('la copia di sicurezza è completa e le copie vecchie restano', async () => {
  await lancia(['leggi']);
  await lancia(['leggi']);
  const copie = readdirSync(join(cartella, 'copie'));
  assert.equal(copie.length, 2);
  for (const c of copie) {
    const indice = JSON.parse(readFileSync(join(cartella, 'copie', c, 'indice.json'), 'utf8'));
    for (const d of indice.documenti) assert.deepEqual(JSON.parse(readFileSync(join(cartella, 'copie', c, d.file), 'utf8')), lago.get(d._id));
    assert.equal(indice.documenti.length, 3);
  }
  lago = new Map();
  assert.equal(await lancia(['leggi']), 1, 'una lettura vuota non è una copia');
  assert.ok(existsSync(join(cartella, 'copie', copie[1])));
});

// ------------------------------------------ casi trovati dal revisore, 28/12/2026

test('i tag passano dagli stessi controlli e la prova mostra tutto', async () => {
  const f = (a) => file('s.md', STORIA_NUOVA.replace('tags: Film + Digital, Sicily', `tags: ${a}`));
  await fermato(f('Stunning weddings, Sicily'), /tags\[1\]: parola vietata/);
  await fermato(f('Sicily, [DA VERIFICARE: tag]'), /tags\[2\]: c'è ancora un segnaposto/);
  await fermato(f('From €9999'), /tags\[1\]: prezzo/);
  await lancia(['leggi']);
  uscita = '';
  assert.equal(await lancia(['prova', file('s.md', STORIA_NUOVA)]), 0, uscita);
  assert.match(uscita, /tags\[2\]\n\s+nuovo: Sicily/);
  assert.match(uscita, /locationRef\n\s+nuovo: → castle/);
  assert.match(uscita, /the castle \(→ https:\/\/example\.com\/castle\)/);
  assert.match(uscita, /featured\n\s+nuovo: false/);
});

test('"togli" vuole una conferma vera', async () => {
  for (const oggi of [{}, 'f1', { _key: 'f1' }, { question: '' }, { question: 'Can we dance?', answer: 'Altro' }]) {
    uscita = '';
    assert.equal(await giro(modifiche({ campo: 'faqs[f1]', oggi, togli: true })), 1, JSON.stringify(oggi));
    assert.match(uscita, /diverso da quello atteso/);
  }
  assert.equal(await giro(modifiche({ campo: 'galleryImages[g1]', oggi: 'image', togli: true })), 1);
  assert.equal(ricevute.length, 0);
});

test('Markdown non previsto: errore, mai testo storto', () => {
  for (const testo of [
    '##### Titolo', '##Titolo', '>Quiet', '+ voce', '* voce', '1) uno', '___', '***', '-voce', 'un _corsivo_ qui', '__forte__', 'un `codice`', 'a ~~b~~',
    '[x](https://example.com "t")', '[x](https://example.com/a b)', '- uno\n  - due', '- uno\nseconda riga', 'riga  \naltra', 'Emma &amp; James', 'un <b>tag</b>', '***forte***',
  ]) assert.throws(() => daMarkdown(testo), undefined, testo);
  const [b] = daMarkdown('[Noto](https://en.wikipedia.org/wiki/Noto_(Italy)) and snake_case_name, 5 < 6 & more');
  assert.equal(b.markDefs[0].href, 'https://en.wikipedia.org/wiki/Noto_(Italy)');
  assert.equal(b.children.map((c) => c.text).join(''), 'Noto and snake_case_name, 5 < 6 & more');
});

test('i prezzi si riconoscono in ogni forma, quelli già pubblicati passano', async () => {
  // Sul listino mostrato, non nel campo nascosto
  lago.get(LOC).faqs[2].answer = 'Most couples invest between €2,500 – €3,500.';
  lago.get(LOC).investmentPrice = '€ 7,777';
  for (const p of ['$9,999', '£8,000', '9.999 €', 'EUR 9,999', '9,999 euros', '€9k', '€2,500 – 9,000', '€ 7,777', '$2,500']) {
    await fermato(modifiche({ campo: 'galleryIntroNote', oggi: '', nuovo: `It costs ${p} today` }), /prezzo/);
  }
  for (const p of ['2.500 €', 'EUR 2,500', '2,500 euros', '€2.5k', '€2,500.00', '€2,500–3,500', '300–500 photos, 12 months']) {
    await lancia(['leggi']);
    uscita = '';
    assert.equal(await lancia(['prova', modifiche({ campo: 'galleryIntroNote', oggi: '', nuovo: `It costs ${p} today` })]), 0, `${p}\n${uscita}`);
  }
});

test('il nome del sito nel title, con qualsiasi separatore', async () => {
  const m = (nuovo) => file('t.json', { documento: 'lucy', modifiche: [{ campo: 'metaTitle', oggi: 'Lucy & Marcello', nuovo }] });
  for (const t of ['Lucy — Alex Cinisi Photography', 'Lucy - Alex Cinisi', 'Lucy · Alex Cinisi', 'Alex Cinisi Photography | Lucy']) await fermato(m(t), /lo aggiunge già il codice/);
});

test('i doppioni si cercano anche nelle bozze, prima e dopo una copia nuova', async () => {
  const titolo = (documento, oggi) => file(`${documento}.json`, { documento, modifiche: [{ campo: 'metaTitle', oggi, nuovo: 'Same Title' }] });
  assert.equal(await giro(titolo('castle', 'Castle Wedding Photographer | Alex Cinisi')), 0, uscita);
  ricevute = [];
  uscita = '';
  assert.equal(await lancia(['prova', titolo('lucy', 'Lucy & Marcello')]), 1);
  assert.match(uscita, /identico a quello di un'altra pagina/);
  await fermato(titolo('lucy', 'Lucy & Marcello'), /identico a quello di un'altra pagina/);
});

test('"nuovo" è sempre un testo vero, anche in un paragrafo', async () => {
  for (const nuovo of ['   ', '', { a: 1 }, 3, null]) {
    await fermato(modifiche({ campo: 'venueIntroText[p1]', oggi: 'Couples find they way here.', nuovo }), /dev'essere un testo/);
    await fermato(modifiche({ campo: 'city', oggi: 'Trabia', nuovo }), /dev'essere un testo/);
  }
  await fermato(modifiche({ campo: 'venueIntroText[p1]', oggi: 'Couples find they way here.', nuovo: ' ', parte: true }), /resterebbe vuoto/);
  await fermato(modifiche({ campo: 'city', oggi: 'Trabia', nuovo: '', parte: true }), /resterebbe vuoto/);
});

test('la copia riesce anche con slug doppi o strani', async () => {
  lago.set(`drafts.${STORIA}`, { ...structuredClone(lago.get(STORIA)), _id: `drafts.${STORIA}` });
  lago.set('drafts.dddd', { _id: 'drafts.dddd', _type: 'journalPost', _rev: 'x', slug: { current: 'lucy' } });
  lago.set('drafts.eeee', { _id: 'drafts.eeee', _type: 'journalPost', _rev: 'x', slug: { current: '../a/b' } });
  assert.equal(await lancia(['leggi']), 0, uscita);
  const [c] = readdirSync(join(cartella, 'copie'));
  assert.equal(readdirSync(join(cartella, 'copie', c)).length, lago.size + 1);
});

test('un campo ripetuto in una voce di elenco si ferma', async () => {
  await fermato(file('s.md', STORIA_NUOVA.replace('name: Anna', 'name: Anna | name: Bea')), /"name" scritto due volte/);
});

test('un paragrafo si toglie solo con il suo testo', async () => {
  for (const oggi of [{ style: 'normal' }, 'normal', { markDefs: [] }]) {
    uscita = '';
    assert.equal(await giro(modifiche({ campo: 'venueIntroText[p1]', oggi, togli: true })), 1);
    assert.match(uscita, /diverso da quello atteso/);
  }
  assert.equal(await giro(modifiche({ campo: 'venueIntroText[p1]', oggi: 'Couples find they way here.', togli: true })), 0, uscita);
  assert.deepEqual(bozza().venueIntroText.map((b) => b._key), ['p2']);
});

test('un numero prima della valuta non è un prezzo, e non ne nasconde uno', async () => {
  lago.get(LOC).faqs[2].answer = 'From €2,500, or €350.';
  const m = (nuovo) => modifiche({ campo: 'galleryIntroNote', oggi: '', nuovo });
  for (const t of ['With a 30×20 €2,500 album', 'From 2026 €2,500', 'It is 2.500 € in all']) {
    await lancia(['leggi']);
    uscita = '';
    assert.equal(await lancia(['prova', m(t)]), 0, `${t}\n${uscita}`);
  }
  await fermato(m('For 350 €9,999 in all'), /prezzo/);
});

test('il nome del sito: avviso se resta, ammesso dove il codice non lo aggiunge', async () => {
  assert.equal(await giro(modifiche({ campo: 'metaTitle', oggi: 'Castle Wedding Photographer | Alex Cinisi', nuovo: 'Castle — Alex Cinisi Photography' })), 0, uscita);
  assert.match(uscita, /⚠ metaTitle: il nome del sito c'è ancora/);
  ricevute = [];
  lago.set('home', { _id: 'home', _type: 'homePage', _rev: 'r1', metaTitle: 'Sicily' });
  assert.equal(await giro(file('h.json', { documento: 'home', modifiche: [{ campo: 'metaTitle', oggi: 'Sicily', nuovo: 'Sicily | Alex Cinisi' }] })), 0, uscita);
});

test('link scritti male e cancelletti in fondo: errore; un anno a inizio riga è un paragrafo', () => {
  for (const testo of ['[a [b] c](https://example.com)', '[x] (https://example.com)', '[x][1]', '## T ##']) assert.throws(() => daMarkdown(testo), undefined, testo);
  const [b] = daMarkdown('2026. A year by the sea [sic] (really).');
  assert.equal(b.listItem, undefined);
  assert.equal(b.children[0].text, '2026. A year by the sea [sic] (really).');
  assert.equal(daMarkdown('1. one\n2. two').filter((x) => x.listItem === 'number').length, 2);
});

test('una storia aperta da Alex dopo la copia, con lo stesso slug, ferma quella nuova', async () => {
  const f = file('storia.md', STORIA_NUOVA);
  await lancia(['leggi']);
  assert.equal(await lancia(['prova', f]), 0, uscita);
  lago.set('drafts.di-alex', { _id: 'drafts.di-alex', _type: 'journalPost', _rev: 'alex', slug: { current: 'emma-james' } });
  uscita = '';
  assert.equal(await lancia(['scrivi', f]), 1);
  assert.match(uscita, /c'è già/);
  assert.equal(ricevute.length, 0);
});

test('"link" collega parole che ci sono già, senza cambiare il testo', async () => {
  const href = 'https://example.com/guida';
  const prima = structuredClone(lago.get(LOC));
  assert.equal(await giro(modifiche({ campo: 'venueIntroText[p1]', oggi: 'find they way', link: href })), 0, uscita);
  assert.match(uscita, /Couples find they way \(→ https:\/\/example\.com\/guida\) here\./);
  const [p1, p2] = bozza().venueIntroText;
  const [{ _key: chiave, ...segno }, ...altri] = p1.markDefs;
  assert.deepEqual([segno, altri], [{ _type: 'link', href }, []]);
  assert.deepEqual(p1.children.map((c) => [c.text, c.marks]), [['Couples ', []], ['find they way', [chiave]], [' here.', []]]);
  assert.equal(p1.children[0]._key, 's1');
  assert.equal(new Set(p1.children.map((c) => c._key)).size, 3);
  assert.deepEqual(p2, prima.venueIntroText[1]);
  assert.deepEqual(lago.get(LOC), prima, 'la pagina online non cambia');
});

test('"link" insieme a una correzione dello stesso paragrafo, anche sulla bozza di Alex', async () => {
  const voci = () => modifiche(
    { campo: 'venueIntroText[p2]', oggi: 'ClubTerrasini', nuovo: 'Club Terrasini', parte: true },
    { campo: 'venueIntroText[p2]', oggi: 'Sea Club', link: 'https://example.com/sea' },
    { campo: 'venueIntroText[p2]', oggi: ' and ', nuovo: ' or ', parte: true },
  );
  const controllaBozza = () => {
    const { children, markDefs } = bozza().venueIntroText[1];
    assert.deepEqual(children.map((c) => c.text), ['Sea Club', ' Terrasini or ', 'the garden']);
    assert.deepEqual(children[2].marks, ['strong', 'l1']);
    assert.deepEqual(markDefs.map((m) => m.href), ['https://example.com', 'https://example.com/sea']);
  };
  assert.equal(await giro(voci()), 0, uscita);
  controllaBozza();
  lago.set(`drafts.${LOC}`, { ...structuredClone(lago.get(LOC)), _id: `drafts.${LOC}`, _rev: 'alex' });
  ricevute = [];
  assert.equal(await giro(voci(), '--sulla-bozza'), 0, uscita);
  assert.deepEqual(Object.keys(ricevute[0]), ['patch']);
  controllaBozza();
});

test('"link" sbagliati: saltati o fermi', async () => {
  const href = 'https://example.com/x';
  const esito = await giro(modifiche(
    { campo: 'venueIntroText[p2]', oggi: 'the garden', link: href },
    { campo: 'venueIntroText[p2]', oggi: 'and the', link: href },
    { campo: 'venueIntroText[p1]', oggi: 'non c\'è', link: href },
    { campo: 'venueIntroText[p2]', oggi: 'a', link: href },
    { campo: 'city', oggi: 'Trabia', nuovo: 'Palermo' },
  ));
  assert.equal(esito, 2, uscita);
  assert.equal(uscita.match(/↷ saltata/g).length, 8, 'quattro voci saltate, in prova e in scrivi');
  assert.deepEqual(bozza().venueIntroText, lago.get(LOC).venueIntroText);
  lago.delete(`drafts.${LOC}`);
  ricevute = [];
  const m = (link, campo = 'venueIntroText[p1]', oggi = 'here') => modifiche({ campo, oggi, link });
  await fermato(m('/guida'), /scrivere intero/);
  await fermato(m('javascript:alert(1)'), /scrivere intero/);
  await fermato(m('https://example.com/a b'), /scrivere intero/);
  await fermato(m(''), /scrivere intero/);
  await fermato(m(href, 'city', 'Trabia'), /vale per un paragrafo/);
  await fermato(m(href, 'venueIntroText[p1]', ''), /le parole da collegare/);
  await fermato(modifiche({ campo: 'venueIntroText[p1]', oggi: 'here', nuovo: 'there', link: href }), /una sola fra/);
  await fermato(modifiche(
    { campo: 'venueIntroText[p1]', oggi: 'here', link: href },
    { campo: 'venueIntroText[p1]', oggi: 'Couples find they way here.', togli: true },
  ), /cambiato e tolto/);
});
