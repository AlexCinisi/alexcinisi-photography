import type { Metadata } from 'next'
import { hasPhoto } from '@/lib/sanity/image'
import type { GuidePageData, ProposalPageData } from '@/lib/sanity/queries'

/** Titolo, descrizione e anteprima social di Getting Married e Proposal, dal documento di Sanity. */
export function svcMetadata(data: GuidePageData | ProposalPageData | null, url: string, type: 'article' | 'website'): Metadata {
  // Senza documento la pagina resta in piedi, ma fuori da Google
  if (!data) return { alternates: { canonical: url }, robots: { index: false, follow: true } }

  const title = data.metaTitle || data.title
  const description = data.metaDescription ?? undefined
  const photo = hasPhoto(data.ogImage) ? data.ogImage : data.heroImage
  const image = photo?.asset?.url
  const alt = photo?.alt || data.heroImage?.alt || data.heroHeading || data.title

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
