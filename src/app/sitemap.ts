import type { MetadataRoute } from 'next'
import { client } from '@/lib/sanity/client'
import { sitemapDatesQuery, sitemapLocationsQuery, sitemapStoriesQuery } from '@/lib/sanity/queries'
import type { SitemapDatesQueryResult } from '@/lib/sanity/types.generated'

export const revalidate = 3600 // rigenera ogni ora

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://alexcinisiphotography.com'

  // Data vera dell'ultima modifica, dai contenuti che la pagina mostra. Google usa
  // lastmod solo se è affidabile: se Sanity non risponde si omette, mai "adesso".
  const fetchPageDates = async (): Promise<Partial<SitemapDatesQueryResult>> => {
    try {
      return await client.fetch(sitemapDatesQuery)
    } catch (e) {
      console.error('Sitemap: failed to fetch page dates', e)
      return {}
    }
  }

  // Journal posts da Sanity
  const fetchJournalPages = async (): Promise<MetadataRoute.Sitemap> => {
    try {
      const posts = await client.fetch(sitemapStoriesQuery)
      return posts.map((post) => ({
        url: `${baseUrl}/journal/${post.slug}`,
        lastModified: new Date(post._updatedAt),
        changeFrequency: 'monthly' as const,
        priority: 0.8,
      }))
    } catch (e) {
      console.error('Sitemap: failed to fetch journal posts', e)
      return []
    }
  }

  // Location pages da Sanity
  const fetchLocationPages = async (): Promise<MetadataRoute.Sitemap> => {
    try {
      const locations = await client.fetch(sitemapLocationsQuery)
      return locations.map((loc) => ({
        url: `${baseUrl}/locations/${loc.slug}`,
        lastModified: new Date(loc._updatedAt),
        changeFrequency: 'monthly' as const,
        priority: 0.9,
      }))
    } catch (e) {
      console.error('Sitemap: failed to fetch location pages', e)
      return []
    }
  }

  // Insieme, ognuna col suo try: se una fallisce l'altra resta
  const [dates, journalPages, locationPages] = await Promise.all([
    fetchPageDates(),
    fetchJournalPages(),
    fetchLocationPages(),
  ])

  const staticPages: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: dates.home ?? undefined,
      changeFrequency: 'weekly',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/journal`,
      lastModified: dates.journal ?? undefined,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/locations`,
      lastModified: dates.locations ?? undefined,
      changeFrequency: 'monthly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/proposal-photography-sicily`,
      lastModified: dates.proposal ?? undefined,
      changeFrequency: 'monthly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/getting-married-in-sicily`,
      lastModified: dates.guide ?? undefined,
      changeFrequency: 'monthly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: dates.about ?? undefined,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified: dates.contact ?? undefined,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
  ]

  return [...staticPages, ...journalPages, ...locationPages]
}
