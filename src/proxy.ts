import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Anti-spam: link esterni spazzatura puntano a URL con firma ?l=...&channel=...&from=...
// Rispondono 410, «non esiste più»: Google chiede di non rimandare alla home le pagine che non
// ci sono. I parametri legittimi (utm_*, gclid, fbclid) non vengono toccati.
export function proxy(request: NextRequest) {
  const params = request.nextUrl.searchParams;

  const hasSpamSignature =
    params.has('l') && (params.has('channel') || params.has('from'));

  if (hasSpamSignature) {
    return new NextResponse('This page no longer exists.', { status: 410 });
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!api|studio|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)',
  ],
};
