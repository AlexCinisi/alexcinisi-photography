/**
 * Le altre venue proposte in fondo a una location, sotto "Before You Decide".
 *
 * Prima erano le prime due per `priority`: la Tonnara, chiusa ai matrimoni, compariva quasi
 * ovunque, Mon Repos e Castello Monaci mai. Qui si saltano quelle spente in Studio e vengono
 * prima quelle della stessa regione. L'ordine dell'elenco in arrivo resta quello di Studio.
 */
export interface VenueRef {
  slug: { current?: string }
  region?: string | null
  hideFromOtherVenues?: boolean | null
}

export function otherVenues<T extends VenueRef>(venues: T[], slug: string, count = 3): T[] {
  const region = venues.find((v) => v.slug.current === slug)?.region
  const open = venues.filter((v) => v.slug.current !== slug && !v.hideFromOtherVenues)
  return [...open.filter((v) => v.region === region), ...open.filter((v) => v.region !== region)].slice(0, count)
}
