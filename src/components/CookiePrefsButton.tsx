'use client'

export default function CookiePrefsButton() {
  return (
    <button
      className="footer-cookie-btn"
      onClick={() => window.__reopenCookieConsent?.()}
    >
      Cookie Preferences
    </button>
  )
}
