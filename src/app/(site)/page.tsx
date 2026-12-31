import type { Metadata } from 'next';
import { client } from '@/lib/sanity/client';
import { hasPhoto, urlFor } from '@/lib/sanity/image';
import { homeSeoQuery, homePageQuery, featuredPortfolioQuery, featuredTestimonialsQuery, featuredJournalPostsQuery, homepageLocationsQuery, siteSettingsQuery } from '@/lib/sanity/queries';
import { resolveAvailability, bookingBaseYear, weddingDatePlaceholder, AVAILABILITY_TEXT_FALLBACK } from '@/lib/availability';
import { resolveCollection } from '@/lib/collection';

// ISR: rigenera la pagina ogni 60 secondi per riflettere i contenuti Sanity
export const revalidate = 3600;

import Hero from "@/components/sections/Hero";
import TrustBar from "@/components/sections/TrustBar";
import PressBar from "@/components/sections/PressBar";
import Manifesto from "@/components/sections/Manifesto";
import Pillars from "@/components/sections/Pillars";
import PortfolioGrid from "@/components/sections/PortfolioGrid";
import Testimonials from "@/components/sections/Testimonials";
import FilmSection from "@/components/sections/FilmSection";
import Investment from "@/components/sections/Investment";
import ProcessSteps from "@/components/sections/ProcessSteps";
import AboutSection from "@/components/sections/AboutSection";
import LocationsGrid from "@/components/sections/LocationsGrid";
import ColorShift from '@/components/ui/ColorShift';
import JsonLd from '@/components/ui/JsonLd';
import PhotoPause from '@/components/sections/PhotoPause'
import FeaturedStories from '@/components/sections/FeaturedStories'
import FAQ from "@/components/sections/FAQ";
import Availability from "@/components/sections/Availability";
import ContactForm from "@/components/sections/ContactForm";
import FinalCTA from "@/components/sections/FinalCTA";

// Default values (usati quando Sanity è vuoto)
const DEFAULT_TITLE = 'Alex Cinisi Photography | Luxury Wedding Photographer in Sicily';
const DEFAULT_DESCRIPTION =
  "Luxury destination wedding photographer based in Sicily. Editorial film & digital photography for refined couples. Published in Vogue Italia, Marie Claire, L'Officiel. Available worldwide.";
const DEFAULT_OG_IMAGE = 'https://alexcinisiphotography.com/og-image.jpg';
const SITE_URL = 'https://alexcinisiphotography.com';

export async function generateMetadata(): Promise<Metadata> {
  // Fetch SEO fields from Sanity (solo i campi SEO, non tutto il documento)
  // Niente .catch qui: se Sanity non risponde, l'errore fa tenere online l'ultima pagina buona.
  const data = await client.fetch(homeSeoQuery);

  const title = data?.metaTitle || DEFAULT_TITLE;
  const description = data?.metaDescription || DEFAULT_DESCRIPTION;
  const ogImage = hasPhoto(data?.ogImage) ? data.ogImage : null;
  const ogImageUrl = ogImage
    ? urlFor(ogImage).width(1200).height(630).quality(90).auto('format').url()
    : DEFAULT_OG_IMAGE;
  const ogAlt =
    ogImage?.alt ||
    'Alex Cinisi Photography — Luxury Wedding Photographer in Sicily';

  return {
    // absolute: porta già il nome dello studio, che il layout generale aggiungerebbe di nuovo
    title: { absolute: title },
    description,
    alternates: {
      canonical: SITE_URL,
    },
    openGraph: {
      title,
      description,
      url: SITE_URL,
      siteName: 'Alex Cinisi Photography',
      type: 'website',
      locale: 'en_US',
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: ogAlt,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImageUrl],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
  };
}

