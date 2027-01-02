import { revalidateTag } from 'next/cache';
import { after, NextResponse, type NextRequest } from 'next/server';
import { parseBody } from 'next-sanity/webhook';
import { SANITY_TAG } from '@/lib/sanity/client';

// Hanno testi in Sanity ma non stanno nella sitemap
const FUORI_SITEMAP = ['/sicily-wedding-guide', '/guide-confirmed'];

// Una visita fa rifare la pagina. La facciamo noi, così chi arriva dopo trova il testo nuovo.
async function visitaLePagine(sito: string) {
  const attesa = () => new Promise((fatto) => setTimeout(fatto, 2000));
  const leggi = async (percorso: string) => {
    const risposta = await fetch(sito + percorso);
    // Senza la sitemap non si sa quali pagine visitare: almeno resta scritto nei log
    if (!risposta.ok && percorso === '/sitemap.xml') {
      console.error(`[revalidate] /sitemap.xml ha risposto ${risposta.status}`);
    }
    return risposta.text();
  };

  await attesa(); // che le pagine risultino vecchie ovunque
  // Ancora quella di prima: ha le storie appena tolte, e leggerla fa partire la nuova
  const prima = await leggi('/sitemap.xml');
  await attesa();
  const dopo = await leggi('/sitemap.xml'); // ha le storie appena pubblicate
  const indirizzi = (prima + dopo).matchAll(/<loc>([^<]+)<\/loc>/g);
  const pagine = [...indirizzi].map(([, url]) => new URL(url).pathname);
  await Promise.allSettled([...new Set([...FUORI_SITEMAP, ...pagine])].map(leggi));
}

// Sanity chiama qui a ogni pubblicazione. Le pagine si rifanno tutte insieme: una storia
// tocca home, journal, location e sitemap, e il sito è piccolo. 'max' le segna come vecchie
// senza cancellarle: se Sanity non risponde resta quella buona. Se la chiamata non arriva
// c'è il rinnovo ogni ora.
export async function POST(request: NextRequest) {
  const secret = process.env.SANITY_REVALIDATE_SECRET;
  if (!secret) {
    console.error('[revalidate] SANITY_REVALIDATE_SECRET is not set');
    return NextResponse.json({ error: 'Server configuration error' }, { status: 500 });
  }

  // Con la firma giusta parseBody aspetta tre secondi, il tempo che la modifica arrivi
  // ovunque in Sanity. Solleva se il testo non è JSON: anche quello è un no.
  const { isValidSignature } = await parseBody(request, secret).catch(() => ({ isValidSignature: false }));
  if (!isValidSignature) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
  }

  revalidateTag(SANITY_TAG, 'max');
  after(() => visitaLePagine(request.nextUrl.origin));
  return NextResponse.json({ revalidated: true });
}
