#!/usr/bin/env node
/**
 * sanity-bozze — testi in Sanity, SOLO come bozze. Pubblica Alex, da Studio.
 *
 *   node scripts/sanity-bozze.mjs leggi                 scarica i documenti: è la copia di sicurezza
 *   node scripts/sanity-bozze.mjs alt <documento>       foto senza alt: miniature ed elenco da compilare
 *   node scripts/sanity-bozze.mjs prova <file>          oggi → nuovo, controlli. Non scrive niente
 *   node scripts/sanity-bozze.mjs scrivi <file>         crea o aggiorna le bozze del file già provato
 *
 *   --sulla-bozza   lavora sopra una bozza aperta da Alex, toccando solo i campi nominati
 *
 * Il metodo e i formati dei file sono in docs/sanity-bozze.md.
 * Le prove: node --test scripts/sanity-bozze.test.mjs
 */

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual, parseEnv } from 'node:util';
import { createClient } from '@sanity/client';
import { campi, caricaSchemi, leggiPercorso, regole, scriviPercorso, trovaCampo } from './sanity-bozze-schema.mjs';
import { documentoNuovo, mettiLink, testoConLink, testoDi } from './sanity-bozze-testo.mjs';

const RADICE = join(dirname(fileURLToPath(import.meta.url)), '..');
const STUDIO = 'https://alexcinisiphotography.com/studio/intent/edit';
const TIPI_NUOVI = ['journalPost', 'locationPage', 'testimonial'];
// Qui il layout non aggiunge il nome del sito al title
const TITLE_INTERO = /^(?:homePage|ads\w+|guideLandingPage)$/;
const TIPI_TESTO = ['string', 'text', 'url', 'date'];
// Li scrive Sanity: non fanno parte del contenuto
const DI_SISTEMA = ['_rev', '_updatedAt', '_createdAt', '_system'];

/** Quello che c'è oggi non è quello atteso: la voce si salta, le altre vanno avanti. */
const salta = (messaggio) => Object.assign(new Error(messaggio), { salta: true });
const vuoto = (v) => v === undefined || v === null || v === '';
const conta = (regex, testo) => (testo ?? '').match(regex)?.length ?? 0;
const contenuto = (doc) => Object.fromEntries(Object.entries(doc).filter(([k]) => !DI_SISTEMA.includes(k) && k !== '_id'));
const idBozza = (id) => `drafts.${id}`;
const idPubblicato = (id) => id.replace(/^drafts\./, '');

// ------------------------------------------------------------ l'unica uscita

/**
 * Tutto quello che si scrive passa da qui. Ammessi solo `create` e `patch`, e solo
 * su id "drafts.…": pubblicare, cancellare o toccare un documento online non si può.
 */
export function soloBozze(mutazioni) {
  if (!Array.isArray(mutazioni) || !mutazioni.length) throw new Error('nessuna modifica da scrivere');
  for (const mutazione of mutazioni) {
    const operazioni = Object.keys(mutazione);
    const [operazione] = operazioni;
    if (operazioni.length !== 1 || !['create', 'patch'].includes(operazione)) {
      throw new Error(`RIFIUTATO: operazione non ammessa (${operazioni.join(', ')})`);
    }
    const corpo = mutazione[operazione];
    const id = operazione === 'create' ? corpo._id : corpo.id;
    if (typeof id !== 'string' || !/^drafts\.[A-Za-z0-9_-]+$/.test(id)) {
      throw new Error(`RIFIUTATO: "${id}" non è una bozza`);
    }
    if (operazione === 'patch') {
      const estranee = Object.keys(corpo).filter((k) => !['id', 'ifRevisionID', 'set', 'unset'].includes(k));
      if (estranee.length || !corpo.ifRevisionID) throw new Error(`RIFIUTATO: modifica non ammessa su ${id}`);
    }
  }
  return mutazioni;
}

const spedisci = (client, mutazioni) =>
  client.mutate(soloBozze(mutazioni), { visibility: 'sync', returnDocuments: false, autoGenerateArrayKeys: false });

// --------------------------------------------------------- copia e registro

function ultimaCopia(cartella) {
  const base = join(cartella, 'copie');
  const nome = existsSync(base) && readdirSync(base).sort().findLast((n) => existsSync(join(base, n, 'indice.json')));
  if (!nome) throw new Error('manca la copia di sicurezza: lancia prima "leggi"');
  const indice = JSON.parse(readFileSync(join(base, nome, 'indice.json'), 'utf8'));
  const documenti = new Map(indice.documenti.map((d) => [d._id, JSON.parse(readFileSync(join(base, nome, d.file), 'utf8'))]));
  return { quando: indice.quando, documenti };
}

function trovaId(copia, nome) {
  const id = idPubblicato(nome);
  if (copia.documenti.has(id) || copia.documenti.has(idBozza(id))) return id;
  const trovati = new Set([...copia.documenti.values()].filter((d) => d.slug?.current === nome || d._type === nome).map((d) => idPubblicato(d._id)));
  if (trovati.size !== 1) throw new Error(`"${nome}": ${trovati.size ? 'più di un documento, usa il suo id' : 'nessun documento con questo id o slug nella copia'}`);
  return [...trovati][0];
}