export default async function Home() {
    // Niente .catch qui: se Sanity non risponde, l'errore fa tenere online l'ultima pagina buona.
    // Resta solo sulle impostazioni, che hanno una riserva innocua.
    const [homePage, portfolio, testimonials, featuredStories, locations, settings] = await Promise.all([
        client.fetch(homePageQuery),
        client.fetch(featuredPortfolioQuery),
        client.fetch(featuredTestimonialsQuery),
        client.fetch(featuredJournalPostsQuery),
        client.fetch(homepageLocationsQuery),
        client.fetch(siteSettingsQuery).catch(() => null),
    ]);
    const collection = resolveCollection(settings);

    return (
        <main>
            {/* Schema JSON-LD — Homepage */}
            <JsonLd
              data={[
                {
                  '@context': 'https://schema.org',
                  '@type': 'Service',
                  '@id': 'https://alexcinisiphotography.com/#service',
                  name: 'Wedding Photography Services',
                  description:
                    "Editorial wedding photography blending analog film (Canon AE-1 Program, Kodak Portra 400) with digital. Published in Vogue Italia, L'Officiel, Marie Claire. Available for luxury destination weddings in Sicily, Italy, and worldwide.",
                  provider: {
                    '@id': 'https://alexcinisiphotography.com/#business',
                  },
                  serviceType: [
                    'Wedding Photography',
                    'Destination Wedding Photography',
                    'Film Photography',
                    'Editorial Photography',
                    'Elopement Photography',
                  ],
                  areaServed: [
                    {
                      '@type': 'Place',
                      name: 'Sicily',
                      address: {
                        '@type': 'PostalAddress',
                        addressRegion: 'Sicily',
                        addressCountry: 'IT',
                      },
                    },
                    { '@type': 'Place', name: 'Palermo' },
                    { '@type': 'Place', name: 'Taormina' },
                    { '@type': 'Place', name: 'Noto' },
                    { '@type': 'Place', name: 'Scopello' },
                    { '@type': 'Place', name: 'Lake Como' },
                    { '@type': 'Place', name: 'Puglia' },
                    { '@type': 'Place', name: 'Santorini' },
                    { '@type': 'Country', name: 'Italy' },
                    { '@type': 'Country', name: 'Greece' },
                  ],
                  url: 'https://alexcinisiphotography.com',
                  priceRange: '€€€',
                  hasOfferCatalog: {
                    '@type': 'OfferCatalog',
                    name: 'Wedding Photography Collections',
                    itemListElement: [
                      {
                        '@type': 'Offer',
                        itemOffered: {
                          '@type': 'Service',
                          name: 'Full Wedding Day Coverage',
                          description:
                            'Full-day wedding coverage, from getting ready to the end of the party. 300–500 individually edited images.',
                        },
                      },
                    ],
                  },
                },
                {
                  '@context': 'https://schema.org',
                  '@type': 'WebSite',
                  '@id': 'https://alexcinisiphotography.com/#website',
                  name: 'Alex Cinisi Photography',
                  url: 'https://alexcinisiphotography.com',
                  description:
                    'Luxury destination wedding photographer in Sicily. Editorial film & digital photography.',
                  publisher: { '@id': 'https://alexcinisiphotography.com/#business' },
                  inLanguage: 'en',
                },
              ]}
            />
            <Hero image={homePage?.heroImage} alt={homePage?.heroImage?.alt} darkText={homePage?.heroTextDark} />
            <TrustBar />
            <PressBar logos={homePage?.pressLogos} />
            <PhotoPause
                image={homePage?.photoBreakImage1}
                alt={homePage?.photoBreakImage1?.alt || 'Wedding photography by Alex Cinisi'}
                fallbackGradient="linear-gradient(160deg, #c4baa8 0%, #a89e8c 40%, #8c836e 100%)"
            />
            <Manifesto image={homePage?.manifestoImage} alt={homePage?.manifestoImage?.alt} />
            <Pillars />
            <FeaturedStories stories={featuredStories} />
            <PortfolioGrid items={portfolio} />
            <AboutSection image={homePage?.aboutImage} alt={homePage?.aboutImage?.alt} />
            <ColorShift to="light">
                <FilmSection image={homePage?.filmSectionImage} alt={homePage?.filmSectionImage?.alt} />
                <Testimonials items={testimonials} />
            </ColorShift>
            <Investment
                price={collection.price}
                priceRange={collection.priceRange}
                includes={collection.includes}
                enhancements={collection.enhancements}
            />
            <PhotoPause
                image={homePage?.photoBreakImage2}
                alt={homePage?.photoBreakImage2?.alt || 'Luxury destination wedding in Sicily'}
                fallbackGradient="linear-gradient(155deg, #b8ac98 0%, #9e9280 40%, #8a7e6a 100%)"
            />
            <ProcessSteps />
            <LocationsGrid locations={locations} />
            <PhotoPause
                image={homePage?.photoBreakImage3}
                alt={homePage?.photoBreakImage3?.alt || 'Destination wedding photography in Sicily'}
                fallbackGradient="linear-gradient(150deg, #c0b4a0 0%, #a49888 40%, #887c6c 100%)"
            />
            <FAQ
                heading={<>Before You Book<br /><em>a Photographer in&nbsp;Sicily</em></>}
                price={collection.price}
                priceRange={collection.priceRange}
            />
            <Availability
                items={resolveAvailability(settings?.availabilityItems, {
                    autoYear: settings?.availabilityAutoYear,
                    rolloverMonth: settings?.availabilityRolloverMonth,
                })}
                text={settings?.availabilityText || AVAILABILITY_TEXT_FALLBACK}
            />
            <ContactForm
                ctaText="Tell Me About Your Wedding →"
                datePlaceholder={weddingDatePlaceholder(bookingBaseYear(settings?.availabilityRolloverMonth ?? undefined))}
            />
            <FinalCTA />
        </main>
    );
}
