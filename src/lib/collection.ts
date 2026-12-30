// Riserva della collezione pubblica: si usa SOLO se i campi "Collezione"
// di Impostazioni sito in Sanity sono vuoti. La fonte vera è Sanity.
// Voci dal listino di Alex, 18/12/2026.
export const COLLECTION_FALLBACK = {
  price: '€ 2,500',
  priceRange: 'Most couples invest between €2,500 – €3,500',
  includes: [
    'Full-day coverage, from getting ready to the end of the party',
    'Two professional photographers',
    '300–500 individually edited images',
    'Drone photography, where the venue and airspace allow',
    'Private online gallery for 12 months',
    'Fine Art album, 30×20 cm',
    'High-resolution files for personal printing and sharing',
    'Planning call before the wedding',
    'Preview within 72 hours',
  ],
  enhancements: [
    'Film Photography Experience: three 35mm rolls and fine art prints',
    'Wedding film, one or two cameras',
    'Welcome dinner or pool party',
    'Larger Fine Art album, or mini albums for the family',
    'Live Polaroid',
    'Engagement session',
  ],
};

type CollectionSettings = {
  collectionPrice?: string | null;
  collectionPriceRange?: string | null;
  collectionIncludes?: string[] | null;
  collectionEnhancements?: string[] | null;
} | null | undefined;

export function resolveCollection(settings: CollectionSettings) {
  return {
    price: settings?.collectionPrice || COLLECTION_FALLBACK.price,
    priceRange: settings?.collectionPriceRange || COLLECTION_FALLBACK.priceRange,
    includes: settings?.collectionIncludes?.length ? settings.collectionIncludes : COLLECTION_FALLBACK.includes,
    enhancements: settings?.collectionEnhancements?.length ? settings.collectionEnhancements : COLLECTION_FALLBACK.enhancements,
  };
}

/** La risposta sul costo nelle FAQ della home, con le cifre di Impostazioni sito. */
export function costAnswer(price: string, priceRange: string) {
  const amount = price.trim().replace(/€\s+/g, '€');
  const range = priceRange.trim().replace(/\.$/, '');
  return `The collection in the Investment section above is ${amount}: the full wedding day with two photographers, and an album. ${range}. A wedding video, a welcome dinner or a larger album can be added. After our call, your proposal lists every option with its investment.`;
}

/** "€ 2,500" → "2500", per i dati strutturati. Il primo importo scritto, senza centesimi. */
export function priceDigits(price: string) {
  const amount = price.match(/\d[\d.,\s]*/)?.[0].trim() ?? '';
  return amount.replace(/[.,]\d{1,2}$/, '').replace(/\D/g, '');
}