const fileRegistro = (cartella) => join(cartella, 'registro.json');
const leggiRegistro = (cartella) =>
  existsSync(fileRegistro(cartella)) ? JSON.parse(readFileSync(fileRegistro(cartella), 'utf8')) : { prove: {}, bozze: {} };
const salvaRegistro = (cartella, registro) => {
  mkdirSync(cartella, { recursive: true });
  writeFileSync(fileRegistro(cartella), JSON.stringify(registro, null, 2));
};

const fileBozza = (cartella, id) => join(cartella, 'bozze', `${id}.json`);

// ------------------------------------------------------------- le operazioni

const blocco = (definizione, valore) => definizione.type === 'block' && valore?._type === 'block';

function sostituisci(testo, oggi, nuovo) {
  const volte = testo.split(oggi).length - 1;
  if (volte !== 1) throw salta(volte ? `"${oggi}" c'è ${volte} volte: indica un pezzo più lungo` : `"${oggi}" oggi non c'è`);
  return testo.replace(oggi, () => nuovo);
}

function riconosci(elemento, definizione, atteso) {
  // Un paragrafo si riconosce solo dal suo testo: lo stile ce l'hanno uguale quasi tutti
  if (blocco(definizione, elemento)) return !vuoto(atteso) && testoDi(elemento) === atteso;
  // La chiave è già nel percorso e il tipo è uguale per tutti: da soli non confermano niente
  const { _key, _type, ...dentro } = elemento;
  if (atteso && typeof atteso === 'object') {
    const voci = Object.entries(atteso).filter(([k, v]) => !['_key', '_type'].includes(k) && !vuoto(v));
    return voci.length > 0 && voci.every(([k, v]) => isDeepStrictEqual(dentro[k], v));
  }
  if (vuoto(atteso)) return false;
  return [elemento.asset?._ref, elemento.image?.asset?._ref, ...Object.values(dentro)].includes(atteso);
}

/** Applica una voce al documento (già una copia) e dice cosa è cambiato. */
export function applica(documento, tipo, voce) {
  const parti = leggiPercorso(voce.campo ?? '');
  if (parti[0].nome === 'slug') throw new Error(`${voce.campo}: cambiare lo slug vuole un redirect nel codice, non si fa da qui`);
  const { definizione, valore, genitore } = trovaCampo(tipo, documento, parti);
  if (!('oggi' in voce)) throw new Error(`${voce.campo}: manca "oggi"`);
  const azioni = ['nuovo', 'svuota', 'togli', 'link'].filter((k) => k in voce);
  if (azioni.length !== 1) throw new Error(`${voce.campo}: serve una sola fra "nuovo", "svuota", "togli" e "link"`);
  const ultimo = parti.at(-1);
  const percorso = scriviPercorso(parti);
  if ('nuovo' in voce && (typeof voce.nuovo !== 'string' || (!voce.parte && !voce.nuovo.trim()))) throw new Error(`${voce.campo}: "nuovo" dev'essere un testo, non vuoto; per svuotare usa "svuota"`);
  if (voce.parte && (typeof voce.oggi !== 'string' || !voce.oggi || !('nuovo' in voce))) throw new Error(`${voce.campo}: "parte" vuole "oggi" e "nuovo"`);

  if (voce.togli) {
    if (!ultimo.chiave) throw new Error(`${voce.campo}: "togli" vale per un elemento di un elenco`);
    if (!riconosci(valore, definizione, voce.oggi)) throw salta('oggi questo elemento è diverso da quello atteso');
    const elenco = trovaCampo(tipo, documento, parti.slice(0, -1)).valore;
    elenco.splice(elenco.indexOf(valore), 1);
    return { unset: percorso, prima: blocco(definizione, valore) ? testoDi(valore) : JSON.stringify(valore), dopo: null, definizione };
  }

  if ('link' in voce) {
    if (!blocco(definizione, valore)) throw new Error(`${voce.campo}: "link" vale per un paragrafo`);
    if (typeof voce.link !== 'string' || typeof voce.oggi !== 'string' || !voce.oggi.trim()) throw new Error(`${voce.campo}: "link" vuole un indirizzo, e in "oggi" le parole da collegare`);
    if (definizione.marks?.annotations && !definizione.marks.annotations.some((a) => a.name === 'link')) throw new Error(`${voce.campo}: qui lo schema non prevede link`);
    const intero = testoDi(valore);
    // Le parole devono esserci una volta sola, come per "parte"
    sostituisci(intero, voce.oggi, voce.oggi);
    const motivo = mettiLink(valore, voce.oggi, voce.link);
    if (motivo) throw salta(motivo);
    return { set: [`${percorso}.children`, valore.children], paragrafo: percorso, valore, link: true, prima: intero, dopo: testoDi(valore), mostra: testoConLink(valore), definizione };
  }

  if (blocco(definizione, valore)) {
    if (!('nuovo' in voce) || vuoto(voce.oggi)) throw new Error(`${voce.campo}: per un paragrafo servono "oggi" e "nuovo"; per toglierlo usa "togli"`);
    const intero = testoDi(valore);
    let figlio;
    if (voce.parte) {
      sostituisci(intero, voce.oggi, voce.nuovo);
      figlio = valore.children.find((c) => c.text?.includes(voce.oggi));
      if (!figlio) throw salta('il pezzo passa sopra un grassetto o un link: va corretto in Studio');
      figlio.text = sostituisci(figlio.text, voce.oggi, voce.nuovo);
    } else {
      if (intero !== voce.oggi) throw salta('oggi il paragrafo è diverso da quello atteso');
      if (valore.children.length !== 1) throw salta('il paragrafo ha grassetti o link: usa "parte" per non perderli');
      [figlio] = valore.children;
      figlio.text = voce.nuovo;
    }
    if (!testoDi(valore).trim()) throw new Error(`${voce.campo}: il paragrafo resterebbe vuoto; per toglierlo usa "togli"`);
    return { set: [`${percorso}.children[_key=="${figlio._key}"].text`, figlio.text], paragrafo: percorso, valore, prima: intero, dopo: testoDi(valore), definizione };
  }

  if (!TIPI_TESTO.includes(definizione.type)) throw new Error(`${voce.campo}: si cambiano solo i testi, qui c'è "${definizione.type}"`);
  // La foto o l'elemento che contiene il campo deve esserci già
  if (parti.length > 1 && !genitore) throw salta('il campo che lo contiene oggi è vuoto');
  if (voce.parte) {
    if (vuoto(valore)) throw salta('oggi il campo è vuoto');
  } else if (!(vuoto(valore) && vuoto(voce.oggi)) && valore !== voce.oggi) {
    const spazi = typeof valore === 'string' && typeof voce.oggi === 'string' && valore.replace(/\s+/g, ' ').trim() === voce.oggi.replace(/\s+/g, ' ').trim();
    throw salta(spazi ? `cambia solo uno spazio; oggi c'è ${JSON.stringify(valore)}` : `oggi c'è ${JSON.stringify(valore ?? '')}`);
  }
  if (voce.svuota) {
    if (vuoto(valore)) throw salta('oggi è già vuoto');
    if ('required' in regole(definizione)) throw new Error(`${voce.campo}: è obbligatorio, non si svuota`);
    delete genitore[ultimo.nome];
    return { unset: percorso, prima: valore, dopo: null, definizione };
  }
  const dopo = voce.parte ? sostituisci(valore, voce.oggi, voce.nuovo) : voce.nuovo;
  if (dopo === valore) throw salta('è già così');
  if (!dopo.trim()) throw new Error(`${voce.campo}: resterebbe vuoto; per svuotare usa "svuota"`);
  genitore[ultimo.nome] = dopo;
  return { set: [percorso, dopo], prima: valore ?? '', dopo, definizione };
}

