import { NextResponse } from 'next/server';
import { Redis } from '@upstash/redis';
import { Resend } from 'resend';

export const dynamic = 'force-dynamic';

// Vercel non ripete un cron fallito e sul piano Hobby i log durano un'ora:
// senza questa email nessuno se ne accorge. Non solleva mai.
async function sendSiteAlert(reason: string) {
  const recipient = process.env.CONTACT_EMAIL_TO;
  if (!process.env.RESEND_API_KEY || !recipient) {
    console.error('[Keepalive] SITE ALERT not sent: RESEND_API_KEY or CONTACT_EMAIL_TO is not set');
    return;
  }
  try {
    const { error } = await new Resend(process.env.RESEND_API_KEY).emails.send({
      from: 'Alex Cinisi Photography <site-alert@alexcinisiphotography.com>',
      to: [recipient],
      subject: 'SITE ALERT — the weekly Upstash keepalive failed',
      html: `
        <h2>The weekly Upstash keepalive failed</h2>
        <p>This job keeps the free Upstash database active. Upstash deletes it after about 30 days without requests.</p>
        <p><strong>Reason:</strong> ${reason}</p>
        <p><strong>What to check:</strong> in Upstash, that the database still exists and is active; in Vercel, that UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are set for Production. Then run the job again from Vercel, Cron Jobs.</p>
      `,
    });
    if (error) console.error('[Keepalive] SITE ALERT not sent:', error.name);
  } catch (error) {
    console.error('[Keepalive] SITE ALERT not sent:', error instanceof Error ? error.name : 'unknown');
  }
}

export async function GET(request: Request) {
  // Verifica che la richiesta venga davvero da Vercel Cron
  // Vercel passa automaticamente il CRON_SECRET come Authorization header
  // Senza la variabile si rifiuta tutto: altrimenti passerebbe "Bearer undefined"
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get('authorization');
  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  const isProduction =
    process.env.NODE_ENV === 'production' && process.env.VERCEL_ENV !== 'preview';

  // Upstash non configurato: normale in staging/preview, un guasto in produzione
  if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
    if (isProduction) {
      console.error('[Keepalive] Upstash environment variables are missing');
      await sendSiteAlert('missing environment variables');
    }
    return NextResponse.json(
      { ok: false, reason: 'Upstash not configured in this environment' },
      { status: isProduction ? 500 : 200 }
    );
  }

  try {
    const redis = Redis.fromEnv();
    const timestamp = Date.now();
    // SET con TTL 24h: la chiave si auto-elimina dopo un giorno,
    // ma il fatto stesso di averla scritta resetta il timer "inattività" di Upstash
    await redis.set('keepalive:lastping', timestamp.toString(), { ex: 86400 });

    return NextResponse.json({
      ok: true,
      timestamp,
      iso: new Date(timestamp).toISOString(),
      message: 'Upstash kept alive — inactivity timer reset',
    });
  } catch (error) {
    const reason = error instanceof Error ? error.name : 'unknown';
    console.error('[Keepalive] Failed to ping Upstash:', reason);
    if (isProduction) await sendSiteAlert(reason);
    return NextResponse.json(
      { ok: false, error: String(error) },
      { status: 500 }
    );
  }
}
