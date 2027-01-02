import { defineQuery } from 'next-sanity'
import type { ContactPageQueryResult, GuidePageQueryResult, ProposalPageQueryResult } from './types.generated'

// Le letture da Sanity. `npm run typegen` ne ricava i tipi, e `client.fetch` li usa da solo:
// si rilancia quando cambia una lettura qui o uno schema in src/sanity/schemas.

/** Il documento di una pagina, quando c'è: per i componenti che ne mostrano un pezzo. */
export type GuidePageData = NonNullable<GuidePageQueryResult>
export type ProposalPageData = NonNullable<ProposalPageQueryResult>
export type ContactPageData = NonNullable<ContactPageQueryResult>

// Fetch homepage singleton images + site logo
export const homePageQuery = defineQuery(`*[_type == "homePage"][0] {
  // Hero
  heroImage {
    ...,
    alt,
    asset-> { _id, url, metadata { dimensions, lqip } }
  },

  // Sezioni
  manifestoImage {
    ...,
    alt,
    asset-> { _id, url, metadata { dimensions, lqip } }
  },
  aboutImage {
    ...,
    alt,
    asset-> { _id, url, metadata { dimensions, lqip } }
  },
  filmSectionImage {
    ...,
    alt,
    asset-> { _id, url, metadata { dimensions, lqip } }
  },

  // Photo Breaks (3 separati)
  photoBreakImage1 {
    ...,
    alt,
    asset-> { _id, url, metadata { dimensions, lqip } }
  },
  photoBreakImage2 {
    ...,
    alt,
    asset-> { _id, url, metadata { dimensions, lqip } }
  },
  photoBreakImage3 {
    ...,
    alt,
    asset-> { _id, url, metadata { dimensions, lqip } }
  },

  // Branding
  siteLogo { asset-> { url } },
  siteLogoFooter { asset-> { url } },
  pressLogos[] {
    name,
    logo,
    url
  },

  // SEO & Hero Toggle
  heroTextDark,
  ogImage {
    ...,
    "alt": alt
  },
  metaTitle,
  metaDescription
}`)

// Titolo, descrizione e anteprima social della home
export const homeSeoQuery = defineQuery(`*[_type == "homePage"][0] { metaTitle, metaDescription, ogImage { ..., "alt": alt } }`)

// Fetch featured portfolio items for homepage grid (max 12)
export const featuredPortfolioQuery = defineQuery(`*[_type == "portfolioItem" && featured == true] | order(order asc) [0...12] {
  coupleName,
  location,
  badge,
  slug,
  "image": image {
    asset-> {
      _id,
      url,
      metadata {
        dimensions {
          width,
          height,
          aspectRatio
        },
        lqip
      }
    },
    hotspot,
    crop,
    alt
  }
}`)

// Recensioni in evidenza, dalla più recente: le prime 3 in home, le 3 dopo in About.
export const featuredTestimonialsQuery = defineQuery(`*[_type == "testimonial" && featured == true && defined(sourceUrl)] | order(reviewDate desc, _id asc) [0...3] {
  coupleName, country, countryFlag, location, quote, rating
}`)

export const aboutTestimonialsQuery = defineQuery(`*[_type == "testimonial" && featured == true && defined(sourceUrl)] | order(reviewDate desc, _id asc) [3...6] {
  coupleName, country, countryFlag, location, quote, rating
}`)

// Location pages to show on homepage grid
export const homepageLocationsQuery = defineQuery(`*[_type == "locationPage" && showOnHomepage == true] | order(priority asc) {
  _id,
  venueName,
  city,
  slug,
  homepageDescription,
  heroImage {
    ...,
    "alt": alt
  }
}`)


// Fetch site logo for layout
export const siteLogoQuery = defineQuery(`*[_type == "homePage"][0] {
  siteLogo { asset-> { url } },
  siteLogoFooter { asset-> { url } },
  favicon { asset-> { url } },
  appleTouchIcon { asset-> { url } },
  webManifestIcon { asset-> { url } }
}`)

// ============================
// JOURNAL QUERIES
// ============================

// All journal posts for /journal index page (paginated)
export const allJournalPostsQuery = defineQuery(`*[_type == "journalPost"] | order(date desc) [$start...$end] {
  _id,
  title,
  slug,
  coupleName,
  subtitle,
  location,
  country,
  date,
  category,
  tags,
  heroImage {
    ...,
    "alt": alt
  }
}`)

