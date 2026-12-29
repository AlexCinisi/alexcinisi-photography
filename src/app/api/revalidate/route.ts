import { revalidateTag } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';
import { parseBody } from 'next-sanity/webhook';
import { SANITY_TAG } from '@/lib/sanity/client';

// Sanity chiama qui a ogni pubblicazione. Le pagine si rifanno tutte insieme: una storia
// tocca home, journal, location e sitemap, e il sito è piccolo. 'max' le segna come vecchie
// senza cancellarle: la prima visita vede ancora quella di prima e fa partire la nuova, e se
// Sanity non risponde resta quella buona. Se la chiamata non arriva c'è il rinnovo ogni ora.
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
  return NextResponse.json({ revalidated: true });
}
