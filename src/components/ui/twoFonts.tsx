/** Un titolo scritto in Studio: quello che segue il | va in Bodoni, sulla stessa riga. */
export default function twoFonts(heading?: string | null) {
  if (!heading?.trim()) return null
  const [start, ...rest] = heading.split('|').map((part) => part.trim())
  const end = rest.filter(Boolean).join(' ')
  return end ? <>{start} <em>{end}</em></> : start
}