// ---------------------------------------------------------------- i controlli

const VIETATE = /\b(?:(?:beautiful|stunning|gorgeous|perfect|breathtaking|amazing)(?:ly)?|lovely|magic(?:al|ally)?)\b/gi;
// "€2,500", "2.500 €", "$3k", "EUR 2,500 – 3,500", "9,999 euros"
const CIFRA = '\\d(?:[\\d.,]*\\d)?k?';
const VALUTA = '(?:€|\\$|£|\\b(?:EUR|USD|GBP|AUD)\\b)';
// In "30×20 €2,500" la valuta è della cifra che la segue, non di quella prima
const PREZZO = new RegExp(
  `${VALUTA}\\s?${CIFRA}(?:\\s?[–—-]\\s?${VALUTA}?\\s?${CIFRA})?|${CIFRA}(?:\\s?[–—-]\\s?${CIFRA})?\\s?(?:${VALUTA}(?!\\s?\\d)|(?:euros?|dollars?|pounds?)\\b)`, 'gi');
const SIGLE = [[/€|eur/i, '€'], [/£|gbp|pound/i, '£'], [/\$|usd|aud|dollar/i, '$']];
/** Ogni prezzo in una forma sola: "€2500". */
const prezzi = (testo) => (testo.match(PREZZO) ?? []).flatMap((p) => {
  const valuta = SIGLE.find(([regex]) => regex.test(p))[1];
  return p.match(new RegExp(CIFRA, 'gi')).map((n) => {
    const intero = n.replace(/k$/i, '').replace(/[.,]\d{2}$/, '').replace(/[.,]/g, '');
    return `${valuta}${/k$/i.test(n) ? `${n.slice(0, -1).replace(',', '.') * 1000}` : intero}`;
  });
});

