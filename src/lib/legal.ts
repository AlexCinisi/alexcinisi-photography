import { STUDIO_EMAIL } from '@/lib/studio'

// Dati condivisi da /privacy e /it/privacy: le due lingue non possono divergere.

// Il giorno in cui la versione va online, uguale nelle due pagine.
const PRIVACY_UPDATED = '2026-12-30'

// La versione dell'informativa. Quella della Cookie Policy, salvata con il consenso, è in consent.ts.
export const PRIVACY_VERSION = '2.2'

export const privacyUpdated = (locale: 'en-GB' | 'it-IT') =>
  new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(PRIVACY_UPDATED))

export const LEGAL_EMAIL = STUDIO_EMAIL
export const LEGAL_PEC = 'alexcinisi@pec.it'
export const GARANTE_EMAIL = 'garante@gpdp.it'
export const GARANTE_PEC = 'protocollo@pec.gpdp.it'

export const PRIVACY_URL = {
  en: 'https://alexcinisiphotography.com/privacy',
  it: 'https://alexcinisiphotography.com/it/privacy',
}
