import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { client } from '@/lib/sanity/client';
import { urlFor } from '@/lib/sanity/image';
import { locationPageBySlugQuery, allLocationSlugsQuery, allLocationsQuery, homePageQuery, siteSettingsQuery } from '@/lib/sanity/queries';
import { resolveAvailability, bookingBaseYear, weddingDatePlaceholder, AVAILABILITY_TEXT_FALLBACK } from '@/lib/availability';
import { resolveCollection, priceDigits } from '@/lib/collection';
import { PortableText } from '@portabletext/react';
import Breadcrumb from '@/components/sections/Breadcrumb';
import HeroLocation from '@/components/sections/HeroLocation';
import TrustBar from '@/components/sections/TrustBar';
import VenueIntro from '@/components/sections/VenueIntro';
import VenueDetails from '@/components/sections/VenueDetails';
import PortfolioGrid from '@/components/sections/PortfolioGrid';
import Pillars from '@/components/sections/Pillars';
import VenueCallout from '@/components/sections/VenueCallout';
import Investment from '@/components/sections/Investment';
import ProcessSteps from '@/components/sections/ProcessSteps';
import AboutSection from '@/components/sections/AboutSection';
import Testimonials from '@/components/sections/Testimonials';
import FAQ from '@/components/sections/FAQ';
import Availability from '@/components/sections/Availability';
import ContactForm from '@/components/sections/ContactForm';
import FinalCTA from '@/components/sections/FinalCTA';
import RevealOnScroll from '@/components/ui/RevealOnScroll';

export const revalidate = 3600;

// SSG: generate all location slugs at build time
export async function generateStaticParams() {
  const slugs = await client.fetch(allLocationSlugsQuery);
  return (slugs || []).map((s: { slug: string }) => ({ slug: s.slug }));
}

// Dynamic SEO metadata
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const data = await client.fetch(locationPageBySlugQuery, { slug });
  if (!data) return { title: 'Location Not Found' };

  const title = data.metaTitle || `${data.venueName} Wedding Photographer — ${data.city}, Sicily`;
  const description = data.metaDescription || `Editorial wedding photographer at ${data.venueName}, ${data.city}. Timeless, refined imagery for discerning couples at Sicily's most iconic venues.`;

  return {
    title,
    description,
    alternates: { canonical: `/locations/${slug}` },
    openGraph: {
      title,
      description,
      url: `/locations/${slug}`,
      type: 'website',
      ...(data.heroImage && {
        images: [{ url: urlFor(data.heroImage).width(1200).height(630).url() }],
      }),
    },
  };
}

