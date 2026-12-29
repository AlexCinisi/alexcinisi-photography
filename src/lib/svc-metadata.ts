import type { Metadata } from 'next'

/** Titolo, descrizione e anteprima social di Getting Married e Proposal, dal documento di Sanity. */
export function svcMetadata(data: any, url: string, type: 'article' | 'website'): Metadata {
  // Senza documento la pagina resta in piedi, ma fuori da Google
  if (!data) return { alternates: { canonical: url }, robots: { index: false, follow: true } }

  const title = data.metaTitle || data.title
  const description = data.metaDescription
  const image = data.ogImage?.asset?.url || data.heroImage?.asset?.url
  const alt = data.ogImage?.alt || data.heroImage?.alt || data.heroHeading || data.title

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type,
      images: image ? [{ url: image, width: 1200, height: 630, alt }] : [],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: image ? [image] : [],
    },
  }
}
