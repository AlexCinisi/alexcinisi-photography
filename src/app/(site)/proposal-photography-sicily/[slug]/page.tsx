import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { client } from '@/lib/sanity/client'
import { proposalPlaceBySlugQuery, proposalPlaceSlugsQuery } from '@/lib/sanity/queries'
import { priceDigits } from '@/lib/collection'
import { PROPOSAL_PATH } from '@/lib/enquiry-form'
import { breadcrumbList, faqPage } from '@/lib/schema'
import { svcMetadata } from '@/lib/svc-metadata'
import JsonLd from '@/components/ui/JsonLd'
import twoFonts from '@/components/ui/twoFonts'
import PortfolioGrid from '@/components/sections/PortfolioGrid'
import SvcHero from '@/components/sections/SvcHero'
import SvcIntro from '@/components/sections/SvcIntro'
import SvcApproach from '@/components/sections/SvcApproach'
import SvcLocations from '@/components/sections/SvcLocations'
import SvcProcess from '@/components/sections/SvcProcess'
import SvcInvestment from '@/components/sections/SvcInvestment'
import SvcRelated from '@/components/sections/SvcRelated'
import ContactForm from '@/components/sections/ContactForm'
import SvcCTA from '@/components/sections/SvcCTA'
import SvcSeo from '@/components/sections/SvcSeo'
import SvcFaq from '@/components/sections/SvcFaq'

// La pagina Proposal di un luogo solo. I testi stanno in Studio, "Proposal, luogo per luogo".

export const revalidate = 3600

const SITE = 'https://alexcinisiphotography.com'
const CTA = 'Tell Me Your Date'
const FORM = '#enquiry-form'

type Props = { params: Promise<{ slug: string }> }

export async function generateStaticParams() {
  return client.fetch(proposalPlaceSlugsQuery)
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  // Niente .catch qui: se Sanity non risponde, l'errore fa tenere online l'ultima pagina buona.
  return svcMetadata(await client.fetch(proposalPlaceBySlugQuery, { slug }), `${SITE}${PROPOSAL_PATH}/${slug}`, 'website')
}

export default async function ProposalPlacePage({ params }: Props) {
  const { slug } = await params
  const data = await client.fetch(proposalPlaceBySlugQuery, { slug })
  if (!data) notFound()

  const path = `${PROPOSAL_PATH}/${slug}`
  const offers = (data.investmentPackages ?? [])
    .filter(({ name, price }) => name && price && priceDigits(price))
    .map(({ name, price }) => ({ '@type': 'Offer', name, price: priceDigits(price!), priceCurrency: 'EUR' }))

  return (
    <main className="svc-page">
      <SvcHero
        image={data.heroImage}
        eyebrow={data.heroEyebrow}
        heading={data.heroHeading}
        subtitle={data.heroSubtitle}
        ctaText={CTA}
        ctaHref={FORM}
      />

      <SvcIntro heading={data.introHeading} body={data.introBody} />

      {!!data.galleryImages?.length && (
        <PortfolioGrid
          intro={{
            label: 'Portfolio',
            title: twoFonts(data.galleryHeading) ?? data.placeName,
            note: data.galleryNote ?? undefined,
            wideNote: true,
          }}
          items={data.galleryImages.map((img) => ({ image: img, coupleName: img.caption || '' }))}
        />
      )}

      <SvcApproach eyebrow="How I Work" heading={data.approachHeading} pillars={data.approachPillars} />

      <SvcLocations eyebrow="Where to Ask" heading={data.locationsHeading} intro={data.locationsIntro} cards={data.locationCards} />

      <SvcProcess eyebrow="How It Works" heading={data.processHeading} steps={data.processSteps} />

      <SvcInvestment
        eyebrow="Investment"
        heading={data.investmentHeading}
        packages={data.investmentPackages}
        note={data.investmentNote}
        ctaText={CTA}
        ctaHref={FORM}
      />

      <SvcSeo body={data.seoContent} />

      <SvcFaq label="Questions" heading={<>Before You <em>Ask</em></>} items={data.faqs} />

      <SvcRelated eyebrow="Real Stories" heading={twoFonts(data.relatedHeading) ?? 'Real Stories'} intro={data.relatedIntro} posts={data.relatedJournalPosts} />

      <ContactForm variant="proposal" venueValue={data.placeName} />

      {data.closingHeading && (
        <SvcCTA eyebrow="Your Evening" heading={twoFonts(data.closingHeading)} body={data.closingBody} ctaText={CTA} ctaHref={FORM} />
      )}

      {/* ─── JSON-LD ─── */}
      <JsonLd data={breadcrumbList(['Proposal Photography in Sicily', PROPOSAL_PATH], [data.placeName, path])} />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Service',
          name: data.title,
          url: SITE + path,
          image: data.heroImage?.asset?.url,
          description: data.metaDescription,
          areaServed: { '@type': 'Place', name: `${data.placeName}, Sicily, Italy` },
          provider: { '@id': `${SITE}/#business` },
          ...(offers.length && { offers }),
        }}
      />
      {!!data.faqs?.length && <JsonLd data={faqPage(data.faqs)} />}
    </main>
  )
}
