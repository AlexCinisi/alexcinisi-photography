/**
 * Da un file breve al formato di Sanity: campi in testa, poi il testo in Markdown.
 * Quello che non è previsto dà errore: niente viene buttato in silenzio.
 */

import { createHash } from 'node:crypto';

const impronta = (testo, lunghezza = 12) => createHash('sha256').update(testo).digest('hex').slice(0, lunghezza);

export const testoDi = (blocco) => (blocco.children ?? []).map((c) => c.text ?? '').join('');

/** Come testoDi, con gli indirizzi dei link: chi approva deve vederli. */
export const testoConLink = (blocco) => (blocco.children ?? []).map((c) => {
  const link = (blocco.markDefs ?? []).find((m) => c.marks?.includes(m._key));
  return link ? `${c.text} (→ ${link.href})` : c.text ?? '';
}).join('');

/** Collega un pezzo che c'è già in un paragrafo: il testo e gli altri segni restano quelli. */
export function mettiLink(paragrafo, pezzo, href) {
  if (!/^(https:\/\/|mailto:)[^\s]+$/.test(href)) throw new Error(`link da scrivere intero, con https://: ${href}`);
  const i = paragrafo.children.findIndex((c) => c.text?.includes(pezzo));
  const figlio = paragrafo.children[i];
  if (!figlio) return 'il pezzo passa sopra un grassetto o un link: va collegato in Studio';
  const definiti = paragrafo.markDefs ?? [];
  if (definiti.some((m) => m._type === 'link' && figlio.marks?.includes(m._key))) return 'è già dentro un link';
  const chiave = impronta(`link ${paragrafo._key} ${pezzo} ${href}`);
  const da = figlio.text.indexOf(pezzo);
  const parti = [
    { text: figlio.text.slice(0, da) },
    { text: pezzo, marks: [...(figlio.marks ?? []), chiave] },
    { text: figlio.text.slice(da + pezzo.length) },
  ].filter((p) => p.text);
  // La prima parte tiene la chiave di prima, le altre ne hanno una nuova
  paragrafo.children.splice(i, 1, ...parti.map((p, n) => ({ ...figlio, ...p, _key: n ? impronta(`${chiave} ${n}`) : figlio._key })));
  paragrafo.markDefs = [...definiti, { _key: chiave, _type: 'link', href }];
  return null;
}

/** **grassetto**, *corsivo* e [testo](https://…), anche uno dentro l'altro. */
function inLinea(testo, segni = [], link = []) {
  const pezzi = [];
  let libero = '';
  const chiudi = () => {
    if (libero) pezzi.push({ testo: libero, segni });
    libero = '';
  };
  let i = 0;
  while (i < testo.length) {
    if (testo[i] === '\\' && i + 1 < testo.length) {
      libero += testo[i + 1];
      i += 2;
      continue;
    }
    const doppio = testo.startsWith('**', i);
    if (doppio || testo[i] === '*') {
      const segno = doppio ? '**' : '*';
      let fine = testo.indexOf(segno, i + segno.length);
      // Un asterisco singolo non si chiude sulla metà di un grassetto
      while (!doppio && fine !== -1 && testo[fine + 1] === '*') fine = testo.indexOf('*', fine + 2);
      if (fine <= i + segno.length) throw new Error(`"${segno}" senza chiusura in: ${testo.slice(0, 60)}`);
      chiudi();
      pezzi.push(...inLinea(testo.slice(i + segno.length, fine), [...segni, doppio ? 'strong' : 'em'], link).pezzi);
      i = fine + segno.length;
      continue;
    }
    if (testo[i] === '!' && testo[i + 1] === '[') throw new Error('le foto le carica Alex in Studio: togli "![…]"');
    // L'indirizzo può contenere parentesi, purché chiuse: …/Noto_(Italy)
    const m = testo[i] === '[' && /^\[([^\]]+)\]\(((?:[^()\s]|\([^()\s]*\))+)\)/.exec(testo.slice(i));
    if (!m && /^\[[^\]]*\]\(/.test(testo.slice(i))) throw new Error(`link scritto male: ${testo.slice(i, i + 60)}`);
    if (m) {
      if (!/^(https:\/\/|mailto:)/.test(m[2])) throw new Error(`link da scrivere intero, con https://: ${m[2]}`);
      chiudi();
      const chiave = impronta(`link ${link.length} ${m[2]}`);
      link.push({ _key: chiave, _type: 'link', href: m[2] });
      pezzi.push(...inLinea(m[1], [...segni, chiave], link).pezzi);
      i += m[0].length;
      continue;
    }
    libero += testo[i];
    i += 1;
  }
  chiudi();
  return { pezzi, link };
}

