import type { MetadataRoute } from 'next'
import { client } from '@/lib/sanity/client'
import { sitemapDatesQuery, sitemapLocationsQuery, sitemapProposalPlacesQuery, sitemapStoriesQuery } from '@/lib/sanity/queries'

export const revalidate = 3600 // rigenera ogni ora

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://alexcinisiphotography.com'

  // Niente .catch qui: se Sanity non risponde, l'errore fa tenere online l'ultima sitemap buona.
  const [dates, stories, locations, places] = await Promise.all([
    client.fetch(sitemapDatesQuery),
    client.fetch(sitemapStoriesQuery),
    client.fetch(sitemapLocationsQuery),
    client.fetch(sitemapProposalPlacesQuery),
  ])

  const journalPages: MetadataRoute.Sitemap = stories.map((story) => ({
    url: `${baseUrl}/journal/${story.slug}`,
    lastModified: new Date(story._updatedAt),
    changeFrequency: 'monthly',
    priority: 0.8,
  }))

  const locationPages: MetadataRoute.Sitemap = locations.map((location) => ({
    url: `${baseUrl}/locations/${location.slug}`,
    lastModified: new Date(location._updatedAt),
    changeFrequency: 'monthly',
    priority: 0.9,
  }))

  const proposalPlacePages: MetadataRoute.Sitemap = places.map((place) => ({
    url: `${baseUrl}/proposal-photography-sicily/${place.slug}`,
    lastModified: new Date(place._updatedAt),
    changeFrequency: 'monthly',
    priority: 0.9,
  }))

  // Date vere, dai contenuti che la pagina mostra: Google usa lastmod solo se è affidabile.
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

  return [...staticPages, ...proposalPlacePages, ...journalPages, ...locationPages]
}
