import { createImageUrlBuilder } from '@sanity/image-url'

// Solo progetto e dataset: importare qui il client di Sanity lo porterebbe nel browser, circa 40 KB
const builder = createImageUrlBuilder({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID!,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET!,
})

/**
 * Una foto di Sanity, come arriva da una lettura qualsiasi. Nello Studio il testo
 * alternativo è consigliato, non obbligatorio: qui può sempre mancare.
 */
export interface SanityPhoto {
  asset?: {
    _id?: string
    _ref?: string
    url?: string | null
    metadata?: {
      dimensions?: { width: number; height: number; aspectRatio: number } | null
      lqip?: string | null
    } | null
  } | null
  alt?: string | null
  hotspot?: { x: number; y: number } | null
  crop?: { top: number; bottom: number; left: number; right: number } | null
}

export function urlFor(source: SanityPhoto | null | undefined) {
  if (!source?.asset) {
    // Return a dummy image if asset is missing to prevent crashes
    return builder.image('image-0000000000000000000000000000000000000000-200x200-png');
  }
  return builder.image(source)
}

// Helper to get CSS object-position from hotspot data
export function getHotspotPosition(image: SanityPhoto | null | undefined): string {
  if (!image?.hotspot) return '50% 50%'
  const x = Math.round(image.hotspot.x * 100)
  const y = Math.round(image.hotspot.y * 100)
  return `${x}% ${y}%`
}
