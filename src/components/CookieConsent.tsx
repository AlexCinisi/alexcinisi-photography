'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { ANALYTICS_NOTICE_LIVE, CONSENT_COOKIE, CONSENT_DAYS, CONSENT_VERSION } from '@/lib/consent'

// ------ TYPES ------
type ConsentState = 'accepted_all' | 'rejected_all' | 'custom'
type ConsentPrefs = {
  analytics: boolean
  marketing: boolean
}

const NOTHING: ConsentPrefs = { analytics: false, marketing: false }
const CHANNEL = 'cookie_consent'
const LATEST = 'cookie_consent_latest'

// ------ HELPERS ------
function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null
  const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'))
  return match ? decodeURIComponent(match[2]) : null
}

type SavedChoice = ConsentPrefs & { version?: string; id?: string; timestamp?: string }

function parseChoice(raw: string | null): SavedChoice | null {
  try {
    return JSON.parse(raw || 'null')
  } catch {
    // Valore corrotto: si chiede di nuovo.
    return null
  }
}

// La scelta salvata, anche se fatta un attimo fa in un'altra scheda. Il cookie lo
// riscrive anche il server: se la risposta a un sì arriva dopo un no, rimetterebbe
// il sì. Vince la più recente.
function savedChoice(): SavedChoice | null {
  const inCookie = parseChoice(getCookie(CONSENT_COOKIE))
  if (!inCookie) {
    // Scaduto o cancellato: la copia non deve durare di più.
    try {
      window.localStorage.removeItem(LATEST)
    } catch {
      // Archivio del browser bloccato: non c'è niente da togliere.
    }
    return null
  }
  let raw: string | null = null
  try {
    raw = window.localStorage.getItem(LATEST)
  } catch {
    // Archivio del browser bloccato: vale il cookie.
  }
  const latest = parseChoice(raw)
  if (!raw || !latest?.timestamp || latest.timestamp <= (inCookie.timestamp ?? '')) return inCookie
  setCookie(CONSENT_COOKIE, raw, CONSENT_DAYS)
  return latest
}

function setCookie(name: string, value: string, days: number) {
  const expires = new Date(Date.now() + days * 864e5).toUTCString()
  document.cookie = `${name}=${encodeURIComponent(value)};expires=${expires};path=/;SameSite=Lax`
}

// `recordings` è il permesso di Clarity: separato, perché dove Analytics parte con
// il solo avviso le registrazioni aspettano comunque il sì.
function updateConsent(prefs: ConsentPrefs, recordings = prefs.analytics) {
  // 1. Google Consent Mode v2 (per GA4, Google Ads, Meta Pixel via GTM)
  if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
    window.gtag('consent', 'update', {
      analytics_storage: prefs.analytics ? 'granted' : 'denied',
      ad_storage: prefs.marketing ? 'granted' : 'denied',
      ad_user_data: prefs.marketing ? 'granted' : 'denied',
      ad_personalization: prefs.marketing ? 'granted' : 'denied',
      personalization_storage: recordings ? 'granted' : 'denied',
    })
  }

  // 2. Microsoft Clarity Consent API V2
  // Required for EEA/UK/CH users from October 31, 2025
  // Docs: https://learn.microsoft.com/en-us/clarity/setup-and-installation/consent-mode
  // Lo script Clarity viene iniettato da GTM solo dopo il push consent_update,
  // quindi window.clarity potrebbe non esistere ancora qui: applichiamo il
  // consenso con un retry che attende la disponibilità dello script.
  applyClarityConsent(recordings)
}

function applyClarityConsent(recordings: boolean, attempt = 0) {
  if (typeof window === 'undefined') return
  const clarity = (window as any).clarity
  if (typeof clarity === 'function') {
    clarity('consentv2', {
      // Le maiuscole contano: con altri nomi Clarity ignora il segnale. Pubblicità
      // sempre negata: non usiamo Microsoft Ads.
      ad_Storage: 'denied',
      analytics_Storage: recordings ? 'granted' : 'denied',
    })
    return
  }
  // Lo script non è ancora in pagina: riprova fino a ~3s (20 x 150ms).
  if (attempt < 20) {
    setTimeout(() => applyClarityConsent(recordings, attempt + 1), 150)
  }
}

