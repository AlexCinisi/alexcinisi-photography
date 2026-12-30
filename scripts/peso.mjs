#!/usr/bin/env node
/**
 * peso — pesa le pagine in un Chrome nascosto e si ferma se una supera il suo tetto.
 *
 *   npm run peso                                        la build appena fatta, su questo Mac
 *   npm run peso -- https://alexcinisiphotography.com   il sito online, dopo un push
 *
 * Esce con 1 se, a 390 o a 1440 px:
 *   1. una pagina scarica più KB del suo tetto;
 *   2. arrivano foto che non sono nell'HTML della pagina (il difetto del 28/12/2026:
 *      ogni pagina scaricava anche le foto d'apertura di quelle nel menu);
 *   3. /_next/image risponde: le foto le ridimensiona Sanity, non il server.
 *
 * Passano solo il sito e le foto di Sanity: Tag Manager, statistiche e Turnstile sono
 * fermati, così una misura non conta come visita. Nessuna dipendenza oltre a Node e Chrome.
 */

import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { createServer } from 'node:net';
import { availableParallelism, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RADICE = join(dirname(fileURLToPath(import.meta.url)), '..');

/**
 * KB misurati il 29/12/2026 sul server locale, con un solo corsivo: [telefono, computer].
 * Se una pagina ingrassa per scelta, si rimisura e si cambia la sua riga nello stesso commit.
 */
export const MISURE = {
  '/': [725, 1078],
  '/locations/villa-igiea-wedding-photographer': [474, 1035],
  '/journal/villa-igiea-wedding': [831, 1381],
  '/contact': [470, 683],
  '/proposal-photography-sicily': [443, 713],
  '/proposal-photography-sicily/cefalu': [521, 817],
  '/about': [503, 755],
  '/getting-married-in-sicily': [401, 697],
  '/locations': [753, 922],
};
export const MARGINE = 1.2;

const SCHERMI = [
  { nome: 'telefono', width: 390, height: 844, deviceScaleFactor: 2, mobile: true },
  { nome: 'computer', width: 1440, height: 900, deviceScaleFactor: 1, mobile: false },
];

const CHROME =
  process.env.CHROME ||
  (process.platform === 'darwin'
    ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
    : 'google-chrome');

const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
const idFoto = (url) => url.match(/cdn\.sanity\.io\/images\/[^/]+\/[^/]+\/([0-9a-f]{40})/)?.[1];

/** Che cosa non va in una misura. Elenco vuoto: tutto a posto. */
export function giudica({ kb, tetto, estranee }) {
  const problemi = [];
  if (kb > tetto) problemi.push(`${kb - tetto} KB sopra il tetto`);
  if (estranee > 0) problemi.push(`${estranee} foto di altre pagine`);
  return problemi;
}

// ---------------------------------------------------------------- processi

// Tutto quello che si accende qui si spegne qui, anche se la misura fallisce a metà.
const daSpegnere = [];
function spegni() {
  for (const chiudi of daSpegnere.splice(0).reverse()) {
    try {
      chiudi();
    } catch {
      // già spento
    }
  }
}

async function accendiChrome() {
  const profilo = mkdtempSync(join(tmpdir(), 'peso-chrome-'));
  daSpegnere.push(() => rmSync(profilo, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }));
  const processo = spawn(
    CHROME,
    [
      '--headless=new',
      '--remote-debugging-port=0',
      `--user-data-dir=${profilo}`,
      '--no-first-run',
      '--no-default-browser-check',
      ...(process.env.CI ? ['--no-sandbox'] : []),
      'about:blank',
    ],
    { stdio: 'ignore' },
  );
  daSpegnere.push(() => processo.kill('SIGKILL'));
  let mancante;
  processo.on('error', (errore) => (mancante = errore));

  // Con la porta 0 Chrome ne sceglie una libera e la scrive in questo file
  const file = join(profilo, 'DevToolsActivePort');
  for (let i = 0; i < 150; i += 1) {
    if (mancante) throw new Error(`Chrome non parte: ${mancante.message}`);
    const [porta, via] = existsSync(file) ? readFileSync(file, 'utf8').split('\n') : [];
    if (via) return collega(`ws://127.0.0.1:${porta}${via}`);
    await pausa(100);
  }
  throw new Error('Chrome non risponde dopo 15 secondi');
}