/** Errori: fermano la scrittura del file intero. Avvisi: li valuta chi legge la prova. */
export function controlla({ tipo, campo, definizione, prima, dopo }, contesto) {
  const errori = [];
  const avvisi = [];
  if (vuoto(dopo)) return { errori, avvisi };
  const nome = campo.split('.').at(-1);
  if (['number', 'boolean', 'reference'].includes(definizione.type)) return { errori, avvisi };
  if (/\[\s*(DA VERIFICARE|ALEX)/i.test(dopo)) errori.push('c\'è ancora un segnaposto da verificare');
  // Una recensione si riporta fedele, parole vietate comprese
  if (tipo === 'testimonial' && nome === 'quote') return { errori, avvisi };

  const aggiunte = [...new Set((dopo.match(VIETATE) ?? []).map((p) => p.toLowerCase()))]
    .filter((p) => conta(new RegExp(`\\b${p}\\b`, 'gi'), dopo) > conta(new RegExp(`\\b${p}\\b`, 'gi'), prima));
  if (aggiunte.length) errori.push(`parola vietata: ${aggiunte.join(', ')}`);
  for (const [regex, messaggio] of [
    [/\b(?:24|twenty[- ]four)[\s-]*(?:hours?|hrs?|h)\b/gi, 'promette "24 hours": vale "within one working day"'],
    [/\b(?:AIOS|Studio Ninja)\b/gi, 'nomina uno strumento interno'],
  ]) if (conta(regex, dopo) > conta(regex, prima)) errori.push(messaggio);
  const conNome = /(?:[|–—:·-]\s*Alex Cinisi)|(?:^\s*Alex Cinisi(?: Photography)?\s*[|–—:·-])/i;
  if (nome === 'metaTitle' && !TITLE_INTERO.test(tipo) && conNome.test(dopo)) {
    if (conNome.test(prima ?? '')) avvisi.push('il nome del sito c\'è ancora: il codice lo aggiunge già');
    else errori.push('il nome del sito lo aggiunge già il codice');
  }
  const nuoviPrezzi = prezzi(dopo).filter((p) => !prezzi(prima ?? '').includes(p) && !contesto.prezziNoti.has(p));
  if (nuoviPrezzi.length) errori.push(`prezzo che non c'è in nessun testo pubblicato: ${nuoviPrezzi.join(', ')}`);

  const valori = definizione.options?.list?.map((v) => v.value ?? v);
  if (valori && !valori.includes(dopo)) errori.push(`valore non previsto, si sceglie fra: ${valori.join(', ')}`);
  if (definizione.type === 'date' && !(/^\d{4}-\d{2}-\d{2}$/.test(dopo) && !Number.isNaN(Date.parse(dopo)))) errori.push('la data va scritta AAAA-MM-GG');
  if (definizione.type === 'url' && !/^https:\/\/\S+$/.test(dopo)) errori.push('il link va scritto intero, con https://');

  if (['metaTitle', 'metaDescription'].includes(nome) && contesto.uguali(nome, dopo) > 1) errori.push('identico a quello di un\'altra pagina');
  if (nome === 'alt') {
    if (/^(?:an? |the )?(?:photo(?:graph)?|image|picture)s? of\b/i.test(dopo)) errori.push('un alt non comincia con "A photo of"');
    if (contesto.uguali('alt', dopo) > 1) errori.push('alt identico a quello di un\'altra foto');
    const [min, max] = campo.startsWith('heroImage') ? [100, 130] : [120, 150];
    if (dopo.length < min || dopo.length > max) avvisi.push(`alt di ${dopo.length} caratteri, la regola è ${min}–${max}`);
  } else {
    const massimo = regole(definizione).max?.[0];
    if (massimo && dopo.length > massimo) avvisi.push(`${dopo.length} caratteri, lo schema ne consiglia al massimo ${massimo}`);
    if (nome === 'metaTitle' && dopo.length > 60) avvisi.push(`${dopo.length} caratteri: Google può tagliarlo`);
  }
  return { errori, avvisi };
}

/** Quante volte un title, una description o un alt compare fra tutti i documenti, modifiche comprese. */
function preparaContesto(schemi, copia, scritte, nuovi) {
  const documenti = new Map([...copia.documenti].filter(([id]) => !id.startsWith('drafts.')));
  const prezziNoti = new Set();
  for (const doc of documenti.values()) {
    if (!schemi.has(doc._type)) continue;
    for (const { definizione, valore } of campi(schemi.get(doc._type), doc)) {
      // I campi nascosti hanno i listini vecchi, che il sito non mostra più
      if (definizione.hidden === true) continue;
      const testo = blocco(definizione, valore) ? testoDi(valore) : valore;
      if (typeof testo === 'string') prezzi(testo).forEach((p) => prezziNoti.add(p));
    }
  }
  // Una bozza aperta è quello che la pagina sta per diventare: conta al posto della versione online
  for (const [id, doc] of copia.documenti) if (id.startsWith('drafts.')) documenti.set(idPubblicato(id), doc);
  for (const doc of [...scritte, ...nuovi]) documenti.set(idPubblicato(doc._id), doc);
  const conteggi = { metaTitle: new Map(), metaDescription: new Map(), alt: new Map() };
  const chiave = (v) => v.trim().toLowerCase();
  // La stessa foto in due punti della stessa pagina può avere lo stesso alt
  const visti = new Set();
  for (const doc of documenti.values()) {
    const tipo = schemi.get(doc._type);
    if (!tipo) continue;
    const trovati = [...campi(tipo, doc)];
    for (const { percorso, valore } of trovati) {
      const nome = percorso.split('.').at(-1);
      if (!conteggi[nome] || typeof valore !== 'string' || !valore.trim()) continue;
      if (nome === 'alt') {
        const foto = trovati.find((t) => t.percorso === percorso.slice(0, -4))?.valore?.asset?._ref;
        const firma = `${foto} ${chiave(valore)}`;
        if (foto && visti.has(firma)) continue;
        visti.add(firma);
      }
      conteggi[nome].set(chiave(valore), (conteggi[nome].get(chiave(valore)) ?? 0) + 1);
    }
  }
  return { prezziNoti, uguali: (nome, valore) => conteggi[nome].get(chiave(valore)) ?? 0 };
}

// ------------------------------------------------------------------- il piano

function leggiModifiche(file, testo) {
  if (file.endsWith('.txt')) {
    // L'elenco degli alt compilato: "percorso → testo"
    let documento;
    const modifiche = [];
    for (const riga of testo.split('\n').map((r) => r.trim())) {
      if (!riga || riga.startsWith('#')) continue;
      const intestazione = /^documento:\s*(\S+)/.exec(riga);
      if (intestazione) {
        documento = intestazione[1];
        continue;
      }
      const m = /^(\S+)\s*(?:→|=>)\s*(.*)$/.exec(riga);
      if (!m || !m[1].endsWith('alt')) throw new Error(`riga non capita: ${riga.slice(0, 80)}`);
      if (m[2]) modifiche.push({ campo: m[1], oggi: '', nuovo: m[2] });
    }
    if (!documento) throw new Error('manca la riga "documento: …"');
    return [{ documento, modifiche }];
  }
  return [JSON.parse(testo)].flat();
}

/** Da quale documento si parte: la versione online, o una bozza che si può toccare. */
async function trovaBase(amb, copia, registro, id, sullaBozza) {
  const [pubblicato, bozza] = await Promise.all([
    amb.client.getDocument(id),
    amb.chiave ? amb.client.getDocument(idBozza(id)) : undefined,
  ]);
  if (bozza) {
    const nostra = registro.bozze[bozza._id];
    if (nostra?.rev === bozza._rev) {
      if (pubblicato && nostra.pubblicato !== pubblicato._rev) throw new Error('la pagina online è cambiata dopo questa bozza: Alex decide se buttarla');
      return { base: bozza, pubblicato };
    }
    if (!sullaBozza) throw new Error('c\'è già una bozza di Alex: non la tocco. Se è d\'accordo, rilancia con --sulla-bozza');
    if (copia.documenti.get(bozza._id)?._rev !== bozza._rev) throw new Error('la bozza è cambiata dopo "leggi": rilancialo');
    return { base: bozza, pubblicato };
  }
  if (!pubblicato) throw new Error('il documento non c\'è più');
  if (copia.documenti.get(id)?._rev !== pubblicato._rev) throw new Error('il documento è cambiato dopo "leggi": rilancialo');
  return { base: pubblicato, pubblicato };
}

async function pianifica(file, sullaBozza, amb) {
  const schemi = await caricaSchemi();
  const copia = ultimaCopia(amb.cartella);
  const registro = leggiRegistro(amb.cartella);
  const testo = readFileSync(file, 'utf8');
  const piani = [];

  if (file.endsWith('.md')) {
    const riferimento = (nome, tipi) => {
      const id = trovaId(copia, nome);
      const doc = copia.documenti.get(id);
      if (!doc) throw new Error(`"${nome}" non è pubblicato: non si può collegare`);
      if (!tipi.includes(doc._type)) throw new Error(`"${nome}" è ${doc._type}, qui serve ${tipi.join(' o ')}`);
      return id;
    };
    const { id, documento } = documentoNuovo(testo, schemi, TIPI_NUOVI, riferimento);
    const piano = { id, tipo: documento._type, nuovo: true, atteso: { _id: idBozza(id), ...documento }, voci: [], saltate: [], errori: [], avvisi: [] };
    // Si guarda Sanity adesso, non la copia: Alex può aver aperto una storia con lo stesso slug
    const oggi = await amb.client.fetch('*[_type == $tipo]{_id, _type, slug}', { tipo: documento._type }, { perspective: amb.chiave ? 'raw' : 'published' });
    const doppio = documento.slug && oggi.some((d) => d._type === documento._type && d.slug?.current === documento.slug.current);
    const [online, bozza] = await Promise.all([amb.client.getDocument(id), amb.chiave ? amb.client.getDocument(idBozza(id)) : undefined]);
    if (doppio || online || bozza) piano.errori.push('questo documento c\'è già: per cambiarlo serve un file di modifiche');
    for (const campo of schemi.get(documento._type).fields) {
      if (!vuoto(documento[campo.name]) || campo.hidden) continue;
      const foto = campo.type === 'image' || campo.of?.some((o) => o.type === 'image' || o.fields?.some((f) => f.type === 'image'));
      if ('required' in regole(campo) && !foto) piano.errori.push(`${campo.name}: è obbligatorio e manca`);
      else if (foto) piano.avvisi.push(`${campo.name}: lo riempie Alex in Studio`);
      else piano.avvisi.push(`${campo.name}: vuoto`);
    }
    // Tutto quello che finirà nella bozza si vede nella prova: tag, riferimenti e link compresi
    for (const { percorso, definizione, valore } of campi(schemi.get(documento._type), documento)) {
      const paragrafo = blocco(definizione, valore);
      const letto = paragrafo ? testoDi(valore) : valore?.current ?? valore?._ref ?? valore;
      if (vuoto(letto) || typeof letto === 'object') continue;
      const mostra = paragrafo ? testoConLink(valore) : valore._ref ? `→ ${copia.documenti.get(letto)?.slug?.current ?? letto}` : undefined;
      piano.voci.push({ campo: percorso, definizione, prima: '', dopo: String(letto), mostra });
    }
    if (documento.slug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(documento.slug.current)) piano.errori.push('slug: solo minuscole, numeri e trattini');
    piani.push(piano);
  } else {
    const visti = new Set();
    for (const { documento, modifiche } of leggiModifiche(file, testo)) {
      if (!documento || !modifiche?.length) throw new Error('ogni blocco vuole "documento" e almeno una modifica');
      const id = trovaId(copia, documento);
      if (visti.has(id)) throw new Error(`"${documento}" compare due volte: unisci le modifiche`);
      visti.add(id);
      const piano = { id, voci: [], saltate: [], errori: [], avvisi: [] };
      piani.push(piano);
      try {
        const { base, pubblicato } = await trovaBase(amb, copia, registro, id, sullaBozza);
        const tipo = schemi.get(base._type);
        if (!tipo) throw new Error(`tipo sconosciuto: ${base._type}`);
        Object.assign(piano, { tipo: base._type, base, pubblicato, set: {}, unset: [] });
        const lavoro = structuredClone(base);
        const conLink = new Set();
        for (const voce of modifiche) {
          // Ogni voce lavora su una copia: se si salta, non lascia niente a metà
          const tentativo = structuredClone(lavoro);
          try {
            const esito = applica(tentativo, tipo, voce);
            for (const k of Object.keys(lavoro)) delete lavoro[k];
            Object.assign(lavoro, tentativo);
            if (esito.set) piano.set[esito.set[0]] = esito.set[1];
            else piano.unset.push(esito.unset);
            if (esito.link) conLink.add(esito.paragrafo);
            if (conLink.has(esito.paragrafo)) {
              // Un link divide il testo in pezzi: del paragrafo si scrive l'elenco intero, non il singolo pezzo
              for (const k of Object.keys(piano.set)) if (k.startsWith(`${esito.paragrafo}.children[`)) delete piano.set[k];
              piano.set[`${esito.paragrafo}.children`] = esito.valore.children;
              piano.set[`${esito.paragrafo}.markDefs`] = esito.valore.markDefs;
            }
            piano.voci.push({ campo: voce.campo, ...esito });
          } catch (errore) {
            if (errore.salta) piano.saltate.push(`${voce.campo}: ${errore.message}`);
            else piano.errori.push(errore.message);
          }
        }
        const scontro = Object.keys(piano.set).find((s) => piano.unset.some((u) => s === u || s.startsWith(`${u}.`)));
        if (scontro) piano.errori.push(`${scontro}: è cambiato e tolto nello stesso file`);
        piano.atteso = { ...lavoro, _id: idBozza(id) };
      } catch (errore) {
        piano.errori.push(errore.message);
      }
    }
  }

  // Le bozze scritte da qui dopo l'ultima copia: nella copia non ci sono ancora
  const scritte = Object.entries(registro.bozze).filter(([, b]) => b.quando > copia.quando)
    .map(([id]) => JSON.parse(readFileSync(fileBozza(amb.cartella, id), 'utf8')));
  const contesto = preparaContesto(schemi, copia, scritte, piani.filter((p) => p.atteso).map((p) => p.atteso));
  for (const piano of piani) {
    for (const voce of piano.voci) {
      const { errori, avvisi } = controlla({ tipo: piano.tipo, ...voce }, contesto);
      piano.errori.push(...errori.map((e) => `${voce.campo}: ${e}`));
      piano.avvisi.push(...avvisi.map((a) => `${voce.campo}: ${a}`));
    }
  }
  const impronta = createHash('sha256').update(`${sullaBozza} ${testo}`).digest('hex');
  const basi = Object.fromEntries(piani.map((p) => [p.id, p.base?._rev ?? null]));
  return { piani, registro, impronta, basi };
}

function stampaPiano({ piani }, amb) {
  for (const p of piani) {
    const da = p.nuovo ? 'documento nuovo' : p.base?._id.startsWith('drafts.') ? 'sopra la bozza che c\'è' : 'dalla versione online';
    amb.stampa(`\n■ ${p.atteso?.slug?.current ?? p.id} · ${p.tipo ?? '?'} · ${da}`);
    for (const v of p.voci) {
      amb.stampa(`\n  ${v.campo}`);
      if (!p.nuovo) amb.stampa(`    oggi:  ${v.prima || '(vuoto)'}`);
      amb.stampa(`    nuovo: ${v.mostra ?? v.dopo ?? (v.unset.endsWith(']') ? '(tolto dall\'elenco)' : '(vuoto)')}`);
    }
    for (const s of p.saltate) amb.stampa(`  ↷ saltata — ${s}`);
    for (const a of p.avvisi) amb.stampa(`  ⚠ ${a}`);
    for (const e of p.errori) amb.stampa(`  ✖ ${e}`);
  }
  const somma = (k) => piani.reduce((n, p) => n + p[k].length, 0);
  amb.stampa(`\n${somma('voci')} modifiche, ${somma('saltate')} saltate, ${somma('avvisi')} avvisi, ${somma('errori')} errori`);
  return { voci: somma('voci'), errori: somma('errori'), saltate: somma('saltate') };
}

// ----------------------------------------------------------------- i comandi

async function leggi(amb) {
  const schemi = await caricaSchemi();
  const documenti = await amb.client.fetch('*[_type in $tipi] | order(_type asc, _id asc)', { tipi: [...schemi.keys()] }, { perspective: amb.chiave ? 'raw' : 'published' });
  if (!documenti.length) throw new Error('nessun documento letto: la copia non è stata fatta');
  const quando = amb.adesso().toISOString();
  const cartella = join(amb.cartella, 'copie', quando.replace(/[:.]/g, '-'));
  mkdirSync(cartella, { recursive: true });
  const indice = documenti.map((d) => {
    // L'id nel nome tiene distinti due documenti con lo stesso slug
    const file = `${d._type}--${(d.slug?.current ?? '').replace(/[^\w-]/g, '_').slice(0, 80)}--${d._id}.json`;
    writeFileSync(join(cartella, file), JSON.stringify(d, null, 2));
    return { _id: d._id, _type: d._type, _rev: d._rev, _updatedAt: d._updatedAt, slug: d.slug?.current, file };
  });
  // L'indice si scrive per ultimo: una copia senza indice è una copia a metà, e non viene usata
  writeFileSync(join(cartella, 'indice.json'), JSON.stringify({ quando, conBozze: amb.chiave, documenti: indice }, null, 2));
  const bozze = indice.filter((d) => d._id.startsWith('drafts.'));
  amb.stampa(`${indice.length - bozze.length} documenti online${amb.chiave ? ` e ${bozze.length} bozze` : ' (senza chiave le bozze non si vedono)'} in ${cartella}`);
  for (const b of bozze) amb.stampa(`  bozza aperta: ${b._type} ${b.slug ?? b._id}`);
  return 0;
}

async function alt(nome, sullaBozza, amb) {
  const schemi = await caricaSchemi();
  const copia = ultimaCopia(amb.cartella);
  const id = trovaId(copia, nome);
  const { base } = await trovaBase(amb, copia, leggiRegistro(amb.cartella), id, sullaBozza);
  const tutti = [...campi(schemi.get(base._type), base)];
  const mancanti = tutti
    .filter(({ percorso, valore }) => percorso.endsWith('.alt') && vuoto(valore))
    .map(({ percorso }) => ({ percorso, ref: tutti.find((t) => `${t.percorso}.alt` === percorso)?.valore?.asset?._ref }))
    .filter((f) => f.ref);
  if (!mancanti.length) {
    amb.stampa('nessuna foto senza alt');
    return 0;
  }
  const cartella = join(amb.cartella, 'alt', base.slug?.current ?? id);
  const elenco = join(cartella, 'alt.txt');
  if (existsSync(elenco)) throw new Error(`c'è già un elenco: ${elenco}. Usalo, o spostalo`);
  mkdirSync(cartella, { recursive: true });
  const righe = [`documento: ${id}`, '# Un alt per riga, dopo la freccia. Una riga lasciata vuota si salta.'];
  const daScaricare = mancanti.map(({ percorso, ref }, i) => {
    const m = /^image-([a-f0-9]+-\d+x\d+)-([a-z]+)$/.exec(ref);
    if (!m) throw new Error(`foto non riconosciuta: ${ref}`);
    const file = `${String(i + 1).padStart(2, '0')}.jpg`;
    righe.push(`# ${file}`, `${percorso} → `);
    return { file, url: `https://cdn.sanity.io/images/${amb.progetto}/${amb.dataset}/${m[1]}.${m[2]}?w=700&fm=jpg&q=70` };
  });
  const coda = [...daScaricare];
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let f = coda.shift(); f; f = coda.shift()) writeFileSync(join(cartella, f.file), await amb.scarica(f.url));
  }));
  writeFileSync(elenco, `${righe.join('\n')}\n`);
  amb.stampa(`${mancanti.length} foto senza alt. Miniature ed elenco da compilare: ${elenco}`);
  return 0;
}

