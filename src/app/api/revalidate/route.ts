import { revalidatePath } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';
import { parseBody } from 'next-sanity/webhook';

// Sanity chiama qui a ogni pubblicazione, e le pagine si rifanno alla prima visita
// invece che entro un'ora. Tutte insieme: una storia tocca home, journal, location e
// sitemap, e il sito è piccolo. Se la chiamata non arriva resta il rinnovo ogni ora.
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

  revalidatePath('/', 'layout');
  return NextResponse.json({ revalidated: true });
}
