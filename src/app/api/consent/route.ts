import { NextResponse } from 'next/server'
import { Redis } from '@upstash/redis'
import { z } from 'zod'
import { isAllowedOrigin } from '@/lib/origin-guard'
import { CONSENT_COOKIE, CONSENT_DAYS, CONSENT_VERSION, isNoticeRegion } from '@/lib/consent'

const MAX_AGE = CONSENT_DAYS * 24 * 60 * 60

// Stessi campi e stesso ordine del cookie scritto dal banner: li leggono anche
// Tag Manager (cerca `"analytics":true`) e l'invio a Meta.
const choiceSchema = z.strictObject({
  state: z.enum(['accepted_all', 'rejected_all', 'custom']),
  analytics: z.boolean(),
  marketing: z.boolean(),
  version: z.literal(CONSENT_VERSION),
  timestamp: z.iso.datetime(),
  id: z.uuid().optional(),
})

const bodySchema = z.strictObject({
  choice: choiceSchema,
  // Numero del sì che questa scelta sostituisce.
  replaces: z.uuid().optional(),
})

// Tetto di righe al giorno: l'origine si può falsificare, e il database è lo stesso
// che protegge i moduli. Così non serve registrare l'IP.
const DAILY_LIMIT = 500

// Solo in produzione: le prove non devono finire nel registro.
const redis =
  process.env.VERCEL_ENV === 'production' &&
  process.env.UPSTASH_REDIS_REST_URL &&
  process.env.UPSTASH_REDIS_REST_TOKEN
    ? Redis.fromEnv()
    : null

// Di un sì resta la prova, senza IP né browser, e la data in cui viene cambiato.
// Di un no solo il conteggio del giorno.
async function record({ choice, replaces }: z.infer<typeof bodySchema>, country: string) {
  if (!redis) return
  const now = new Date().toISOString()
  const day = now.slice(0, 10)
  const accepted = choice.analytics || choice.marketing

  const counter = `consent:${accepted ? 'yes' : 'no'}-count:${day}`
  const [count] = await redis.pipeline().incr(counter).expire(counter, MAX_AGE).exec<[number, number]>()
  if (count > DAILY_LIMIT) return

  if (replaces) await redis.set(`consent:ended:${replaces}`, now, { ex: MAX_AGE })
  if (accepted && choice.id) {
    const { analytics, marketing, version } = choice
    await redis.set(`consent:yes:${choice.id}`, { analytics, marketing, version, country, at: now }, { ex: MAX_AGE })
  }
}

export function GET(request: Request) {
  const notice = isNoticeRegion(
    request.headers.get('x-vercel-ip-country'),
    request.headers.get('x-vercel-ip-country-region')
  )
  return NextResponse.json({ notice }, { headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(request: Request) {
  if (!isAllowedOrigin(request)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid choice' }, { status: 400 })
  }
  const { choice } = parsed.data

  try {
    await Promise.race([
      record(parsed.data, request.headers.get('x-vercel-ip-country') || 'unknown'),
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 1500)),
    ])
  } catch (error) {
    // La scelta vale lo stesso: il cookie è già nel browser.
    console.error('[consent] choice not recorded:', (error as Error).name)
  }

  // Riscritto dal server perché Safari accorcia a 7 giorni i cookie scritti dalla pagina.
  const response = new NextResponse(null, { status: 204 })
  response.cookies.set(CONSENT_COOKIE, JSON.stringify(choice), {
    maxAge: MAX_AGE,
    path: '/',
    sameSite: 'lax',
  })
  return response
}