async function collega(indirizzo) {
  const ws = new WebSocket(indirizzo);
  await new Promise((ok, no) => {
    ws.onopen = ok;
    ws.onerror = () => no(new Error('Chrome ha rifiutato il collegamento'));
  });
  const attese = new Map();
  const ascolti = new Map();
  let id = 0;
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (!m.id) return ascolti.get(m.sessionId)?.(m.method, m.params);
    const { ok, no } = attese.get(m.id);
    attese.delete(m.id);
    if (m.error) no(new Error(m.error.message));
    else ok(m.result);
  };
  return {
    ascolti,
    chiedi: (method, params = {}, sessionId) =>
      new Promise((ok, no) => {
        id += 1;
        attese.set(id, { ok, no });
        ws.send(JSON.stringify({ id, method, params, sessionId }));
      }),
  };
}

const portaLibera = () =>
  new Promise((ok, no) => {
    const s = createServer();
    s.on('error', no);
    s.listen(0, '127.0.0.1', () => {
      const { port } = s.address();
      s.close(() => ok(port));
    });
  });

/** Data dell'ultima modifica in un file o in una cartella. */
function ultimaModifica(percorso) {
  const s = statSync(percorso);
  if (!s.isDirectory()) return s.mtimeMs;
  return Math.max(
    0,
    ...readdirSync(percorso)
      .filter((nome) => nome !== '.DS_Store')
      .map((nome) => ultimaModifica(join(percorso, nome))),
  );
}

async function accendiSito() {
  const build = join(RADICE, '.next/BUILD_ID');
  if (!existsSync(build)) throw new Error('manca la build: npm run build');
  // Pesare una build vecchia darebbe un verde falso
  const codice = Math.max(...['src', 'public', 'next.config.ts', 'package.json'].map((p) => ultimaModifica(join(RADICE, p))));
  if (codice > statSync(build).mtimeMs) throw new Error('la build è più vecchia del codice: npm run build');

  const porta = await portaLibera();
  const processo = spawn(process.execPath, [join(RADICE, 'node_modules/next/dist/bin/next'), 'start', '-p', String(porta)], {
    cwd: RADICE,
    stdio: 'ignore',
  });
  daSpegnere.push(() => processo.kill('SIGKILL'));
  const base = `http://localhost:${porta}`;
  for (let i = 0; i < 100; i += 1) {
    if (processo.exitCode !== null) break;
    const risposta = await fetch(`${base}/privacy`).catch(() => null);
    if (risposta?.ok) return base;
    await pausa(200);
  }
  throw new Error('il sito locale non si accende');
}

// ---------------------------------------------------------------- misura

async function pesa(chrome, base, percorso, schermo) {
  const pagina = await fetch(base + percorso);
  if (!pagina.ok) throw new Error(`risponde ${pagina.status}`);
  const html = await pagina.text();

  const { browserContextId } = await chrome.chiedi('Target.createBrowserContext');
  const { targetId } = await chrome.chiedi('Target.createTarget', { url: 'about:blank', browserContextId });
  const { sessionId } = await chrome.chiedi('Target.attachToTarget', { targetId, flatten: true });
  const chiedi = (metodo, parametri) => chrome.chiedi(metodo, parametri, sessionId);

  const passa = (url) =>
    (url.startsWith(`${base}/`) && !url.startsWith(`${base}/_vercel/`)) || url.startsWith('https://cdn.sanity.io/');
  const file = new Map();
  let aperte = 0;
  let ultima = Date.now();
  let caricata = false;

  chrome.ascolti.set(sessionId, (metodo, p) => {
    if (metodo === 'Page.loadEventFired') caricata = true;
    if (metodo === 'Fetch.requestPaused') {
      const { requestId, request } = p;
      const ok = passa(request.url) || request.url.startsWith('data:');
      chiedi(
        ok ? 'Fetch.continueRequest' : 'Fetch.failRequest',
        ok ? { requestId } : { requestId, errorReason: 'BlockedByClient' },
      ).catch(() => {});
    }
    if (metodo === 'Network.requestWillBeSent' && passa(p.request.url) && !file.has(p.requestId)) {
      file.set(p.requestId, { url: p.request.url, tipo: p.type, byte: 0, aperta: true });
      aperte += 1;
      ultima = Date.now();
    }
    const f = file.get(p?.requestId);
    if (f?.aperta && (metodo === 'Network.loadingFinished' || metodo === 'Network.loadingFailed')) {
      f.aperta = false;
      f.byte = p.encodedDataLength || 0;
      aperte -= 1;
      ultima = Date.now();
    }
  });

  try {
    await chiedi('Page.enable');
    await chiedi('Network.enable');
    await chiedi('Fetch.enable', { patterns: [{ urlPattern: '*' }] });
    const { nome: _nome, ...misure } = schermo;
    await chiedi('Emulation.setDeviceMetricsOverride', misure);
    await chiedi('Page.navigate', { url: base + percorso });
    // Next scarica in anticipo le pagine collegate dopo il caricamento, a browser fermo:
    // la misura finisce quando la rete tace da due secondi.
    const inizio = Date.now();
    while (!(caricata && aperte === 0 && Date.now() - ultima > 2000)) {
      if (Date.now() - inizio > 30_000) throw new Error('la rete non si ferma in 30 secondi');
      await pausa(100);
    }
  } finally {
    chrome.ascolti.delete(sessionId);
    await chrome.chiedi('Target.closeTarget', { targetId }).catch(() => {});
  }

  const tutti = [...file.values()];
  const estranee = new Set(tutti.map((f) => idFoto(f.url)).filter((id) => id && !html.includes(id)));
  return { kb: Math.round(tutti.reduce((somma, f) => somma + f.byte, 0) / 1024), estranee: estranee.size };
}

