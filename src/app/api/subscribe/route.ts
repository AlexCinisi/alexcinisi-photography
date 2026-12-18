import { NextResponse } from 'next/server';
import { Resend, type CreateEmailOptions } from 'resend';
import { subscribeSchema } from '@/lib/subscribe-schema';
import { subscribeRatelimit } from '@/lib/rate-limit';
import { verifyTurnstile } from '@/lib/turnstile';
import { isAllowedOrigin } from '@/lib/origin-guard';
import { escapeHtml } from '@/lib/escape-html';
import { containsWebAddress } from '@/lib/web-address';

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

// Redirect stabile verso il PDF (next.config.ts): se il file cambia nome,
// le email già spedite continuano ad aprirlo.
const GUIDE_URL = 'https://alexcinisiphotography.com/guide-pdf';

const OWNER = {
  from: 'Alex Cinisi Photography <info@alexcinisiphotography.com>',
  to: ['info@alexcinisiphotography.com'],
};

// Nei log va solo il tipo di errore: il messaggio può contenere i dati di chi scrive.
function errorType(error: unknown): string {
  return (error as { name?: string } | null)?.name || 'unknown';
}

// Resend restituisce l'errore invece di sollevarlo. Dice se l'email è partita e non solleva mai.
async function sendEmail(mailer: Resend, label: string, message: CreateEmailOptions): Promise<boolean> {
  try {
    const { error } = await mailer.emails.send(message);
    if (!error) return true;
    console.error(`[subscribe] ${label} not sent:`, errorType(error));
  } catch (error) {
    console.error(`[subscribe] ${label} not sent:`, errorType(error));
  }
  return false;
}

export async function POST(request: Request) {
  // ─── LAYER 1: CSRF — Verifica Origin ───
  if (!isAllowedOrigin(request)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  // ─── LAYER 2: Rate Limiting (con fail-open graceful) ───
  // Se il controllo non risponde la richiesta passa, e il motivo finisce nel SITE ALERT.
  let rateLimitIssue: string | null = null;
  if (subscribeRatelimit) {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'anonymous';
    try {
      const rateLimitPromise = subscribeRatelimit.limit(ip);
      const timeoutPromise = new Promise<null>((resolve) =>
        setTimeout(() => resolve(null), 1500)
      );
      const result = await Promise.race([rateLimitPromise, timeoutPromise]);

      if (result && !result.success) {
        return NextResponse.json(
          { error: 'Too many requests. Please try again in one hour.' },
          {
            status: 429,
            headers: {
              'X-RateLimit-Limit': String(result.limit),
              'X-RateLimit-Remaining': String(result.remaining),
            },
          }
        );
      }
      if (!result) rateLimitIssue = 'timeout';
    } catch (error) {
      rateLimitIssue = errorType(error);
    }
  } else if (process.env.NODE_ENV === 'production') {
    // In development è normale non averlo; in produzione è un guasto.
    rateLimitIssue = 'missing environment variables';
  }
  if (rateLimitIssue) {
    console.error('[subscribe] Rate limit check failed (fail-open):', rateLimitIssue);
  }

  // ─── LAYER 3: Parse & Validate con Zod ───
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  const parsed = subscribeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;

  // ─── LAYER 4: Honeypot Check ───
  if (data.website && data.website.length > 0) {
    return NextResponse.json({ success: true });
  }

  // ─── LAYER 5: Turnstile Verification ───
  const isTurnstileValid = await verifyTurnstile(data.turnstileToken);
  if (!isTurnstileValid) {
    return NextResponse.json(
      { error: 'Bot verification failed. Please try again.' },
      { status: 403 }
    );
  }

  // ─── Resend Check ───
  if (!resend) {
    console.error('[subscribe] RESEND_API_KEY is not set');
    return NextResponse.json({ error: 'Server configuration error' }, { status: 500 });
  }

  // ─── 1. La guida, a chi la chiede ───
  // Una email sola. Nessun salvataggio: né liste, né file, né log con l'indirizzo.
  const greeting =
    !data.name || containsWebAddress(data.name) ? 'Hello,' : `Hi ${escapeHtml(data.name)},`;

  const guideSent = await sendEmail(resend, 'Guide email', {
    from: OWNER.from,
    to: [data.email],
    subject: 'Your guide to getting married in Sicily',
    html: `
      <div style="font-family: sans-serif; color: #333; max-width: 600px; margin: 0 auto;">
        <p>${greeting}</p>
        <p>Here is the guide you asked for: <a href="${GUIDE_URL}" style="color: #000; text-decoration: underline;">The Sicily Wedding Guide (PDF)</a>.</p>
        <p>It covers what couples ask me most: when to come, where to marry, and how I photograph the day.</p>
        <p>If you already have a date or a venue in mind, reply to this email and tell me about it.</p>
        <p>Alex</p>
      </div>
    `,
  });

  // ─── 2. L'avviso ad Alex, anche se la guida non è partita ───
  const ownerNoticePromise = sendEmail(resend, 'Owner notice', {
    ...OWNER,
    replyTo: data.email,
    subject: `Guide request — ${data.name}`,
    html: `
      <h2>Guide request</h2>
      <p><strong>Name:</strong> ${escapeHtml(data.name)}</p>
      <p><strong>Email:</strong> ${escapeHtml(data.email)}</p>
      <p><strong>Wedding year:</strong> ${escapeHtml(data.weddingYear || 'Not provided')}</p>
      <p><strong>Guide sent:</strong> ${guideSent ? 'Yes' : `NO. The form showed an error. Send the guide yourself: ${GUIDE_URL}`}</p>
    `,
  });

  // ─── 3. SITE ALERT: il controllo degli abusi non ha risposto ───
  const siteAlertPromise =
    rateLimitIssue && process.env.NODE_ENV === 'production'
      ? sendEmail(resend, 'SITE ALERT', {
          ...OWNER,
          subject: 'SITE ALERT — the abuse check is not answering',
          html: `
            <h2>The abuse check is not answering</h2>
            <p>The guide form still works. A request was accepted without checking how many times the same network has written.</p>
            <p><strong>Reason:</strong> ${rateLimitIssue}</p>
            <p><strong>What to check:</strong> in Upstash, that the database still exists and is active; in Vercel, that UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are set for Production.</p>
          `,
        })
      : null;

  await Promise.all([ownerNoticePromise, siteAlertPromise]);

  // Mai "controlla la posta" se la guida non è partita.
  if (!guideSent) {
    return NextResponse.json({ error: 'Failed to send the guide' }, { status: 502 });
  }
  return NextResponse.json({ success: true });
}