// Single journal post by slug
export const journalPostBySlugQuery = defineQuery(`*[_type == "journalPost" && slug.current == $slug][0] {
  ...,
  heroTextDark,
  pullQuote,
  heroImage { ..., "alt": alt, asset-> { _id, url, metadata { dimensions { width, height, aspectRatio }, lqip } } },
  portfolioImage { ..., "alt": alt },
  gallery[] {
    ...,
    "alt": alt,
    "caption": caption,
    "fullWidth": fullWidth,
    asset-> {
      _id, url,
      metadata {
        dimensions { width, height, aspectRatio },
        lqip
      }
    }
  },
  locationRef-> {
    title,
    slug,
    venueName,
    city
  },
  "allStories": *[_type == "journalPost" && defined(slug.current)] | order(date desc, _id asc) {
    _id,
    slug,
    category,
    coupleName,
    location,
    heroImage {
      ...,
      "alt": alt
    }
  }
}`)

// All journal slugs (for generateStaticParams)
export const allJournalSlugsQuery = defineQuery(`*[_type == "journalPost"] { "slug": slug.current }`)

// Featured journal posts for homepage stories section
export const featuredJournalPostsQuery = defineQuery(`*[_type == "journalPost" && featured == true] | order(order asc) [0...6] {
  _id,
  title,
  slug,
  coupleName,
  location,
  tags,
  heroImage {
    ...,
    "alt": alt
  },
  portfolioImage {
    ...,
    "alt": alt
  }
}`)


// ============================
// LOCATION QUERIES
// ============================

// All locations for /locations hub page
export const allLocationsQuery = defineQuery(`*[_type == "locationPage"] | order(priority asc) {
  _id,
  title,
  slug,
  venueName,
  city,
  region,
  priority,
  hideFromOtherVenues,
  heroImage {
    ...,
    "alt": alt
  }
}`)

// Single location page by slug (full data)
export const locationPageBySlugQuery = defineQuery(`*[_type == "locationPage" && slug.current == $slug][0] {
  ...,
  venueIntroImage {
    ...,
    "alt": alt
  },
  heroImage {
    ...,
    "alt": alt
  },
  calloutImage {
    ...,
    "alt": alt
  },
  galleryImages[] {
    image {
      ...,
      "alt": alt
    },
    title,
    subtitle,
    badge
  },
  testimonials[]-> {
    _id,
    coupleName,
    country,
    countryFlag,
    location,
    quote,
    rating,
    source,
    sourceUrl,
    reviewDate
  },
  "relatedStories": *[_type == "journalPost" && locationRef._ref == ^._id] | order(date desc) [0...3] {
    _id,
    title,
    slug,
    coupleName,
    location,
    heroImage {
      ...,
      "alt": alt
    }
  }
}`)

// All location slugs (for generateStaticParams)
export const allLocationSlugsQuery = defineQuery(`*[_type == "locationPage"] { "slug": slug.current }`)

// ============================
// ABOUT QUERIES
// ============================

// About page
export const aboutPageQuery = defineQuery(`*[_type == "aboutPage"][0] {
  heroFullImage {
    ...,
    "alt": alt
  },
  heroTextDark,
  heroImage {
    ...,
    "alt": alt
  },
  philosophyImage {
    ...,
    "alt": alt
  },
  filmImage {
    ...,
    "alt": alt
  },
  sicilyImage {
    ...,
    "alt": alt
  },
  testimonials[] {
    flag,
    quote,
    author,
    location
  },
  faqItems[] {
    question,
    answer
  },
  metaTitle,
  metaDescription
}`)

// ============================
// CONTACT QUERIES
// ============================

export const contactPageQuery = defineQuery(`*[_type == "contactPage"][0] {
  heroImage { ..., "alt": alt },
  heroTextDark,
  title,
  subtitle,
  sidebarTestimonial {
    quote,
    author,
    location,
    country
  },
  sidebarImage {
    ...,
    "alt": alt
  },
  metaTitle,
  metaDescription
}`)

// Landing /ads, spente: senza `defineQuery`, quindi senza tipi, finché non ripartono
export const adsLuxuryPageQuery = `*[_type == "adsLuxuryPage"][0] {
  heroImage { asset->, alt, hotspot, crop },
  heroEyebrow,
  heroTitle,
  heroSubtitle,
  heroCtaText,
  heroMicroText,
  trustBarItems,
  selectedWork[] { asset->, alt, caption, hotspot, crop },
  experienceTitle,
  experienceSubtitle,
  experiencePillars,
  galleryTitle, galleryImages[] { asset-> { _id, url, metadata { dimensions, lqip } }, alt, caption, hotspot, crop },
  filmImages[] { asset->, alt, hotspot, crop },
  investmentStartingPrice,
  investmentRange,
  investmentIncludes,
  testimonials,
  formHeading,
  formDescription,
  formUrgency,
  closingQuote,
  socialProofBadges[] { name, image { asset->, alt, hotspot, crop } },
  metaTitle,
  metaDescription,
  ogImage { asset->, alt, hotspot, crop }
}`