/** /_next/image deve rifiutare foto di Sanity e file del sito: la usa solo chi vuole consumare la quota del server. */
async function ridimensionaIlServer(base) {
  const html = await (await fetch(`${base}/`)).text();
  const foto = html.match(/https:\/\/cdn\.sanity\.io\/images\/[^"'?&\\\s]+/)?.[0];
  if (!foto) throw new Error('nessuna foto di Sanity in home: il controllo su /_next/image non si può fare');
  const risposte = await Promise.all([foto, '/og-default.jpg'].map((url) => fetch(`${base}/_next/image?url=${encodeURIComponent(url)}&w=640&q=75`)));
  return risposte.some((risposta) => risposta.ok);
}

async function main(argomento) {
  const base = argomento ? new URL(argomento).origin : await accendiSito();
  const chrome = await accendiChrome();

  const coda = Object.keys(MISURE).flatMap((percorso) => SCHERMI.map((schermo, i) => ({ percorso, schermo, i })));
  const righe = new Map(Object.keys(MISURE).map((percorso) => [percorso, []]));
  let problemi = 0;

  const lavora = async () => {
    for (let lavoro = coda.shift(); lavoro; lavoro = coda.shift()) {
      const { percorso, schermo, i } = lavoro;
      const tetto = Math.round(MISURE[percorso][i] * MARGINE);
      let testo;
      let guai;
      try {
        // Un secondo tentativo solo se la pagina non si è caricata, mai se pesa troppo
        const m = await pesa(chrome, base, percorso, schermo).catch(() => pesa(chrome, base, percorso, schermo));
        guai = giudica({ ...m, tetto });
        testo = `${m.kb} KB su ${tetto}`;
      } catch (errore) {
        guai = [errore.message];
        testo = 'non misurata';
      }
      problemi += guai.length;
      righe.get(percorso)[i] = `  ${guai.length ? '✖' : '✔'} ${schermo.nome}  ${testo}${guai.length ? `  · ${guai.join(' · ')}` : ''}`;
    }
  };
  await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, lavora));

  console.log(`\npeso · ${argomento ? base : 'build locale'} · tetto: misura del 29/12/2026 più il ${Math.round((MARGINE - 1) * 100)}%\n`);
  for (const [percorso, risultati] of righe) console.log(`${percorso}\n${risultati.join('\n')}`);

  const server = await ridimensionaIlServer(base);
  if (server) problemi += 1;
  console.log(`\n${server ? '✖ /_next/image risponde: il server ridimensiona foto che il sito non usa' : '✔ /_next/image è spento'}`);
  console.log(problemi ? `\n✖ ${problemi} ${problemi === 1 ? 'problema' : 'problemi'}` : '\n✔ tutte sotto il tetto');
  return problemi ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.on('exit', spegni);
  for (const segnale of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(segnale, () => process.exit(130));
  // Un controllo che si pianta non deve lasciare Chrome acceso
  setTimeout(() => {
    console.error('✖ peso: fermo da tre minuti, chiudo');
    process.exit(1);
  }, 180_000).unref();
  main(process.argv[2]).then(
    (codice) => process.exit(codice),
    (errore) => {
      console.error(`✖ peso: ${errore.message}`);
      process.exit(1);
    },
  );
}