// Cancella un cookie con e senza domain: il pixel scrive _fbp su
// .alexcinisiphotography.com, e senza domain resterebbe.
function deleteCookie(name: string) {
  const domain = window.location.hostname.replace(/^www\./, '')
  const expired = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/`
  document.cookie = expired
  document.cookie = `${expired};domain=.${domain}`
}

// Un "no" spegne il pixel già in pagina e toglie i cookie lasciati da un "sì" precedente.
function clearRefused(prefs: ConsentPrefs) {
  const names = document.cookie.split(';').map((c) => c.split('=')[0].trim())

  if (!prefs.marketing) {
    window.fbq?.('consent', 'revoke')
    names
      .filter((n) => n === '_fbp' || n === '_fbc' || n.startsWith('_gcl_'))
      .forEach(deleteCookie)
    try {
      window.localStorage.removeItem('_gcl_ls')
    } catch {
      // Archivio del browser bloccato: non c'è niente da togliere.
    }
  }

  if (!prefs.analytics) {
    names
      .filter((n) => n === '_ga' || n.startsWith('_ga_') || n === '_clck' || n === '_clsk')
      .forEach(deleteCookie)
  }
}

// Dopo un sì ritirato gli script già in pagina possono mandare ancora: si ricarica.
function reloadWithoutTrackers() {
  try {
    window.sessionStorage.removeItem('_cltk')
  } catch {
    // Archivio del browser bloccato: non c'è niente da togliere.
  }
  window.location.reload()
}

function stopClarity() {
  const clarity = (window as any).clarity
  if (typeof clarity === 'function') clarity('stop')
}

// Vero solo nei Paesi in cui Analytics può partire con l'avviso. Nel dubbio, no.
async function startsWithNotice(): Promise<boolean> {
  if (!ANALYTICS_NOTICE_LIVE) return false
  try {
    const response = await fetch('/api/consent', { signal: AbortSignal.timeout(1500) })
    return response.ok && (await response.json()).notice === true
  } catch {
    return false
  }
}

function pushConsentUpdate(prefs: ConsentPrefs) {
  // Notifica GTM del cambio consenso per ri-attivare i Custom HTML tag
  // (Clarity, Meta Pixel) che non si re-iniettano da soli al consent update.
  window.dataLayer = window.dataLayer || []
  window.dataLayer.push({
    event: 'consent_update',
    analytics_consent: prefs.analytics ? 'granted' : 'denied',
    marketing_consent: prefs.marketing ? 'granted' : 'denied',
  })
}

// ------ COMPONENT ------
export default function CookieConsent() {
  const [visible, setVisible] = useState(false)
  const [showPrefs, setShowPrefs] = useState(false)
  const [prefs, setPrefs] = useState<ConsentPrefs>(NOTHING)
  const [notice, setNotice] = useState(false)
  // Aperto da "Cookie Preferences": la scelta c'è già, e la × la lascia com'è.
  const [reopened, setReopened] = useState(false)
  // Quello che sta girando in questa pagina, per riconoscere un sì ritirato.
  const running = useRef<ConsentPrefs>(NOTHING)
  const channel = useRef<BroadcastChannel | null>(null)
  const bannerRef = useRef<HTMLDivElement>(null)
  const pathname = usePathname()

  // Al mount: controlla se esiste già una scelta salvata
  useEffect(() => {
    // Imposta i default del Consent Mode PRIMA di tutto
    if (typeof window !== 'undefined') {
      window.dataLayer = window.dataLayer || []
      window.gtag = function () {
        // @ts-expect-error gtag uses arguments object — standard Google GTM pattern
        // eslint-disable-next-line prefer-rest-params
        window.dataLayer.push(arguments)
      }
      window.gtag('consent', 'default', {
        analytics_storage: 'denied',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
        personalization_storage: 'denied',
        wait_for_update: 500,
      })
    }

    const choice = savedChoice()

    if (choice?.version === CONSENT_VERSION) {
      const savedPrefs: ConsentPrefs = {
        analytics: choice.analytics === true,
        marketing: choice.marketing === true,
      }
      running.current = savedPrefs
      updateConsent(savedPrefs)
      // Chi ha revocato prima di questa correzione ha ancora i cookie.
      clearRefused(savedPrefs)
      return
    }

    // Prima visita, oppure scelta fatta su un testo che diceva meno: si riparte da no.
    if (choice) {
      deleteCookie(CONSENT_COOKIE)
      clearRefused(NOTHING)
    }
    let cancelled = false
    startsWithNotice().then((ok) => {
      // Nel frattempo può aver già scelto, dal footer o in un'altra scheda.
      if (cancelled || savedChoice()) return
      if (ok) {
        const analyticsOnly = { analytics: true, marketing: false }
        running.current = analyticsOnly
        updateConsent(analyticsOnly, false)
        pushConsentUpdate(analyticsOnly)
        setNotice(true)
      }
      setVisible(true)
    })
    return () => {
      cancelled = true
    }
  }, [])

  // Un sì ritirato in una scheda vale anche nelle altre.
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return
    const tabs = new BroadcastChannel(CHANNEL)
    tabs.onmessage = () => {
      stopClarity()
      reloadWithoutTrackers()
    }
    channel.current = tabs
    return () => tabs.close()
  }, [])

  // Sulle pagine legali il banner non deve coprire la fine del testo.
  useEffect(() => {
    if (!visible || !['/privacy', '/it/privacy', '/cookie-policy'].includes(pathname)) return
    document.body.style.paddingBottom = `${(bannerRef.current?.offsetHeight ?? 0) + 100}px`
    return () => {
      document.body.style.paddingBottom = ''
    }
  }, [visible, showPrefs, pathname])

  const saveChoice = useCallback((state: ConsentState, next: ConsentPrefs) => {
    const saved = savedChoice()
    // Quello che gira qui più quello accettato altrove: il sì può venire da un'altra scheda.
    const before = {
      analytics: running.current.analytics || saved?.analytics === true,
      marketing: running.current.marketing || saved?.marketing === true,
    }
    const withdrawn =
      (before.analytics && !next.analytics) || (before.marketing && !next.marketing)

    const value = JSON.stringify({
      state,
      analytics: next.analytics,
      marketing: next.marketing,
      version: CONSENT_VERSION,
      timestamp: new Date().toISOString(),
      // Numero casuale che lega questo sì alla sua riga nel registro.
      ...((next.analytics || next.marketing) && { id: crypto.randomUUID() }),
    })
    setCookie(CONSENT_COOKIE, value, CONSENT_DAYS)
    try {
      window.localStorage.setItem(LATEST, value)
    } catch {
      // Archivio del browser bloccato: vale il cookie.
    }
    fetch('/api/consent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ choice: JSON.parse(value), replaces: saved?.id }),
      keepalive: true,
    }).catch(() => {})

    // Prima del segnale di rifiuto, altrimenti Clarity riparte senza cookie.
    if (before.analytics && !next.analytics) stopClarity()
    updateConsent(next)
    clearRefused(next)
    // Prima di consent_update: chi revoca e riaccetta nella stessa pagina
    // altrimenti resta con il pixel spento.
    if (next.marketing) window.fbq?.('consent', 'grant')
    pushConsentUpdate(next)
    running.current = next
    setVisible(false)
    setShowPrefs(false)
    setNotice(false)

    if (withdrawn) {
      channel.current?.postMessage('withdrawn')
      reloadWithoutTrackers()
    }
  }, [])

  const handleAcceptAll = useCallback(() => {
    saveChoice('accepted_all', { analytics: true, marketing: true })
  }, [saveChoice])

  const handleRejectAll = useCallback(() => {
    saveChoice('rejected_all', NOTHING)
  }, [saveChoice])

  const handleSavePrefs = useCallback(() => {
    saveChoice('custom', prefs)
  }, [saveChoice, prefs])

  const handleClose = useCallback(() => {
    if (!reopened) {
      saveChoice('rejected_all', NOTHING)
      return
    }
    setVisible(false)
    setShowPrefs(false)
  }, [saveChoice, reopened])

  // Funzione pubblica per riaprire il banner dalle Cookie Preferences nel footer
  useEffect(() => {
    if (typeof window !== 'undefined') {
      (window as any).__reopenCookieConsent = () => {
        // Con il solo avviso non c'è ancora una scelta: le caselle partono spente.
        const saved = savedChoice()
        setPrefs({ analytics: saved?.analytics === true, marketing: saved?.marketing === true })
        setReopened(saved !== null)
        setShowPrefs(true)
        setVisible(true)
      }
    }
  }, [])

  if (!visible) return null

  return (
    <div className="cc-overlay" role="dialog" aria-label="Cookie consent">
      <div className="cc-banner" ref={bannerRef}>
        {/* X button — requisito Garante */}
        <button
          className="cc-close"
          onClick={handleClose}
          aria-label={reopened ? 'Close and keep my current choice' : 'Close without accepting'}
        >
          ×
        </button>

        {!showPrefs ? (
          /* ---------- VISTA PRINCIPALE ---------- */
          <>
            <div className="cc-text">
              <p className="cc-title">Your privacy</p>
              <p className="cc-body">
                {notice
                  ? 'Google Analytics is on, to show us which pages couples read: you can turn it off now or at any time. With your consent, Microsoft Clarity, Meta and Google also receive data about your visit. When we run ads, Google and Meta measure them and show them to past visitors (ads personalisation). Closing this with × turns everything off except essential cookies. '
                  : 'With your consent, Google, Microsoft Clarity and Meta use cookies and receive data about your visit, to see which pages couples read. When we run ads, Google and Meta also measure them and show them to past visitors (ads personalisation). Closing this with × keeps essential cookies only. '}
                <a href="/cookie-policy" className="cc-link">Cookie Policy</a>
                {' · '}
                <a href="/privacy" className="cc-link">Privacy Policy</a>
              </p>
            </div>
            <div className="cc-actions">
              <button className="cc-btn" onClick={handleRejectAll}>
                {notice ? 'No Thanks' : 'Reject All'}
              </button>
              <button className="cc-btn" onClick={handleAcceptAll}>
                Accept All
              </button>
              <button className="cc-choose" onClick={() => setShowPrefs(true)}>
                Choose
              </button>
            </div>
          </>
        ) : (
          /* ---------- VISTA PREFERENZE ---------- */
          <>
            <div className="cc-text">
              <p className="cc-title">Cookie Preferences</p>
            </div>
            <div className="cc-prefs">
              {/* Necessari — sempre attivi, non disattivabili */}
              <div className="cc-pref-row">
                <div className="cc-pref-info">
                  <span className="cc-pref-name">Essential</span>
                  <span className="cc-pref-desc">Required for the site to work</span>
                </div>
                <div className="cc-toggle cc-toggle--locked">
                  <span className="cc-toggle-label">Always on</span>
                </div>
              </div>
              {/* Analytics */}
              <div className="cc-pref-row">
                <div className="cc-pref-info">
                  <span className="cc-pref-name">Analytics</span>
                  <span className="cc-pref-desc">
                    Google Analytics and Microsoft Clarity. Which pages are read and where visitors
                    get stuck, including recordings of clicks and scrolling.
                  </span>
                </div>
                <label className="cc-toggle-switch">
                  <input
                    type="checkbox"
                    aria-label="Analytics"
                    checked={prefs.analytics}
                    onChange={(e) => setPrefs((p) => ({ ...p, analytics: e.target.checked }))}
                  />
                  <span className="cc-toggle-slider" />
                </label>
              </div>
              {/* Marketing */}
              <div className="cc-pref-row">
                <div className="cc-pref-info">
                  <span className="cc-pref-name">Marketing</span>
                  <span className="cc-pref-desc">
                    Meta and Google. They receive data about your visit. When we run ads, they
                    measure how the ads perform and show them to past visitors. If you send us an
                    enquiry, Meta also receives your email, phone number and name in hashed form.
                  </span>
                </div>
                <label className="cc-toggle-switch">
                  <input
                    type="checkbox"
                    aria-label="Marketing"
                    checked={prefs.marketing}
                    onChange={(e) => setPrefs((p) => ({ ...p, marketing: e.target.checked }))}
                  />
                  <span className="cc-toggle-slider" />
                </label>
              </div>
            </div>
            <div className="cc-actions">
              <button className="cc-btn" onClick={handleRejectAll}>
                Reject All
              </button>
              <button className="cc-btn" onClick={handleSavePrefs}>
                Save Preferences
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