export const adsProposalPageQuery = `*[_type == "adsProposalPage"][0] {
  heroImage { asset->, alt, hotspot, crop },
  heroEyebrow,
  heroTitle,
  heroSubtitle,
  heroCtaText,
  heroMicroText,
  trustBarItems,
  locationCards[] { image { asset->, alt, hotspot, crop }, name, city, description },
  experienceTitle,
  experienceSubtitle,
  experiencePillars,
  howItWorks,
  galleryTitle, galleryImages[] { asset-> { _id, url, metadata { dimensions, lqip } }, alt, caption, hotspot, crop },
  investmentPackages[] { name, price, tagline, includes, featured },
  testimonials,
  formHeading,
  formDescription,
  formUrgency,
  closingQuote,
  faqs[] { question, answer },
  socialProofBadges[] { name, image { asset->, alt, hotspot, crop } },
  metaTitle,
  metaDescription,
  ogImage { asset->, alt, hotspot, crop }
}`

// ============================
// SERVICE PAGE — PROPOSAL
// ============================
// I campi che la pagina Proposal e quelle dei luoghi hanno in comune
const proposalFields = `  title,
  heroImage {
    ...,
    alt,
    asset-> { _id, url, metadata { dimensions, lqip } }
  },
  heroEyebrow, heroHeading, heroSubtitle, heroTextDark,
  introHeading, introBody,
  galleryImages[] {
    ...,
    alt, caption,
    asset-> { _id, url, metadata { dimensions, lqip } }
  },
  approachHeading,
  approachPillars[] { title, description },
  locationsHeading, locationsIntro,
  locationCards[] {
    image { ..., alt, asset-> { _id, url, metadata { dimensions, lqip } } },
    name, city, description,
    locationPageRef-> { _type, "slug": slug.current }
  },
  processHeading,
  processSteps[] { step, title, description },
  investmentHeading,
  investmentPackages[] { name, price, includes },
  testimonials[]-> { coupleName, country, countryFlag, location, quote, rating },
  faqs[] { question, answer },
  seoContent[] {
    ...,
    _type == "image" => { ..., alt, caption, asset-> { _id, url, metadata { dimensions, lqip } } }
  },
  relatedJournalPosts[]-> {
    title, "slug": slug.current, coupleName, location, category,
    heroImage { ..., alt, asset-> { _id, url, metadata { dimensions, lqip } } }
  },
  metaTitle, metaDescription,
  ogImage { asset-> { url }, alt }`

export const proposalPageQuery = defineQuery(`*[_type == "proposalPage"][0] {
${proposalFields}
}`)

export const proposalPlaceBySlugQuery = defineQuery(`*[_type == "proposalPlacePage" && slug.current == $slug][0] {
${proposalFields},
  placeName, galleryHeading, galleryNote, investmentNote,
  relatedHeading, relatedIntro, closingHeading, closingBody
}`)

export const proposalPlaceSlugsQuery = defineQuery(`*[_type == "proposalPlacePage" && defined(slug.current)] { "slug": slug.current }`)

export const guidePageQuery = defineQuery(`*[_type == "guidePage"][0] {
  _updatedAt,
  title,
  heroImage {
    ...,
    alt,
    asset-> { _id, url, metadata { dimensions, lqip } }
  },
  heroEyebrow, heroHeading, heroSubtitle, heroTextDark,
  lastReviewed, introBody,
  decisionHeading, decisionIntro,
  decisionPaths[] { label, title, description },
  legalHeading,
  legalRows[] { nationality, requirements },
  legalDisclaimer,
  lightEyebrow, lightHeading,
  lightImage {
    ...,
    alt,
    asset-> { _id, url, metadata { dimensions, lqip } }
  },
  lightBody, lightPullquote,
  regionsHeading, regionsIntro,
  regionCards[] {
    name, description, airport,
    locationPageRef-> { "slug": slug.current, title, venueName }
  },
  timelineHeading,
  timelineSteps[] { when, what },
  faqs[] { question, answer },
  seoContent[] {
    ...,
    _type == "image" => { ..., alt, caption, asset-> { _id, url, metadata { dimensions, lqip } } }
  },
  relatedJournalPosts[]-> {
    title, "slug": slug.current, coupleName, location, category,
    heroImage { ..., alt, asset-> { _id, url, metadata { dimensions, lqip } } }
  },
  metaTitle, metaDescription,
  ogImage { asset-> { url }, alt }
}`)

// La foto della guida, per "Before You Decide" in fondo alle location
export const guideImageQuery = defineQuery(`*[_type == "guidePage"][0] { heroImage { ..., "alt": alt } }`)

