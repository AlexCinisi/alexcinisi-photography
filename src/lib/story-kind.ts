/**
 * Le frasi di riserva delle storie: metadati, dati per Google e alt della foto di testa.
 *
 * La parola viene solo dalla categoria. Per le categorie che non sono né matrimonio né
 * fidanzamento la frase resta senza parola.
 */
export function storyFallbacks(category: string, couple: string, location: string) {
  const kind =
    category === 'wedding' ? 'Wedding' : category === 'engagement' ? 'Engagement' : null
  const word = kind?.toLowerCase()
  const event = word ? `${couple}'s ${word} at ${location}` : `${couple} at ${location}`

  return {
    metaDescription: `${event}. Luxury destination ${word ? `${word} ` : ''}photography by Alex Cinisi.`,
    articleDescription: event,
    heroAlt: word ? `${couple} ${word} at ${location}` : `${couple} at ${location}`,
    galleryName: kind ? `${couple} ${kind} Gallery` : `${couple} Gallery`,
    galleryDescription: `${kind ? `${kind} photography` : 'Photography'} gallery from ${location}`,
    photoName: (n: number) => (word ? `${couple} ${word} photo ${n}` : `${couple} photo ${n}`),
    photoDescription: `${kind ? `${kind} photography` : 'Photography'} at ${location}`,
  }
}
