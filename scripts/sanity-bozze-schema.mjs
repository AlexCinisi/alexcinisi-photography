/**
 * Gli schemi veri di src/sanity/schemas, letti da Node senza avviare Studio,
 * e i percorsi dei campi: "faqs[a1b2].answer".
 */

import { registerHooks } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';

const CARTELLA = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'sanity', 'schemas');

// Gli schemi importano da 'sanity' solo tre funzioni che restituiscono quello che ricevono.
const FINTO_SANITY = `data:text/javascript,${encodeURIComponent(
  'export const defineType=x=>x;export const defineField=x=>x;export const defineArrayMember=x=>x;',
)}`;

let schemi;
export async function caricaSchemi() {
  if (schemi) return schemi;
  const agganci = registerHooks({
    resolve(nome, contesto, prossimo) {
      if (nome === 'sanity') return { url: FINTO_SANITY, shortCircuit: true };
      if (nome.startsWith('.') && contesto.parentURL?.endsWith('.ts')) {
        const url = new URL(`${nome}.ts`, contesto.parentURL);
        if (existsSync(url)) return { url: url.href, shortCircuit: true };
      }
      return prossimo(nome, contesto);
    },
    load(url, contesto, prossimo) {
      return prossimo(url, url.endsWith('.ts') ? { ...contesto, format: 'module-typescript' } : contesto);
    },
  });
  try {
    const modulo = await import(pathToFileURL(join(CARTELLA, 'index.ts')).href);
    schemi = new Map(modulo.schemaTypes.map((t) => [t.name, t]));
  } finally {
    agganci.deregister();
  }
  return schemi;
}

/** Le regole dichiarate in `validation`, senza eseguirle: { required: [], max: [160] }. */
export function regole(campo) {
  const viste = {};
  const Rule = new Proxy({}, {
    get: (_, nome) => (...argomenti) => {
      viste[nome] ??= argomenti;
      return Rule;
    },
  });
  if (typeof campo.validation === 'function') campo.validation(Rule);
  return viste;
}

/** Il nome del membro di un elenco: quello del suo _type, o l'unico che c'è. */
function membro(campo, elemento) {
  const membri = campo.of ?? [];
  if (membri.length === 1) return membri[0];
  return membri.find((m) => (m.name ?? m.type) === elemento?._type);
}

export function leggiPercorso(testo) {
  const parti = [];
  const segno = /([A-Za-z_][A-Za-z0-9_]*)|\[([A-Za-z0-9_-]+)\]|\./y;
  let attesoNome = true;
  while (segno.lastIndex < testo.length) {
    const inizio = segno.lastIndex;
    const m = segno.exec(testo);
    const valido = m && (m[1] ? attesoNome : !attesoNome);
    if (!valido) throw new Error(`percorso non valido: "${testo}" (posizione ${inizio + 1})`);
    if (m[1]) parti.push({ nome: m[1] });
    else if (m[2]) parti.push({ chiave: m[2] });
    attesoNome = m[0] === '.';
  }
  if (attesoNome) throw new Error(`percorso non valido: "${testo}"`);
  return parti;
}

export const scriviPercorso = (parti) =>
  parti.map((p, i) => (p.nome ? `${i ? '.' : ''}${p.nome}` : `[_key=="${p.chiave}"]`)).join('');

/** Definizione e valore di un campo. Errore se il campo non è nello schema o l'elemento non c'è. */
export function trovaCampo(tipo, documento, parti) {
  let definizione = tipo;
  let valore = documento;
  let genitore;
  for (const parte of parti) {
    genitore = valore;
    if (parte.nome) {
      const campo = (definizione.fields ?? []).find((f) => f.name === parte.nome);
      if (!campo) throw new Error(`il campo "${parte.nome}" non è nello schema di ${tipo.name}`);
      definizione = campo;
      valore = valore?.[parte.nome];
    } else {
      if (definizione.type !== 'array') throw new Error(`"${definizione.name}" non è un elenco`);
      const elemento = (Array.isArray(valore) ? valore : []).find((e) => e?._key === parte.chiave);
      if (!elemento) {
        // Non è un errore di chi scrive il file: oggi quell'elemento non c'è (più)
        throw Object.assign(new Error(`nessun elemento con chiave "${parte.chiave}" in "${definizione.name}"`), { salta: true });
      }
      const def = membro(definizione, elemento);
      if (!def) throw new Error(`tipo di elemento sconosciuto in "${definizione.name}"`);
      definizione = def;
      valore = elemento;
    }
  }
  return { definizione, valore, genitore };
}

/** Passa su tutti i campi del documento che esistono nello schema. */
export function* campi(definizione, valore, percorso = '') {
  for (const campo of definizione.fields ?? []) {
    const qui = percorso ? `${percorso}.${campo.name}` : campo.name;
    const v = valore?.[campo.name];
    yield { percorso: qui, definizione: campo, valore: v };
    if (campo.type === 'array' && Array.isArray(v)) {
      for (const [i, elemento] of v.entries()) {
        const def = membro(campo, elemento);
        if (!def) continue;
        // Le voci di testo semplice (i tag) non hanno chiave: si contano
        const dentro = `${qui}[${elemento?._key ?? i + 1}]`;
        yield { percorso: dentro, definizione: def, valore: elemento };
        yield* campi(def, elemento, dentro);
      }
    } else if (v && campo.fields) {
      yield* campi(campo, v, qui);
    }
  }
}
