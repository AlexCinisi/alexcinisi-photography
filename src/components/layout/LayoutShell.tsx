'use client'

import { usePathname } from 'next/navigation'
import { isStudioPath } from './OutsideStudio'
import Nav from './Nav'
import Footer from './Footer'
import StickyMobileCTA from './StickyMobileCTA'
import { COLLECTION_FALLBACK, priceDigits } from '@/lib/collection'
import { STUDIO_EMAIL } from '@/lib/studio'

const buildBusinessSchema = (logoUrl?: string) => ({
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
                    price: priceDigits(COLLECTION_FALLBACK.price),
                },
            },
        ],
    },
});

interface LayoutShellProps {
  children: React.ReactNode;
  logo?: any;
  logoFooter?: any;
}

export default function LayoutShell({ children, logo, logoFooter }: LayoutShellProps) {
  const pathname = usePathname()
  // Guscio spoglio: niente Nav, Footer né JSON-LD LocalBusiness.
  // Oltre alle ads, le due pagine del funnel guida — ogni link è un'uscita
  // da una pagina il cui unico scopo è raccogliere un'email.
  // E lo Studio, che non è una pagina del sito.
  const isBareShell = isStudioPath(pathname)
    || pathname?.startsWith('/ads')
    || pathname === '/sicily-wedding-guide'
    || pathname === '/guide-confirmed'
    || pathname === '/review'

  return (
    <>
      {!isBareShell && (
        <>
          <script
              id="schema-local-business"
              type="application/ld+json"
              dangerouslySetInnerHTML={{ __html: JSON.stringify(buildBusinessSchema(logo?.asset?.url)) }}
          />
          <Nav logo={logo} />
        </>
      )}
      {children}
      {!isBareShell && (
        <>
          <Footer logo={logo} logoFooter={logoFooter} />
          <StickyMobileCTA />
        </>
      )}
    </>
  )
}
