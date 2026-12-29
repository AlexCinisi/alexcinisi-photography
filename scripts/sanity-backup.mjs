#!/usr/bin/env node
/**
 * Copia di sicurezza di Sanity: testi, bozze, foto e file in un archivio solo.
 *
 *   npm run backup:sanity            scarica tutto e controlla i conteggi
 *   npm run backup:sanity -- --eta   dice quanto è vecchia l'ultima copia; esce 1 oltre i 30 giorni
 *
 * L'archivio va in ../backup-sanity/, fuori da questo repo che è pubblico: dentro ci sono le bozze.
 * Per rimetterlo in Sanity: npx sanity datasets import <archivio> <dataset>
 */
import { execFile, spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseEnv, promisify } from 'node:util';
import { createClient } from '@sanity/client';

const RADICE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CARTELLA = resolve(RADICE, '../backup-sanity');
const ULTIMA = join(CARTELLA, 'ultima.json');
const GIORNI = 30;

// Le foto e i file si contano a parte; i documenti `_.` sono interni di Sanity e non si esportano
const CONTEGGI = `{
  "documenti": count(*[!(_type in ["sanity.imageAsset", "sanity.fileAsset"]) && !(_id in path("_.**"))]),
  "foto": count(*[_type == "sanity.imageAsset"]),
  "file": count(*[_type == "sanity.fileAsset"])
}`;

const tar = (...argomenti) => promisify(execFile)('tar', argomenti, { maxBuffer: 1024 ** 3 });
const giga = (byte) => `${(byte / 1e9).toFixed(1).replace('.', ',')} GB`;

/** Rilegge l'archivio per intero, quindi si accorge anche se è tagliato o rovinato. */
export async function contaArchivio(archivio) {
  const voci = (await tar('-tzf', archivio)).stdout.split('\n');
  const dati = voci.find((voce) => /(^|\/)data\.ndjson$/.test(voce));
  if (!dati) throw new Error("nell'archivio manca data.ndjson");
  const righe = (await tar('-xzOf', archivio, dati)).stdout.split('\n').filter(Boolean);
  const nella = (cartella) => voci.filter((voce) => new RegExp(`(^|/)${cartella}/[^/]+$`).test(voce)).length;
  return { documenti: righe.length, foto: nella('images'), file: nella('files') };
}

export function differenze(attesi, trovati) {
  return Object.keys(attesi)
    .filter((voce) => attesi[voce] !== trovati[voce])
    .map((voce) => `${voce}: in Sanity ${attesi[voce]}, nell'archivio ${trovati[voce]}`);
}

/** `ultima` è il contenuto di ultima.json, o null se una copia non c'è mai stata. */
export function eta(ultima, oggi = new Date()) {
  if (!ultima) return { vecchia: true, frase: 'Non c’è nessuna copia di Sanity.' };
  const giorni = Math.floor((oggi - new Date(ultima.data)) / 86_400_000);
  const quando = giorni === 0 ? 'di oggi' : giorni === 1 ? 'di ieri' : `di ${giorni} giorni fa`;
  return { vecchia: giorni > GIORNI, frase: `L'ultima copia di Sanity è ${quando}: ${ultima.archivio}` };
}

function esporta(dataset, archivio, chiave) {
  return new Promise((fatto, rotto) => {
    spawn(join(RADICE, 'node_modules/.bin/sanity'), ['datasets', 'export', dataset, archivio], {
      cwd: RADICE,
      stdio: 'inherit',
      env: { ...process.env, SANITY_AUTH_TOKEN: chiave },
    })
      .on('error', rotto)
      .on('close', (codice) => (codice === 0 ? fatto() : rotto(new Error(`l'esportazione si è fermata (codice ${codice})`))));
  });
}

async function copia() {
  const fileEnv = join(RADICE, '.env.local');
  // Solo le tre voci che servono: le altre chiavi del sito non entrano in questo programma
  const env = existsSync(fileEnv) ? parseEnv(readFileSync(fileEnv, 'utf8')) : {};
  const { NEXT_PUBLIC_SANITY_PROJECT_ID: projectId, NEXT_PUBLIC_SANITY_DATASET: dataset, SANITY_BOZZE_TOKEN: token } = env;
  if (!projectId || !dataset || !token) throw new Error('in .env.local mancano progetto, dataset o SANITY_BOZZE_TOKEN: senza la chiave le bozze resterebbero fuori');

  const data = new Date();
  const archivio = join(CARTELLA, `sanity-${dataset}-${data.toISOString().slice(0, 16).replace(':', '')}.tar.gz`);
  mkdirSync(CARTELLA, { recursive: true });
  await esporta(dataset, archivio, token);

  console.log("Rileggo l'archivio…");
  const client = createClient({ projectId, dataset, token, apiVersion: '2026-03-01', useCdn: false, perspective: 'raw' });
  let trovati;
  try {
    const [attesi, letti] = await Promise.all([client.fetch(CONTEGGI), contaArchivio(archivio)]);
    const diverse = differenze(attesi, letti);
    if (diverse.length) throw new Error(`copia incompleta\n  ${diverse.join('\n  ')}`);
    trovati = letti;
  } catch (errore) {
    // Una copia che non torna, o che non si è potuta controllare, non deve sembrare buona
    const dubbia = `${archivio}.da-rifare`;
    renameSync(archivio, dubbia);
    throw new Error(`${errore.message}\n  ${dubbia}`);
  }

  const byte = statSync(archivio).size;
  writeFileSync(ULTIMA, `${JSON.stringify({ data, archivio, byte, ...trovati }, null, 2)}\n`);
  console.log(`✔ ${trovati.documenti} documenti, ${trovati.foto} foto, ${trovati.file} file: ${giga(byte)}\n  ${archivio}`);
  console.log('  Ora è solo su questo Mac: portalo anche in iCloud o su un disco.');
  const vecchie = readdirSync(CARTELLA).filter((nome) => nome.endsWith('.tar.gz') && !archivio.endsWith(nome));
  if (vecchie.length) console.log(`  Copie precedenti nella stessa cartella: ${vecchie.join(', ')}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv.includes('--eta')) {
      const { vecchia, frase } = eta(existsSync(ULTIMA) ? JSON.parse(readFileSync(ULTIMA, 'utf8')) : null);
      console.log(vecchia ? `✖ ${frase} Rifalla con: npm run backup:sanity` : `✔ ${frase}`);
      process.exitCode = vecchia ? 1 : 0;
    } else {
      await copia();
    }
  } catch (errore) {
    console.error(`✖ ${errore.message}`);
    process.exitCode = 1;
  }
}