// Segni che il formato non prevede: finirebbero scritti così nella pagina
const NON_PREVISTI = /`|<\/?[a-z][^>]*>|&[a-z]+;|&#\d+;|~~|(?:^|[^\p{L}\p{N}])_{1,2}[^_\s][^_]*_{1,2}(?=$|[^\p{L}\p{N}])/iu;

function blocco(stile, testo, indice, elenco) {
  // Gli indirizzi possono avere trattini bassi: si guarda il testo senza
  const strano = NON_PREVISTI.exec(testo.replace(/\]\([^\s]*\)/g, ']'));
  if (strano) throw new Error(`formato non previsto: ${strano[0].trim()}`);
  const { pezzi, link } = inLinea(testo);
  // Quello che resta di un link scritto male: "[a [b] c](…)", "[x] (https://…)", "[x][1]"
  const resto = /\]\s?\((?:https?:|mailto:|\/)|\]\[/.exec(pezzi.map((p) => p.testo).join(''));
  if (resto) throw new Error(`link scritto male in: ${testo.slice(0, 60)}`);
  const chiave = impronta(`${indice} ${stile} ${testo}`);
  return {
    _key: chiave,
    _type: 'block',
    style: stile,
    ...(elenco && { listItem: elenco, level: 1 }),
    markDefs: link,
    children: pezzi.map((p, i) => ({ _key: impronta(`${chiave} ${i}`), _type: 'span', marks: p.segni, text: p.testo })),
  };
}

export function daMarkdown(markdown) {
  const blocchi = [];
  let paragrafo = [];
  const metti = (stile, testo, elenco) => blocchi.push(blocco(stile, testo.trim(), blocchi.length, elenco));
  const chiudi = () => {
    if (paragrafo.length) metti('normal', paragrafo.join(' '));
    paragrafo = [];
  };
  let dopoVoce = false;
  for (const grezza of markdown.split('\n')) {
    const riga = grezza.trim();
    const eraVoce = dopoVoce;
    // Oltre due cifre non è un elenco: "2026. A year" è un paragrafo
    dopoVoce = /^(?:[->]|\d{1,2}\.)\s/.test(riga);
    let m;
    if (/\S(?: {2,}|\\)$/.test(grezza)) throw new Error(`a capo forzato non previsto: ${riga.slice(0, 60)}`);
    if (/^\s/.test(grezza) && /^(?:[-*+]|\d{1,2}[.)])\s/.test(riga)) throw new Error(`gli elenchi dentro altri elenchi non sono previsti: ${riga.slice(0, 60)}`);
    if (!riga) chiudi();
    else if (/^#\s/.test(riga)) throw new Error(`"# " è il titolo della pagina, che è già un campo: usa "## ". Riga: ${riga}`);
    else if (/^(<|\||```|---)/.test(riga)) throw new Error(`formato non previsto: ${riga.slice(0, 60)}`);
    else if (/^#.*\s#+$/.test(riga)) throw new Error(`togli i cancelletti in fondo: ${riga.slice(0, 60)}`);
    else if ((m = /^(#{2,4})\s+(.+)/.exec(riga))) { chiudi(); metti(`h${m[1].length}`, m[2]); }
    else if ((m = /^>\s+(.+)/.exec(riga))) { chiudi(); metti('blockquote', m[1]); }
    else if ((m = /^-\s+(.+)/.exec(riga))) { chiudi(); metti('normal', m[1], 'bullet'); }
    else if ((m = /^\d{1,2}\.\s+(.+)/.exec(riga))) { chiudi(); metti('normal', m[1], 'number'); }
    else if (/^(?:[#>+=~_]|[-*]\s|-\S|\d{1,2}[.)](?:\s|$)|\*{3})/.test(riga)) throw new Error(`formato non previsto: ${riga.slice(0, 60)}`);
    else if (eraVoce) throw new Error(`una voce sta su una riga sola; prima di un paragrafo lascia una riga vuota: ${riga.slice(0, 60)}`);
    else paragrafo.push(riga);
  }
  chiudi();
  return blocchi;
}

/** Testa fra due righe "---", poi il testo. "=== campo ===" cambia il campo in cui va il testo. */
export function leggiFile(contenuto) {
  const m = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(contenuto.replace(/\r\n/g, '\n'));
  if (!m) throw new Error('il file deve cominciare con i campi fra due righe "---"');
  const testa = {};
  let elenco;
  for (const riga of m[1].split('\n')) {
    if (!riga.trim()) continue;
    const voce = /^\s*-\s+(.+)$/.exec(riga);
    if (voce) {
      if (!elenco) throw new Error(`voce di elenco fuori posto: ${riga}`);
      elenco.push(voce[1].trim());
      continue;
    }
    const campo = /^([A-Za-z][A-Za-z0-9]*):\s*(.*)$/.exec(riga);
    if (!campo) throw new Error(`riga non capita: ${riga}`);
    if (campo[1] in testa) throw new Error(`campo scritto due volte: ${campo[1]}`);
    elenco = campo[2] ? undefined : [];
    testa[campo[1]] = campo[2] ? campo[2].trim() : elenco;
  }
  const sezioni = [];
  let sezione = { campo: null, righe: [] };
  for (const riga of m[2].split('\n')) {
    const titolo = /^===\s*([A-Za-z][A-Za-z0-9]*)\s*===$/.exec(riga.trim());
    if (titolo) {
      sezioni.push(sezione);
      sezione = { campo: titolo[1], righe: [] };
    } else sezione.righe.push(riga);
  }
  sezioni.push(sezione);
  return {
    testa,
    testi: sezioni.map((s) => ({ campo: s.campo, testo: s.righe.join('\n').trim() })).filter((s) => s.testo),
  };
}

function converti(campo, grezzo, risolviRiferimento) {
  if (campo.type === 'array') {
    const voci = Array.isArray(grezzo) ? grezzo : grezzo.split(',').map((v) => v.trim()).filter(Boolean);
    const [membro] = campo.of;
    if (campo.of.length !== 1 || membro.type === 'image' || membro.type === 'block') throw new Error(`"${campo.name}" non si compila dalla testa del file`);
    return voci.map((voce, i) => {
      if (membro.type === 'string') return voce;
      const _key = impronta(`${campo.name} ${i} ${voce}`);
      if (membro.type === 'reference') return { _key, ...converti(membro, voce, risolviRiferimento) };
      const oggetto = { _key, ...(membro.name && { _type: membro.name }) };
      for (const parte of voce.split(' | ')) {
        const m = /^\s*([A-Za-z][A-Za-z0-9]*):\s*(.+)$/.exec(parte);
        const def = m && membro.fields.find((f) => f.name === m[1]);
        if (!def) throw new Error(`"${campo.name}", parte non capita: ${parte}`);
        if (m[1] in oggetto) throw new Error(`"${campo.name}", "${m[1]}" scritto due volte: ${voce}`);
        oggetto[m[1]] = converti(def, m[2].trim(), risolviRiferimento);
      }
      return oggetto;
    });
  }
  if (Array.isArray(grezzo)) throw new Error(`"${campo.name}" è vuoto: scrivi un valore o togli la riga`);
  switch (campo.type) {
    case 'string': case 'text': case 'url': case 'date':
      return grezzo;
    case 'slug':
      return { _type: 'slug', current: grezzo };
    case 'number':
      if (!/^-?\d+(\.\d+)?$/.test(grezzo)) throw new Error(`"${campo.name}" vuole un numero`);
      return Number(grezzo);
    case 'boolean':
      if (!/^(sì|si|no|true|false)$/.test(grezzo)) throw new Error(`"${campo.name}" vuole sì o no`);
      return /^(s|t)/.test(grezzo);
    case 'reference':
      return { _type: 'reference', _ref: risolviRiferimento(grezzo, campo.to.map((t) => t.type)) };
    case 'image': case 'file':
      throw new Error(`"${campo.name}": le foto le carica Alex in Studio`);
    default:
      throw new Error(`"${campo.name}": tipo ${campo.type} non previsto`);
  }
}

/** Il documento nuovo, senza _id. L'identificativo dipende da tipo e indirizzo: due lanci, una bozza sola. */
export function documentoNuovo(contenuto, schemi, tipiAmmessi, risolviRiferimento) {
  const { testa, testi } = leggiFile(contenuto);
  const tipo = schemi.get(testa.tipo);
  if (!tipo || !tipiAmmessi.includes(testa.tipo)) throw new Error(`"tipo" deve essere uno fra: ${tipiAmmessi.join(', ')}`);
  delete testa.tipo;

  const documento = { _type: tipo.name };
  for (const campo of tipo.fields) {
    if (campo.initialValue !== undefined && typeof campo.initialValue !== 'function') documento[campo.name] = campo.initialValue;
  }
  for (const [nome, grezzo] of Object.entries(testa)) {
    const campo = tipo.fields.find((f) => f.name === nome);
    if (!campo) throw new Error(`il campo "${nome}" non è nello schema di ${tipo.name}`);
    documento[nome] = converti(campo, grezzo, risolviRiferimento);
  }
  const campiTesto = tipo.fields.filter((f) => f.type === 'array' && f.of.some((o) => o.type === 'block')).map((f) => f.name);
  for (const { campo, testo } of testi) {
    const nome = campo ?? (campiTesto.length === 1 ? campiTesto[0] : null);
    if (!nome) throw new Error(`scrivi in quale campo va il testo, con una riga "=== campo ===": ${campiTesto.join(', ') || 'questo tipo non ne ha'}`);
    if (!campiTesto.includes(nome)) throw new Error(`"${nome}" non è un campo di testo lungo di ${tipo.name}`);
    if (documento[nome]) throw new Error(`"${nome}" è scritto due volte`);
    documento[nome] = daMarkdown(testo);
  }
  const nome = documento.slug?.current ?? [documento.coupleName, documento.source, documento.reviewDate].join(' ');
  const h = impronta(`${tipo.name} ${nome}`, 32);
  const id = `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  return { id, documento };
}
