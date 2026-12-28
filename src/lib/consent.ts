// Regole del consenso, lette dal banner, dal registro e dalle pagine legali.

export const CONSENT_COOKIE = 'cookie_consent'
export const CONSENT_DAYS = 190 // "almeno 6 mesi" possono essere 184 giorni
// Cambia quando cambia il testo del banner o dell'informativa: chi aveva già scelto lo rivede una volta.
export const CONSENT_VERSION = '2.0'

// Google Analytics con avviso e rifiuto, prima della scelta, nei Paesi qui sotto.
// Prima di mettere true: in Tag Manager il tag di Clarity deve chiedere anche
// `personalization_storage`. Oggi chiede solo `analytics_storage`, e partirebbe senza il sì.
export const ANALYTICS_NOTICE_LIVE: boolean = false

// Elenco di ammessi, non di esclusi: chi non c'è vede il banner che chiede il sì.
// Gli Stati USA si aggiungono uno per uno, come 'US-XX', dopo averne letto la legge.
const NOTICE_REGIONS = ['AU']

export function isNoticeRegion(country: string | null, region: string | null): boolean {
  if (!ANALYTICS_NOTICE_LIVE || !country) return false
  return NOTICE_REGIONS.includes(country) || NOTICE_REGIONS.includes(`${country}-${region}`)
}