async function prova(file, sullaBozza, amb) {
  const piano = await pianifica(file, sullaBozza, amb);
  const { voci, errori, saltate } = stampaPiano(piano, amb);
  if (!amb.chiave) amb.stampa('Senza chiave le bozze aperte non si vedono: "scrivi" le ricontrolla.');
  if (errori || !voci) return 1;
  piano.registro.prove[piano.impronta] = { file: basename(file), quando: amb.adesso().toISOString(), basi: piano.basi };
  salvaRegistro(amb.cartella, piano.registro);
  amb.stampa('Non ho scritto niente.');
  return saltate ? 2 : 0;
}

async function scrivi(file, sullaBozza, amb) {
  if (!amb.chiave) throw new Error('manca SANITY_BOZZE_TOKEN in .env.local: la crea Alex');
  const piano = await pianifica(file, sullaBozza, amb);
  const provato = piano.registro.prove[piano.impronta];
  if (!provato) throw new Error('questo file non è passato da "prova", o è cambiato dopo');
  if (!isDeepStrictEqual(provato.basi, piano.basi)) throw new Error('i documenti sono cambiati dopo "prova": rilanciala');
  const { voci, errori, saltate } = stampaPiano(piano, amb);
  if (errori || !voci) throw new Error('ci sono errori: non ho scritto niente');

  let problemi = 0;
  for (const p of piano.piani.filter((x) => x.voci.length)) {
    const id = idBozza(p.id);
    const sopra = p.base?._id === id;
    await spedisci(amb.client, sopra
      ? [{ patch: { id, ifRevisionID: p.base._rev, ...(Object.keys(p.set).length && { set: p.set }), ...(p.unset.length && { unset: p.unset }) } }]
      // "create" fallisce se nel frattempo Alex ha aperto una bozza: non la sovrascrive
      : [{ create: { _id: id, ...contenuto(p.atteso) } }]);
    const [scritta, online] = await Promise.all([amb.client.getDocument(id), amb.client.getDocument(p.id)]);
    const uguale = scritta && isDeepStrictEqual(contenuto(scritta), contenuto(p.atteso));
    const intatta = online?._rev === p.pubblicato?._rev;
    if (uguale) {
      mkdirSync(join(amb.cartella, 'bozze'), { recursive: true });
      writeFileSync(fileBozza(amb.cartella, id), JSON.stringify(scritta, null, 2));
      piano.registro.bozze[id] = { rev: scritta._rev, pubblicato: online?._rev ?? null, quando: amb.adesso().toISOString() };
    }
    salvaRegistro(amb.cartella, piano.registro);
    if (!uguale || !intatta) problemi += 1;
    amb.stampa(`\n${uguale ? '✔ bozza scritta e riletta' : '✖ la bozza riletta è diversa da quella attesa'} · ${intatta ? 'pagina online invariata' : '✖ la pagina online è cambiata nel frattempo'}`);
    amb.stampa(`  ${STUDIO}/id=${p.id};type=${p.tipo}`);
  }
  return problemi ? 1 : saltate ? 2 : 0;
}

