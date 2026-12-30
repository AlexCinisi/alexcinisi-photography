import { client } from '@/lib/sanity/client'
import { siteLogoQuery, siteSettingsQuery } from '@/lib/sanity/queries'
import Nav from './Nav'
import Footer from './Footer'
import StickyMobileCTA from './StickyMobileCTA'
import { priceDigits, resolveCollection } from '@/lib/collection'
import { STUDIO_EMAIL } from '@/lib/studio'
import JsonLd from '@/components/ui/JsonLd'

const buildBusinessSchema = (logoUrl: string | undefined, price: string) => ({
    "@context": "https://schema.org",
    "@id": "https://alexcinisiphotography.com/#business",
    "@type": "ProfessionalService",
    name: "Alex Cinisi Photography",
    description:
        "Luxury editorial wedding photographer specialising in destination weddings across Sicily and Italy. Capturing timeless imagery for refined international couples.",
    url: "https://alexcinisiphotography.com",
    image: "https://alexcinisiphotography.com/og-default.jpg",
    logo: logoUrl || "https://cdn.sanity.io/files/th9rzv5a/production/c615aea6fdf3b112e5b493a517e56ad26ab9cc00.svg",
    founder: { "@id": "https://alexcinisiphotography.com/#alex" },
    telephone: "+393271249998",
    email: STUDIO_EMAIL,
    address: {
        "@type": "PostalAddress",
        addressLocality: "Palermo",
        addressRegion: "Sicily",
        addressCountry: "IT",
    },
    geo: {
        "@type": "GeoCoordinates",
        latitude: 38.1157,
        longitude: 13.3615,
    },
    priceRange: "€€€",
    areaServed: [
        { "@type": "Place", name: "Sicily" },
        { "@type": "Place", name: "Palermo" },
        { "@type": "Place", name: "Taormina" },
        { "@type": "Place", name: "Noto" },
        { "@type": "Place", name: "Italy" },
    ],
    knowsAbout: [
        "Wedding Photography",
        "Destination Wedding",
        "Editorial Photography",
        "Luxury Wedding",
        "Film Photography",
    ],
    sameAs: [
        "https://www.instagram.com/alexcinisi",
        "https://www.facebook.com/alexcinisiphotography/",
        // La scheda Google dello studio
        "https://www.google.com/maps?cid=17815285128906855797",
        "https://wezoree.com/it/vendors/profile/19253-alex-cinisi/",
        "https://anfm.it/fotografo/3902-alex-cinisi/",
    ],
    hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: "Wedding Photography Services",
        itemListElement: [
            {
                "@type": "Offer",
                itemOffered: {
                    "@type": "Service",
                    name: "Full Wedding Day Photography",
                },
                priceSpecification: {
                    "@type": "PriceSpecification",
                    priceCurrency: "EUR",
                    price: priceDigits(price),
                },
            },
        ],
    },
});

// Menu, piè di pagina e dati dello studio per Google. Li prendono le pagine in
// src/app/(site) e la 404. Una pagina fuori da quella cartella nasce spoglia: così
// sono la guida, il suo grazie, le recensioni e le landing.
export default async function SiteShell({ children }: { children: React.ReactNode }) {
  const [data, settings] = await Promise.all([
    client.fetch(siteLogoQuery).catch(() => null),
    client.fetch(siteSettingsQuery).catch(() => null),
  ])
  const logo = data?.siteLogo

  return (
    <>
      <JsonLd id="schema-local-business" data={buildBusinessSchema(logo?.asset?.url, resolveCollection(settings).price)} />
      <Nav logo={logo} />
      {children}
      <Footer logo={logo} logoFooter={data?.siteLogoFooter} />
      <StickyMobileCTA />
    </>
  )
}
