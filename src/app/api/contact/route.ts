import { NextResponse, after } from 'next/server';
import { Resend, type CreateEmailOptions } from 'resend';
import { contactSchema } from '@/lib/contact-schema';
import { ratelimit } from '@/lib/rate-limit';
import { verifyTurnstile } from '@/lib/turnstile';
import { isAllowedOrigin } from '@/lib/origin-guard';
import { escapeHtml } from '@/lib/escape-html';
import { containsWebAddress } from '@/lib/web-address';
import { sendMetaLeadEvent, extractMetaCookies } from '@/lib/meta-capi';
import { ADS_CONSENT_TEXT, ADS_CONSENT_VERSION } from '@/lib/ads-consent';

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

// Nei log va solo il tipo di errore: il messaggio può contenere i dati di chi scrive.
function errorType(error: unknown): string {
  return (error as { name?: string } | null)?.name || 'unknown';
}

// Email secondarie (auto-risposta, SITE ALERT): se non partono la richiesta
// resta valida, quindi questa funzione non solleva mai.
async function sendSecondaryEmail(mailer: Resend, label: string, message: CreateEmailOptions) {
  try {
    const { error } = await mailer.emails.send(message);
    if (error) console.error(`[contact] ${label} not sent:`, errorType(error));
  } catch (error) {
    console.error(`[contact] ${label} not sent:`, errorType(error));
  }
}

// La scelta salvata dal banner (CookieConsent.tsx): JSON codificato con encodeURIComponent.
// Assente, rotta o senza marketing vale "no".
function hasMarketingConsent(cookieHeader: string | null): boolean {
  const saved = cookieHeader
    ?.split(';')
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith('cookie_consent='));
  if (!saved) return false;
  try {
    const choice = JSON.parse(decodeURIComponent(saved.slice('cookie_consent='.length)));
    return choice?.marketing === true;
  } catch {
    return false;
  }
}