export const guideConfirmedQuery = defineQuery(`*[_type == "guideLandingPage"][0] {
  tyHeading, tyBody, tySoftCtaLabel,
  tyVideo { asset-> { url } }
}`)

export const guideLandingPageQuery = defineQuery(`*[_type == "guideLandingPage"][0] {
  heroImage { asset->, alt, hotspot, crop },
  heroEyebrow, heroHeading, heroSubtitle, heroCtaLabel, heroCtaMicrocopy, heroTextDark,
  pressLabel, pressOutlets,
  insideEyebrow, insideHeading, insideBullets[] { label, text },
  portfolioImages[] { asset-> { _id, url, metadata { dimensions, lqip } }, alt, hotspot, crop },
  formSectionEyebrow, formSectionHeading, formSectionBody, formReassurance,
  formHeading, formCtaLabel, formGdprMicrocopy,
  aboutLabel, aboutBody,
  aboutPortrait { asset-> { _id, url, metadata { dimensions, lqip } }, alt, hotspot, crop },
  finalHeading, finalBody, finalCtaLabel, finalSecondaryLabel,
  metaTitle, metaDescription,
  ogImage { asset->, alt, hotspot, crop }
}`)

export const siteSettingsQuery = defineQuery(`*[_type == "siteSettings"][0] {
  availabilityAutoYear,
  availabilityRolloverMonth,
  availabilityItems[] { year, status, substatus, dotClass },
  availabilityText,
  collectionPrice,
  collectionPriceRange,
  collectionIncludes,
  collectionEnhancements,
  adsFormUrgency
}`)

// ============================
// SITEMAP
// ============================

// Data dell'ultima modifica dei contenuti che ogni pagina mostra
export const sitemapDatesQuery = defineQuery(`{
  // La home: gli stessi filtri, ordini e limiti delle sue letture
  "home": *[_id in
    *[_type == "homePage"][0...1]._id +
    *[_type == "siteSettings"][0...1]._id +
    *[_type == "portfolioItem" && featured == true] | order(order asc) [0...12]._id +
    *[_type == "testimonial" && featured == true && defined(sourceUrl)] | order(reviewDate desc, _id asc) [0...3]._id +
    *[_type == "journalPost" && featured == true] | order(order asc) [0...6]._id +
    *[_type == "locationPage" && showOnHomepage == true]._id
  ] | order(_updatedAt desc)[0]._updatedAt,
  "journal": *[_type == "journalPost" && defined(slug.current)] | order(_updatedAt desc)[0]._updatedAt,
  "locations": *[_type == "locationPage" && defined(slug.current)] | order(_updatedAt desc)[0]._updatedAt,
  "proposal": *[_type == "proposalPage"][0]._updatedAt,
  "guide": *[_type == "guidePage"][0]._updatedAt,
  "about": *[_type == "aboutPage"][0]._updatedAt,
  "contact": *[_type == "contactPage"][0]._updatedAt
}`)

export const sitemapStoriesQuery = defineQuery(`*[_type == "journalPost" && defined(slug.current)] | order(date desc) { "slug": slug.current, _updatedAt }`)

export const sitemapLocationsQuery = defineQuery(`*[_type == "locationPage" && defined(slug.current)] | order(priority asc) { "slug": slug.current, _updatedAt }`)

export const sitemapProposalPlacesQuery = defineQuery(`*[_type == "proposalPlacePage" && defined(slug.current)] | order(_createdAt asc) { "slug": slug.current, _updatedAt }`)

// ============================
// STUDIO
// ============================

// Per la voce «Mappa»: i documenti che hanno una pagina e tutte le bozze. Vuole `perspective: 'raw'`
export const siteMapDocsQuery = defineQuery(`*[(_type in $pageTypes || _id in path("drafts.**")) && !(_id in path("versions.**"))] | order(_updatedAt desc) {
  _id, _type, _updatedAt, "slug": slug.current, "name": coalesce(venueName, placeName, coupleName)
}`)

// Per «Bozze da pubblicare»: ogni bozza intera, perché si controlla prima di pubblicarla. Vuole `perspective: 'raw'`.
// `isDouble`: mai pubblicata, di un tipo a documento unico che online ne ha già un altro
export const draftsQuery = defineQuery(`*[_id in path("drafts.**")] | order(_updatedAt desc) {
  "doc": @,
  "name": coalesce(venueName, placeName, coupleName),
  "publishedRev": *[_id == string::split(^._id, "drafts.")[1]][0]._rev,
  "isDouble": _type in $singletonTypes
    && count(*[_id == string::split(^._id, "drafts.")[1]]) == 0
    && count(*[_type == ^._type && !(_id in path("drafts.**")) && !(_id in path("versions.**"))]) > 0
}`)