export async function main(argv, amb) {
  const pulisci = (testo) => (amb.segreto ? String(testo).replaceAll(amb.segreto, '•••') : String(testo));
  const ambiente = { adesso: () => new Date(), ...amb, stampa: (testo) => amb.stampa(pulisci(testo)) };
  const sullaBozza = argv.includes('--sulla-bozza');
  const [comando, argomento, ...resto] = argv.filter((a) => a !== '--sulla-bozza');
  try {
    if (resto.length || argv.some((a) => a.startsWith('--') && a !== '--sulla-bozza')) throw new Error('argomenti non capiti');
    if (comando === 'leggi' && !argomento) return await leggi(ambiente);
    if (comando === 'alt' && argomento) return await alt(argomento, sullaBozza, ambiente);
    if (comando === 'prova' && argomento) return await prova(argomento, sullaBozza, ambiente);
    if (comando === 'scrivi' && argomento) return await scrivi(argomento, sullaBozza, ambiente);
    throw new Error('comandi: leggi · alt <documento> · prova <file> · scrivi <file>');
  } catch (errore) {
    ambiente.stampa(`✖ ${errore.message}`);
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const fileEnv = join(RADICE, '.env.local');
  // Solo le tre voci che servono: le altre chiavi del sito non entrano in questo programma
  const env = existsSync(fileEnv) ? parseEnv(readFileSync(fileEnv, 'utf8')) : {};
  const progetto = env.NEXT_PUBLIC_SANITY_PROJECT_ID;
  const dataset = env.NEXT_PUBLIC_SANITY_DATASET;
  const segreto = env.SANITY_BOZZE_TOKEN || undefined;
  if (!progetto || !dataset) {
    console.error('✖ in .env.local mancano progetto e dataset di Sanity');
    process.exit(1);
  }
  process.exitCode = await main(process.argv.slice(2), {
    client: createClient({ projectId: progetto, dataset, apiVersion: '2026-03-01', useCdn: false, token: segreto }),
    chiave: Boolean(segreto),
    segreto,
    progetto,
    dataset,
    cartella: join(RADICE, '.sanity-bozze'),
    stampa: (testo) => console.log(testo),
    scarica: async (url) => {
      const risposta = await fetch(url);
      if (!risposta.ok) throw new Error(`foto non scaricata (${risposta.status})`);
      return Buffer.from(await risposta.arrayBuffer());
    },
  });
}