export default async function LocationPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  // homeData serve ai componenti condivisi (foto di About), allLocations a "Plan the rest"
  const [data, homeData, settings, allLocations] = await Promise.all([
    client.fetch(locationPageBySlugQuery, { slug }),
    client.fetch(homePageQuery),
    client.fetch(siteSettingsQuery).catch(() => null),
    client.fetch(allLocationsQuery),
  ]);

  if (!data) notFound();

  // Prezzo, inclusioni ed extra: uguali per tutte le location, da Impostazioni sito
  const collection = resolveCollection(settings);

  // Le prime due altre venue, già in ordine di `priority`
  const otherVenues = (allLocations || []).filter((v: any) => v.slug?.current && v.slug.current !== slug).slice(0, 2);

  // Disponibilità: la venue vince se ha righe proprie, altrimenti eredita
  // quelle del sito. Un array vuoto in Studio significa «usa quelle del sito»,
  // non «non mostrare la sezione».
  const availabilityItems = resolveAvailability(
    data.availabilityItems?.length ? data.availabilityItems : settings?.availabilityItems,
    { autoYear: settings?.availabilityAutoYear, rolloverMonth: settings?.availabilityRolloverMonth },
  );
  const availabilityText = data.availabilityText || settings?.availabilityText || AVAILABILITY_TEXT_FALLBACK;

  // === SCHEMA MARKUP — Place (the venue, not the studio) ===
  const venueLocation = {
    "@type": "Place",
    "name": data.venueName,
    "address": {
      "@type": "PostalAddress",
      "addressLocality": data.city || "Palermo",
      "addressRegion": data.region || "Sicily",
      "addressCountry": "IT"
    },
    ...(data.schemaGeoLat && data.schemaGeoLng && {
      "geo": {
        "@type": "GeoCoordinates",
        "latitude": data.schemaGeoLat,
        "longitude": data.schemaGeoLng
      }
    })
  };
  const placeSchema = { "@context": "https://schema.org", ...venueLocation };

  // === SCHEMA MARKUP — Service (photography service at this venue, provider = the studio) ===
  const serviceSchema = {
    "@context": "https://schema.org",
    "@type": "Service",
    "name": `Wedding Photography at ${data.venueName}`,
    "description": data.metaDescription || `Editorial wedding photography at ${data.venueName}, ${data.city}, Sicily.`,
    "url": `https://alexcinisiphotography.com/locations/${slug}`,
    "provider": {
      "@id": "https://alexcinisiphotography.com/#business"
    },
    "location": venueLocation,
    "offers": {
      "@type": "Offer",
      "priceSpecification": {
        "@type": "PriceSpecification",
        "priceCurrency": "EUR",
        "price": priceDigits(collection.price)
      }
    }
  };

  // === SCHEMA MARKUP — FAQPage ===
  const faqSchema = data.faqs?.length > 0 ? {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": data.faqs.map((faq: any) => ({
      "@type": "Question",
      "name": faq.question,
      "acceptedAnswer": {
        "@type": "Answer",
        "text": faq.answer
      }
    }))
  } : null;

  // === SCHEMA MARKUP — BreadcrumbList ===
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://alexcinisiphotography.com" },
      { "@type": "ListItem", "position": 2, "name": "Locations", "item": "https://alexcinisiphotography.com/locations" },
      { "@type": "ListItem", "position": 3, "name": data.venueName, "item": `https://alexcinisiphotography.com/locations/${slug}` }
    ]
  };

  return (
    <main>
      {/* Schema Markup */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(placeSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceSchema) }} />
      {faqSchema && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />

      {/* Breadcrumb */}
      <Breadcrumb items={[
        { label: 'Home', href: '/' },
        { label: 'Locations', href: '/locations' },
        { label: data.title || data.venueName }
      ]} />

      {/* Hero */}
      <HeroLocation
        image={data.heroImage}
        darkText={data.heroTextDark || false}
        eyebrow={data.heroEyebrow || `${data.venueName} · ${data.city}, ${data.region || 'Sicily'}`}
        titleL1={data.heroLine1 || `Your ${data.venueName}`}
        titleL2={data.heroLine2Italic || 'Wedding, Captured'}
        titleL3={data.heroLine3 || 'With Timeless Artistry'}
        subtitle={data.heroDescription || ''}
        scrollText={data.heroCTAText || 'Scroll to discover'}
        locationTag={`${data.venueName} · ${data.city}`}
      />

      {/* Trust Bar */}
      {data.trustBarItems?.length > 0 && (
        <TrustBar items={data.trustBarItems.map((item: any) => ({
          number: item.number,
          label: <>{item.label}</>
        }))} />
      )}

      {/* Venue Intro */}
      {data.venueIntroTitle && (
        <VenueIntro
          label={data.venueIntroLabel || 'The Venue'}
          title={<span dangerouslySetInnerHTML={{ __html: data.venueIntroTitle }} />}
          description={data.venueIntroText ? <PortableText value={data.venueIntroText} /> : null}
          galleryLinkText={data.venueGalleryLinkText || 'See Weddings'}
          image={data.venueIntroImage}
        />
      )}

      {/* Photo Locations / Venue Details */}
      {data.photoLocations?.length > 0 && (
        <VenueDetails
          label={data.photoSpotsLabel || 'Best Photo Locations'}
          title={data.photoSpotsTitle ? <span dangerouslySetInnerHTML={{ __html: data.photoSpotsTitle }} /> : undefined}
          items={data.photoLocations}
        />
      )}

      {/* Gallery */}
      {data.galleryImages?.length > 0 && (
        <PortfolioGrid
          intro={{
            label: data.galleryIntroLabel || `${data.venueName} Gallery`,
            title: data.galleryIntroTitle ? <span dangerouslySetInnerHTML={{ __html: data.galleryIntroTitle }} /> : <>Gallery</>,
            note: data.galleryIntroNote || ''
          }}
          items={data.galleryImages.map((item: any) => ({
            coupleName: item.title || '',
            location: item.subtitle || '',
            badge: item.badge || '',
            image: item.image
          }))}
        />
      )}

      {/* Pillars — Why Choose Me */}
      {data.pillars?.length > 0 && (
        <Pillars
          intro={{
            label: data.pillarsLabel || 'Why Choose Me',
            title: data.pillarsTitle ? <span dangerouslySetInnerHTML={{ __html: data.pillarsTitle }} /> : <>Why Choose Me</>
          }}
          items={data.pillars}
        />
      )}

      {/* Venue Callout (dark section) */}
      {data.calloutTitle && (
        <VenueCallout
          label={data.calloutLabel}
          title={<span dangerouslySetInnerHTML={{ __html: data.calloutTitle }} />}
          content={data.calloutText ? <PortableText value={data.calloutText} /> : null}
          imageAlt={`Wedding photography at ${data.venueName}, ${data.region || 'Sicily'}`}
          image={data.calloutImage}
        />
      )}

      {/* Investment */}
      <Investment
        heading={data.investmentHeading || undefined}
        price={collection.price}
        priceRange={collection.priceRange}
        includes={collection.includes}
        enhancements={collection.enhancements}
        ctaText={`Request Your ${data.venueName} Proposal`}
      />

      {/* Process + About — these use no location-specific data */}
      <ProcessSteps />
      <AboutSection
        image={homeData?.aboutImage}
        alt="Alex Cinisi, luxury wedding photographer based in Sicily"
      />

      {/* Testimonials */}
      {data.testimonials?.length > 0 && (
        <Testimonials
          items={data.testimonials.map((t: any) => ({
            flag: t.countryFlag || '',
            quote: t.quote,
            coupleName: t.coupleName,
            location: t.location,
            rating: t.rating
          }))}
        />
      )}

      {/* FAQ */}
      {data.faqs?.length > 0 && (
        <FAQ
          heading={data.faqHeading || undefined}
          label={data.faqLabel || `Questions About ${data.venueName}`}
          items={data.faqs.map((faq: any) => ({
            q: faq.question,
            a: faq.answer
          }))}
        />
      )}

      {/* Plan the rest — guida e altre venue */}
      <section className="s-white pad">
        <div className="max">
          <RevealOnScroll className="sec-head" style={{ marginBottom: 32 }}>
            <div className="f-label">Plan the Rest</div>
            <h2 className="h2">Before You<br /><em>Decide</em></h2>
          </RevealOnScroll>
          <RevealOnScroll>
            <p>
              <Link href="/getting-married-in-sicily" className="btn-text">Getting married in Sicily — the practical guide</Link>
            </p>
            {otherVenues.map((v: any) => (
              <p key={v._id}>
                <Link href={`/locations/${v.slug.current}`} className="btn-text">{v.venueName} — {v.city}</Link>
              </p>
            ))}
          </RevealOnScroll>
        </div>
      </section>

      {/* Availability */}
      <Availability items={availabilityItems} text={availabilityText} />

      {/* Related Stories from this venue (task 4.4 — cross-linking) */}
      {data.relatedStories?.length > 0 && (
        <section className="s-white pad">
          <div className="max">
            <RevealOnScroll className="sec-head" style={{ marginBottom: 48 }}>
              <div className="f-label">Stories from {data.venueName}</div>
              <h2 className="h2">Real Weddings<br /><em>At This Venue</em></h2>
            </RevealOnScroll>
            <div className="journal-related">
              {data.relatedStories.slice(0, 2).map((story: any) => (
                <RevealOnScroll key={story._id}>
                  <Link href={`/journal/${story.slug.current}`} className="journal-related-card">
                    <div className="journal-related-img">
                      {story.heroImage ? (
                        <Image
                          src={urlFor(story.heroImage).width(900).height(600).url()}
                          alt={story.heroImage?.alt || `${story.coupleName} wedding`}
                          width={900}
                          height={600}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      ) : (
                        <div style={{ width: '100%', height: '100%', background: 'linear-gradient(155deg, #E8E4DE, #D2CCC4)' }} />
                      )}
                    </div>
                    <h3 className="journal-related-title">{story.coupleName}</h3>
                    <p className="journal-related-location">{story.location}</p>
                  </Link>
                </RevealOnScroll>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Contact Form — venue-specific, full form */}
      <ContactForm
        variant="full"
        venueHidden={true}
        venueValue={data?.venueName || ''}
        datePlaceholder={weddingDatePlaceholder(bookingBaseYear(settings?.availabilityRolloverMonth ?? undefined))}
      />

      <FinalCTA />
    </main>
  );
}
