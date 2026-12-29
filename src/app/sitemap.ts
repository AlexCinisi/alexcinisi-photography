import type { MetadataRoute } from 'next'
import { client } from '@/lib/sanity/client'

export const revalidate = 3600 // rigenera ogni ora

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://alexcinisiphotography.com'

  // Data vera dell'ultima modifica, dai contenuti che la pagina mostra. Google usa
  // lastmod solo se è affidabile: se Sanity non risponde si omette, mai "adesso".
  const fetchPageDates = async (): Promise<Record<string, string | null>> => {
    try {
      return await client.fetch(`{
        "home": *[_type == "homePage" || (_type in ["portfolioItem", "testimonial"] && featured == true)] | order(_updatedAt desc)[0]._updatedAt,
        "journal": *[_type == "journalPost" && defined(slug.current)] | order(_updatedAt desc)[0]._updatedAt,
        "locations": *[_type == "locationPage" && defined(slug.current)] | order(_updatedAt desc)[0]._updatedAt,
        "proposal": *[_type == "proposalPage"][0]._updatedAt,
        "guide": *[_type == "guidePage"][0]._updatedAt,
        "about": *[_type == "aboutPage"][0]._updatedAt,
        "contact": *[_type == "contactPage"][0]._updatedAt
      }`)
    } catch (e) {
      console.error('Sitemap: failed to fetch page dates', e)
      return {}
    }
  }

  // Journal posts da Sanity
  const fetchJournalPages = async (): Promise<MetadataRoute.Sitemap> => {
    try {
      const posts = await client.fetch<{ slug: string; _updatedAt: string }[]>(
        `*[_type == "journalPost" && defined(slug.current)] | order(date desc) {
          "slug": slug.current,
          _updatedAt
        }`
      )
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
      const locations = await client.fetch<{ slug: string; _updatedAt: string }[]>(
        `*[_type == "locationPage" && defined(slug.current)] | order(priority asc) {
          "slug": slug.current,
          _updatedAt
        }`
      )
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
