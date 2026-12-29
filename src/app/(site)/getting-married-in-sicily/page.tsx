import type { Metadata } from 'next'
import { client } from '@/lib/sanity/client'
import { guidePageQuery } from '@/lib/sanity/queries'
import { AUTHOR, breadcrumbList, faqPage } from '@/lib/schema'
import { svcMetadata } from '@/lib/svc-metadata'
import JsonLd from '@/components/ui/JsonLd'
import ComingSoon from '@/components/sections/ComingSoon'
import SvcHero from '@/components/sections/SvcHero'
import SvcFaq from '@/components/sections/SvcFaq'
import SvcRelated from '@/components/sections/SvcRelated'
import SvcCTA from '@/components/sections/SvcCTA'
import SvcSeo from '@/components/sections/SvcSeo'
import GuideIntro from '@/components/sections/GuideIntro'
import GuideDecision from '@/components/sections/GuideDecision'
import GuideLegal from '@/components/sections/GuideLegal'
import GuideLight from '@/components/sections/GuideLight'
import GuideRegions from '@/components/sections/GuideRegions'
import GuideTimeline from '@/components/sections/GuideTimeline'

// Riusa namespace .svc-* + componenti Guide* (vedi blocco CSS in globals.css).

export const revalidate = 3600

const CANONICAL = 'https://alexcinisiphotography.com/getting-married-in-sicily'

export async function generateMetadata(): Promise<Metadata> {
  // Niente .catch qui: se Sanity non risponde, l'errore fa tenere online l'ultima pagina buona.
  return svcMetadata(await client.fetch(guidePageQuery), CANONICAL, 'article')
}

export default async function GettingMarriedInSicily() {
  // Niente .catch qui: se Sanity non risponde, l'errore fa tenere online l'ultima pagina buona.
  const data = await client.fetch(guidePageQuery)
  if (!data) return <ComingSoon />

  return (
    <main className="svc-page">
      <SvcHero
        image={data.heroImage}
        eyebrow={data.heroEyebrow}
        heading={data.heroHeading}
        subtitle={data.heroSubtitle}
        ctaText="Talk to Me About Your Date"
        ctaHref="/contact"
        fallbackEyebrow="A Photographer's Practical Guide"
        fallbackHeading="Getting Married in Sicily|The Practical Guide"
      />

      {data.introBody && (
        <GuideIntro
          eyebrow={data.lastReviewed ? `Last reviewed: ${data.lastReviewed}` : undefined}
          body={data.introBody}
        />
      )}

      {data.decisionPaths?.length > 0 && (
        <GuideDecision heading={data.decisionHeading} intro={data.decisionIntro} paths={data.decisionPaths} />
      )}

      {data.legalRows?.length > 0 && (
        <GuideLegal heading={data.legalHeading} rows={data.legalRows} disclaimer={data.legalDisclaimer} />
      )}

      {data.lightHeading && (
        <GuideLight
          eyebrow={data.lightEyebrow}
          heading={data.lightHeading}
          image={data.lightImage}
          body={data.lightBody}
          pullquote={data.lightPullquote}
        />
      )}

      {data.regionCards?.length > 0 && (
        <GuideRegions heading={data.regionsHeading} intro={data.regionsIntro} cards={data.regionCards} />
      )}

      {data.timelineSteps?.length > 0 && (
        <GuideTimeline heading={data.timelineHeading} steps={data.timelineSteps} />
      )}

      {data.faqs?.length > 0 && (
        <SvcFaq label="Questions" heading={<>Questions Couples <em>Actually Ask</em></>} items={data.faqs} />
      )}

      <SvcSeo body={data.seoContent} />

      {data.relatedJournalPosts?.length > 0 && (
        <SvcRelated eyebrow="Real Stories" heading={<>Weddings I&apos;ve <em>Photographed Here</em></>} posts={data.relatedJournalPosts} />
      )}

      <SvcCTA
        eyebrow="Your Sicily Wedding"
        heading={<>Let&apos;s Talk About <em>Your Date</em></>}
        body="Tell me your venue and month, or ask me to suggest one. I reply personally, usually within one working day."
        ctaText="Write to me"
        ctaHref="/contact"
      />

      {/* ─── JSON-LD ─── */}
      <JsonLd data={breadcrumbList([data.title, '/getting-married-in-sicily'])} />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: data.metaTitle || data.title,
          description: data.metaDescription,
          image: data.heroImage?.asset?.url,
          datePublished: '2026-07-20', // tolto il noindex
          dateModified: data._updatedAt,
          author: AUTHOR,
          publisher: { '@id': 'https://alexcinisiphotography.com/#business' },
          mainEntityOfPage: CANONICAL,
        }}
      />
      {data.faqs?.length > 0 && <JsonLd data={faqPage(data.faqs)} />}
    </main>
  )
}
