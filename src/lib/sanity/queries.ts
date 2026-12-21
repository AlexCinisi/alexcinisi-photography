// Fetch homepage singleton images + site logo
export const homePageQuery = `*[_type == "homePage"][0] {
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
}`

// Fetch featured portfolio items for homepage grid (max 12)
export const featuredPortfolioQuery = `*[_type == "portfolioItem" && featured == true] | order(order asc) [0...12] {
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
}`

// Fetch featured testimonials for homepage (max 5)  
export const featuredTestimonialsQuery = `*[_type == "testimonial" && featured == true] | order(_createdAt desc) [0...5] {
  coupleName, country, countryFlag, location, quote, rating
}`

// Location pages to show on homepage grid
export const homepageLocationsQuery = `*[_type == "locationPage" && showOnHomepage == true] | order(priority asc) {
  _id,
  venueName,
  city,
  slug,
  homepageDescription,
  heroImage {
    ...,
    "alt": alt
  }
}`;


// Fetch site logo for layout
export const siteLogoQuery = `*[_type == "homePage"][0] {
  siteLogo { asset-> { url } },
  siteLogoFooter { asset-> { url } },
  favicon { asset-> { url } },
  appleTouchIcon { asset-> { url } },
  webManifestIcon { asset-> { url } }
}`

// ============================
// JOURNAL QUERIES
// ============================

// All journal posts for /journal index page (paginated)
export const allJournalPostsQuery = `*[_type == "journalPost"] | order(date desc) [$start...$end] {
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
}`

// Total count for pagination
export const journalPostsCountQuery = `count(*[_type == "journalPost"])`

// Journal posts filtered by category
export const journalPostsByCategoryQuery = `*[_type == "journalPost" && category == $category] | order(date desc) [$start...$end] {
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
}`

// Single journal post by slug
export const journalPostBySlugQuery = `*[_type == "journalPost" && slug.current == $slug][0] {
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
  "relatedStories": *[_type == "journalPost" && slug.current != $slug && (
    (defined(^.locationRef) && locationRef._ref == ^.locationRef._ref) ||
    category == ^.category
  )] | order(date desc) [0...3] {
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
}`

// All journal slugs (for generateStaticParams)
export const allJournalSlugsQuery = `*[_type == "journalPost"] { "slug": slug.current }`

// Featured journal posts for homepage stories section
export const featuredJournalPostsQuery = `*[_type == "journalPost" && featured == true] | order(order asc) [0...6] {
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
}`


// ============================
// LOCATION QUERIES
// ============================

// All locations for /locations hub page
export const allLocationsQuery = `*[_type == "locationPage"] | order(priority asc) {
  _id,
  title,
  slug,
  venueName,
  city,
  region,
  priority,
  heroImage {
    ...,
    "alt": alt
  }
}`

// Single location page by slug (full data)
export const locationPageBySlugQuery = `*[_type == "locationPage" && slug.current == $slug][0] {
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
    rating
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
}`

// All location slugs (for generateStaticParams)
export const allLocationSlugsQuery = `*[_type == "locationPage"] { "slug": slug.current }`

// ============================
// ABOUT QUERIES
// ============================

// About page
export const aboutPageQuery = `*[_type == "aboutPage"][0] {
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
}`;

// ============================
// CONTACT QUERIES
// ============================

export const contactPageQuery = `*[_type == "contactPage"][0] {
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
}`;

// Ads Landing Pages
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
export const proposalPageQuery = `*[_type == "proposalPage"][0] {
  title,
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
    locationPageRef-> { "slug": slug.current, title, venueName }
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
  ogImage { asset-> { url }, alt }
}`

export const guidePageQuery = `*[_type == "guidePage"][0] {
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
  ogImage { asset-> { url } }
}`

export const guideConfirmedQuery = `*[_type == "guideLandingPage"][0] {
  tyHeading, tyBody, tySoftCtaLabel,
  tyVideo { asset-> { url } }
}`

export const guideLandingPageQuery = `*[_type == "guideLandingPage"][0] {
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
}`

export const siteSettingsQuery = `*[_type == "siteSettings"][0] {
  availabilityAutoYear,
  availabilityRolloverMonth,
  availabilityItems[] { year, status, substatus, dotClass },
  availabilityText,
  adsFormUrgency
}`