// Solo la pagina: i parametri possono contenere l'identificativo di un clic pubblicitario.
function withoutQuery(url: string): string {
  return url.split(/[?#]/)[0];
}

export async function POST(request: Request) {
  // ─── LAYER 1: CSRF — Verifica Origin ───
  if (!isAllowedOrigin(request)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  // ─── LAYER 2: Rate Limiting (con fail-open graceful) ───
  // Se il controllo non risponde la richiesta passa, e il motivo finisce nel SITE ALERT.
  let rateLimitIssue: string | null = null;
  if (ratelimit) {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'anonymous';
    try {
      // Timeout 1500ms: se Upstash non risponde, fail-open e procedi senza rate limit
      const rateLimitPromise = ratelimit.limit(ip);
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
      // Se result è null (timeout) o success=true, procediamo
      if (!result) rateLimitIssue = 'timeout';
    } catch (error) {
      // Upstash giù: fail-open. Meglio accettare la richiesta che rompere il form.
      rateLimitIssue = errorType(error);
    }
  } else if (process.env.NODE_ENV === 'production') {
    // In development è normale non averlo; in produzione è un guasto.
    rateLimitIssue = 'missing environment variables';
  }
  if (rateLimitIssue) {
    console.error('Rate limit check failed (fail-open):', rateLimitIssue);
  }

  // ─── LAYER 3: Parse & Validate con Zod ───
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;

  // ─── LAYER 4: Honeypot Check ───
  if (data.website && data.website.length > 0) {
    // Bot detected — rispondi con finto successo per non rivelare la trappola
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
    console.error('RESEND_API_KEY is not set');
    return NextResponse.json({ error: 'Server configuration error' }, { status: 500 });
  }

  // ─── Send Emails ───
  try {
    // Tracking data from headers
    // Vercel manda la città codificata ("New%20York"); se non si decodifica resta com'è.
    // Le virgole separano città, regione e paese: dentro il nome non devono restare.
    let city = request.headers.get('x-vercel-ip-city') || 'Unknown';
    try {
      city = decodeURIComponent(city).replace(/\s*,\s*/g, ' ');
    } catch {}
    const country = request.headers.get('x-vercel-ip-country') || 'Unknown';
    const region = request.headers.get('x-vercel-ip-country-region') || '';

    // UA Parsing
    const isMobile = /Mobile|iPhone|Android/i.test(data.userAgent || '');
    const deviceType = isMobile ? 'Mobile' : 'Desktop';
    let browserName = 'Other';
    const ua = data.userAgent || '';
    if (ua.includes('Firefox')) browserName = 'Firefox';
    else if (ua.includes('Edg')) browserName = 'Edge';
    else if (ua.includes('Chrome')) browserName = 'Chrome';
    else if (ua.includes('Safari')) browserName = 'Safari';

    const timestamp = new Date().toLocaleString('en-GB', {
      timeZone: 'Europe/Rome',
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit', timeZoneName: 'short',
    });

    // 1. Notification email to Owner
    const adminEmailContent = `
      <h2>New Wedding Enquiry</h2>
      ${data.serviceType ? `<p><strong>Service Type:</strong> ${escapeHtml(data.serviceType)}</p>` : ''}
      <p><strong>Name:</strong> ${escapeHtml(data.name)}</p>
      <p><strong>Partner's Name:</strong> ${escapeHtml(data.partnerName || 'Not provided')}</p>
      <p><strong>Email:</strong> ${escapeHtml(data.email)}</p>
      <p><strong>Phone:</strong> ${escapeHtml(data.phone || 'Not provided')}</p>
      <p><strong>Wedding Date:</strong> ${escapeHtml(data.weddingDate || 'Not provided')}</p>
      <p><strong>Location/Venue:</strong> ${escapeHtml(data.location || 'Not provided')}</p>
      <p><strong>Instagram:</strong> ${escapeHtml(data.instagram || 'Not provided')}</p>
      <p><strong>Partner's Instagram:</strong> ${escapeHtml(data.partnerInstagram || 'Not provided')}</p>
      <p><strong>Planner:</strong> ${escapeHtml(data.planner || 'Not provided')}</p>
      <p><strong>Interests:</strong> ${escapeHtml(Array.isArray(data.interests) ? data.interests.join(', ') : 'None selected')}</p>
      <br/>
      <h3>Vision / Story:</h3>
      <p style="white-space: pre-wrap;">${escapeHtml(data.vision || 'No details provided.')}</p>
      <br/>
      <p>────────────────────────</p>
      <p><strong>TRACKING DATA</strong></p>
      <p>────────────────────────</p>
      <p><strong>Client location:</strong> ${escapeHtml(`${city}, ${region}, ${country}`)}</p>
      <p><strong>Submitted from:</strong> ${escapeHtml(data.pageUrl || 'unknown')}</p>
      <p><strong>Came from:</strong> ${escapeHtml(data.referrer || 'unknown')}</p>
      <p><strong>Device:</strong> ${escapeHtml(`${deviceType} — ${browserName}`)}</p>
      <p><strong>Browser language:</strong> ${escapeHtml(data.browserLang || 'unknown')}</p>
      <p><strong>Time on page before submitting:</strong> ${Number(data.timeOnPage) || 0} seconds</p>
      <p><strong>Submitted at:</strong> ${timestamp}</p>
      <p><strong>Security:</strong> Turnstile ✓ · Honeypot ✓ · Rate limit ✓ · Zod ✓ · CSRF ✓</p>
      <br/>
      <p><strong>Optional Meta ads box:</strong> ${data.metaAdsConsent ? 'YES, ticked' : 'No, not ticked'} · ${new Date().toISOString()} · text version ${ADS_CONSENT_VERSION}</p>
      ${data.metaAdsConsent ? `<p>&ldquo;Optional. ${escapeHtml(ADS_CONSENT_TEXT)}&rdquo;</p>` : ''}
    `;

    const ownerMessage = {
      from: 'Alex Cinisi Photography <info@alexcinisiphotography.com>',
      to: ['info@alexcinisiphotography.com'],
      replyTo: data.email,
      subject: `New Wedding Enquiry — ${data.name} & ${data.partnerName || 'Partner'} · ${data.location || 'Unknown Location'}`,
      html: adminEmailContent,
    };

    // Parte per prima, e da sola. Resend restituisce l'errore invece di sollevarlo:
    // se non lo si legge, il modulo dice "inviata" per una richiesta persa.
    const ownerEmail = await resend.emails.send(ownerMessage);
    if (ownerEmail.error) {
      console.error('[contact] Owner email not sent:', errorType(ownerEmail.error));
      return NextResponse.json({ error: 'Failed to send email' }, { status: 500 });
    }

    // 2. Auto-reply to Client
    // Se un nome contiene un indirizzo web il saluto è neutro: v. web-address.ts
    const greeting =
      containsWebAddress(data.name) || containsWebAddress(data.partnerName)
        ? 'Hello,'
        : `Dear ${escapeHtml(data.name)} & ${escapeHtml(data.partnerName || 'Partner')},`;
    const clientAutoReplyContent = `
      <div style="font-family: sans-serif; color: #333; max-width: 600px; margin: 0 auto;">
        <h1 style="font-size: 24px; font-weight: normal; margin-bottom: 20px;">Thank you for your enquiry</h1>
        <p>${greeting}</p>
        <p>Thank you so much for reaching out! I have received your enquiry and am truly honored that you are considering me to capture your special memories.</p>
        <p>I'll reply personally, usually within <strong>one working day</strong>.</p>
        <p>In the meantime, feel free to browse my latest stories on <a href="https://www.instagram.com/alexcinisi" style="color: #000; text-decoration: underline;">Instagram</a>.</p>
        <br/>
        <p>Warmly,</p>
        <p><strong>Alex Cinisi</strong><br/>Alex Cinisi Photography</p>
      </div>
    `;

    const clientEmailPromise = sendSecondaryEmail(resend, 'Auto-reply', {
      from: 'Alex Cinisi Photography <info@alexcinisiphotography.com>',
      to: [data.email],
      subject: 'Thank you for your enquiry — Alex Cinisi Photography',
      html: clientAutoReplyContent,
    });

    // 3. SITE ALERT to Owner: il controllo degli abusi non ha risposto.
    // Qui la richiesta ha già superato tutti i controlli. Nessun dato della coppia.
    const siteAlertPromise =
      rateLimitIssue && process.env.NODE_ENV === 'production'
        ? sendSecondaryEmail(resend, 'SITE ALERT', {
            from: ownerMessage.from,
            to: ownerMessage.to,
            subject: 'SITE ALERT — the abuse check is not answering',
            html: `
              <h2>The abuse check is not answering</h2>
              <p>The contact form still works. A message was accepted without checking how many times the same network has written.</p>
              <p><strong>Reason:</strong> ${rateLimitIssue}</p>
              <p><strong>When:</strong> ${timestamp}</p>
              <p><strong>What to check:</strong> in Upstash, that the database still exists and is active; in Vercel, that UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are set for Production.</p>
            `,
          })
        : null;

    await Promise.all([clientEmailPromise, siteAlertPromise]);

    // ─── META CAPI: server-side Lead event (GDPR-gated) ───
    // Due sì diversi, ognuno con i suoi dati:
    // - Marketing nel banner: anche IP, cookie di Meta e indirizzo completo. Decide la
    //   scelta salvata in cookie_consent, non _fbp: quel cookie può restare nel browser
    //   anche dopo una revoca.
    // - Casella del modulo: vale da sola, anche dopo un no al banner, ma manda solo
    //   quello che dice il suo testo (ads-consent.ts). Niente IP e niente cookie.
    // Parte dopo la risposta, dentro after(): senza, Vercel congela la funzione appena
    // risponde e l'evento si perde. Se fallisce, il modulo non se ne accorge.
    const cookieHeader = request.headers.get('cookie');
    const marketingConsent = hasMarketingConsent(cookieHeader);
    const { fbp, fbc } = extractMetaCookies(cookieHeader);

    const bannerConsent = marketingConsent && Boolean(fbp);

    if ((bannerConsent || data.metaAdsConsent) && data.eventId) {
      const pageUrl = data.pageUrl || 'https://alexcinisiphotography.com/contact';
      const clientIp =
        request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
        request.headers.get('x-real-ip') ||
        '0.0.0.0';
      
      after(() => sendMetaLeadEvent({
        email: data.email,
        phone: data.phone,
        firstName: data.name,
        eventId: data.eventId,
        eventSourceUrl: bannerConsent ? pageUrl : withoutQuery(pageUrl),
        clientUserAgent: data.userAgent || request.headers.get('user-agent') || '',
        ...(bannerConsent && { clientIpAddress: clientIp, fbp, fbc }),
      }).catch((error) => {
        // Log l'errore ma non bloccare la risposta
        console.error('[Meta CAPI] Lead event failed (non-blocking):', errorType(error));
      }));
    } else if (!marketingConsent && !data.metaAdsConsent) {
      console.log('[Meta CAPI] Skipped: no Marketing cookies and optional box not ticked');
    } else if (!bannerConsent && !data.metaAdsConsent) {
      console.log('[Meta CAPI] Skipped: missing _fbp cookie');
    } else {
      console.warn('[Meta CAPI] Skipped: missing eventId from client (deduplication impossible)');
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Email sending failed:', errorType(error));
    return NextResponse.json({ error: 'Failed to send email' }, { status: 500 });
  }
}
