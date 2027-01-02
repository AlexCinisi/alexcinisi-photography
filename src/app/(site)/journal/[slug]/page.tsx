import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { client } from '@/lib/sanity/client';
import { hasPhoto, urlFor } from '@/lib/sanity/image';
import {
  journalPostBySlugQuery,
  allJournalSlugsQuery,
} from '@/lib/sanity/queries';
import type { JournalPostBySlugQueryResult } from '@/lib/sanity/types.generated';
import { nextStories } from '@/lib/related-stories';
import { storyFallbacks } from '@/lib/story-kind';
import { AUTHOR, breadcrumbList } from '@/lib/schema';
import { PortableText } from '@portabletext/react';
import JsonLd from '@/components/ui/JsonLd';
import Breadcrumb from '@/components/sections/Breadcrumb';
import HeroImage, { PHONE_ABOVE_BAR } from '@/components/ui/HeroImage';
import { menuTone } from '@/lib/menu-tone';
import RevealOnScroll from '@/components/ui/RevealOnScroll';
import FinalCTA from '@/components/sections/FinalCTA';

export const revalidate = 3600;

/* ──────────────────────────────────────
   Static Params
   ────────────────────────────────────── */
export async function generateStaticParams() {
  return client.fetch(allJournalSlugsQuery);
}

/* ──────────────────────────────────────
   SEO Metadata
   ────────────────────────────────────── */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await client.fetch(journalPostBySlugQuery, { slug });
  if (!post) return {};

  const title =
    post.metaTitle ||
    `${post.coupleName} — ${post.location}`;
  const description =
    post.metaDescription ||
    storyFallbacks(post.category, post.coupleName, post.location).metaDescription;

  return {
    title,
    description,
    alternates: { canonical: `/journal/${slug}` },
    openGraph: {
      title,
      description,
      url: `/journal/${slug}`,
      type: 'article',
      ...(hasPhoto(post.heroImage) && {
        images: [
          {
            url: urlFor(post.heroImage)
              .width(1200)
              .height(630)
              .quality(90)
              .auto('format')
              .url(),
          },
        ],
      }),
    },
  };
}

/* ──────────────────────────────────────
   Helpers
   ────────────────────────────────────── */
function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function categoryLabel(cat: string) {
  const map: Record<string, string> = {
    wedding: 'Wedding',
    editorial: 'Editorial',
    engagement: 'Engagement',
    travel: 'Travel',
    bts: 'Behind the Scenes',
  };
  return map[cat] || cat;
}

/* ──────────────────────────────────────
   Gallery Layout Engine
   
   Reads each image's native aspect ratio
   and the fullWidth toggle from Sanity.
   Builds rows automatically:
   
   - Landscape (ratio > 1.2)              → full-width row
   - Portrait/square with fullWidth=true   → full-width row (centered, max 70%)
   - Two consecutive non-fullWidth portraits → side-by-side pair
   - Lone portrait at end                  → centered at 60%
   ────────────────────────────────────── */
type GalleryImage = NonNullable<NonNullable<JournalPostBySlugQueryResult>['gallery']>[number];

type GalleryRow =
  | { type: 'full'; img: GalleryImage }
  | { type: 'full-portrait'; img: GalleryImage }
  | { type: 'pair'; imgs: [GalleryImage, GalleryImage] }
  | { type: 'centered'; img: GalleryImage };

function buildGalleryRows(images: GalleryImage[]): GalleryRow[] {
  const rows: GalleryRow[] = [];
  let i = 0;

  while (i < images.length) {
    const img = images[i];
    const ratio = img.asset?.metadata?.dimensions?.aspectRatio ?? 1;
    const isLandscape = ratio > 1.2;

    // Landscape → always full width
    if (isLandscape) {
      rows.push({ type: 'full', img });
      i++;
      continue;
    }

    // Portrait/square with fullWidth toggle ON → full-width centered
    if (img.fullWidth) {
      rows.push({ type: 'full-portrait', img });
      i++;
      continue;
    }

    // Portrait/square without fullWidth → try to pair with next
    const next = images[i + 1];
    if (next) {
      const nextRatio =
        next.asset?.metadata?.dimensions?.aspectRatio ?? 1;
      const nextIsLandscape = nextRatio > 1.2;

      if (!nextIsLandscape && !next.fullWidth) {
        rows.push({ type: 'pair', imgs: [img, next] });
        i += 2;
        continue;
      }
    }

    // Lone portrait → centered
    rows.push({ type: 'centered', img });
    i++;
  }

  return rows;
}

/* ──────────────────────────────────────
   Image URL builder — native proportions
   
   quality(90) + auto('format') = WebP/AVIF
   at near-lossless quality. WebP at q90
   is SMALLER than JPEG at q85, with
   visually superior results. Best of
   both worlds: maximum quality, smaller
   file size.
   ────────────────────────────────────── */
function galleryImageUrl(img: GalleryImage, maxWidth: number = 2400) {
  return urlFor(img)
    .width(maxWidth)
    .quality(90)
    .auto('format')
    .fit('max')
    .url();
}

function getImageDimensions(img: GalleryImage, targetWidth: number = 2400) {
  const dims = img.asset?.metadata?.dimensions;
  if (!dims) return { width: targetWidth, height: Math.round(targetWidth * 0.75) };
  const scale = targetWidth / dims.width;
  return {
    width: Math.round(dims.width * scale),
    height: Math.round(dims.height * scale),
  };
}

/* Get LQIP blur placeholder from Sanity metadata */
function getBlurData(img: GalleryImage): string | undefined {
  return img.asset?.metadata?.lqip || undefined;
}

/* ──────────────────────────────────────
   Page Component
   ────────────────────────────────────── */
export default async function JournalPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await client.fetch(journalPostBySlugQuery, { slug });
  if (!post) notFound();

  const relatedStories = nextStories(post.allStories, slug);

  // Una voce senza file si salta qui, così righe, coppie e dati per Google contano le stesse foto
  const gallery = (post.gallery || []).filter((img) => hasPhoto(img));
  const rows = buildGalleryRows(gallery);

  // Split rows for pull-quote insertion at ~40%
  const pullQuoteIndex = Math.floor(rows.length * 0.4);
  const rowsBefore = rows.slice(0, pullQuoteIndex);
  const rowsAfter = rows.slice(pullQuoteIndex);

  /* ── JSON-LD Schemas ── */
  const fallbacks = storyFallbacks(post.category, post.coupleName, post.location);

  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline:
      post.coupleName + (post.subtitle ? ' — ' + post.subtitle : ''),
    description: post.metaDescription || fallbacks.articleDescription,
    image: hasPhoto(post.heroImage)
      ? urlFor(post.heroImage)
          .width(1200)
          .quality(90)
          .auto('format')
          .url()
      : undefined,
    datePublished: post.date,
    dateModified: post._updatedAt,
    author: AUTHOR,
    publisher: { '@id': 'https://alexcinisiphotography.com/#business' },
    mainEntityOfPage: `https://alexcinisiphotography.com/journal/${slug}`,
  };

  const gallerySchema =
    gallery.length > 0
      ? {
          '@context': 'https://schema.org',
          '@type': 'ImageGallery',
          name: fallbacks.galleryName,
          description: fallbacks.galleryDescription,
          image: gallery
            .slice(0, 10)
            .map((img, i) => ({
              '@type': 'ImageObject',
              url: galleryImageUrl(img, 1200),
              name: img.alt || fallbacks.photoName(i + 1),
              description: img.caption || fallbacks.photoDescription,
            })),
        }
      : null;

  /* ── Render helper for gallery rows ── */
  const renderRow = (row: GalleryRow, index: number) => {
    switch (row.type) {
      case 'full': {
        const dims = getImageDimensions(row.img, 2400);
        const blur = getBlurData(row.img);
        return (
          <RevealOnScroll key={`row-${index}`}>
            <div className="journal-gallery-row full">
              <Image
                src={galleryImageUrl(row.img, 2400)}
                alt={row.img.alt || `${post.coupleName} photo`}
                width={dims.width}
                height={dims.height}
                sizes="(max-width: 768px) 100vw, 1400px"
                style={{
                  width: '100%',
                  height: 'auto',
                  display: 'block',
                }}
                {...(blur ? { placeholder: 'blur' as const, blurDataURL: blur } : {})}
                loading="lazy"
              />
            </div>
          </RevealOnScroll>
        );
      }
      case 'full-portrait': {
        const dims = getImageDimensions(row.img, 1800);
        const blur = getBlurData(row.img);
        return (
          <RevealOnScroll key={`row-${index}`}>
            <div className="journal-gallery-row full-portrait">
              <Image
                src={galleryImageUrl(row.img, 1800)}
                alt={row.img.alt || `${post.coupleName} photo`}
                width={dims.width}
                height={dims.height}
                sizes="(max-width: 768px) 100vw, 980px"
                style={{
                  width: '100%',
                  height: 'auto',
                  display: 'block',
                }}
                {...(blur ? { placeholder: 'blur' as const, blurDataURL: blur } : {})}
                loading="lazy"
              />
            </div>
          </RevealOnScroll>
        );
      }
      case 'pair': {
        const dims0 = getImageDimensions(row.imgs[0], 1400);
        const dims1 = getImageDimensions(row.imgs[1], 1400);
        const blur0 = getBlurData(row.imgs[0]);
        const blur1 = getBlurData(row.imgs[1]);
        return (
          <RevealOnScroll key={`row-${index}`}>
            <div className="journal-gallery-row pair">
              <div className="journal-gallery-pair-item">
                <Image
                  src={galleryImageUrl(row.imgs[0], 1400)}
                  alt={
                    row.imgs[0].alt || `${post.coupleName} photo`
                  }
                  width={dims0.width}
                  height={dims0.height}
                  sizes="(max-width: 768px) 100vw, 680px"
                  style={{
                    width: '100%',
                    height: 'auto',
                    display: 'block',
                  }}
                  {...(blur0 ? { placeholder: 'blur' as const, blurDataURL: blur0 } : {})}
                  loading="lazy"
                />
              </div>
              <div className="journal-gallery-pair-item">
                <Image
                  src={galleryImageUrl(row.imgs[1], 1400)}
                  alt={
                    row.imgs[1].alt || `${post.coupleName} photo`
                  }
                  width={dims1.width}
                  height={dims1.height}
                  sizes="(max-width: 768px) 100vw, 680px"
                  style={{
                    width: '100%',
                    height: 'auto',
                    display: 'block',
                  }}
                  {...(blur1 ? { placeholder: 'blur' as const, blurDataURL: blur1 } : {})}
                  loading="lazy"
                />
              </div>
            </div>
          </RevealOnScroll>
        );
      }
      case 'centered': {
        const dims = getImageDimensions(row.img, 1400);
        const blur = getBlurData(row.img);
        return (
          <RevealOnScroll key={`row-${index}`}>
            <div className="journal-gallery-row centered">
              <Image
                src={galleryImageUrl(row.img, 1400)}
                alt={row.img.alt || `${post.coupleName} photo`}
                width={dims.width}
                height={dims.height}
                sizes="(max-width: 768px) 100vw, 840px"
                style={{
                  width: '100%',
                  height: 'auto',
                  display: 'block',
                }}
                {...(blur ? { placeholder: 'blur' as const, blurDataURL: blur } : {})}
                loading="lazy"
              />
            </div>
          </RevealOnScroll>
        );
      }
    }
  };

  /* ── Luogo, data e tipo: la riga sotto il nome ── */
  const heroMeta = (
    <span className="journal-hero-meta">
      {post.locationRef ? (
        <Link
          href={`/locations/${post.locationRef.slug.current}`}
          className="journal-hero-meta-link"
        >
          {post.location}
        </Link>
      ) : (
        post.location
      )}
      {/* Nello Studio la data si lascia vuota quando non è nota */}
      {post.date && <>{' · '}{formatDate(post.date)}</>}
      {' · '}
      {categoryLabel(post.category)}
    </span>
  );

  return (
    <main>
      <JsonLd data={breadcrumbList(['Journal', '/journal'], [post.coupleName, `/journal/${slug}`])} />
      <JsonLd data={articleSchema} />
      {gallerySchema && <JsonLd data={gallerySchema} />}

      {/* ═══════════════════════════════════════════
          SECTION 1: HERO — fino al percorso, in fondo allo schermo
          Same pattern as HeroLocation / Homepage hero.
          Uses .hero + .hero-bg + .hero-content classes.
          heroTextDark toggles .hero--dark-text for
          bright hero images.
          ═══════════════════════════════════════════ */}
      <section
        className={`hero hero--journal${post.heroTextDark ? ' hero--dark-text' : ''}`}
        {...await menuTone(post.heroImage, { darkText: post.heroTextDark })}
      >
        {/* Background image — identical to HeroLocation */}
        <div className="hero-bg">
          {post.heroImage && (
            <HeroImage
              image={post.heroImage}
              alt={post.heroImage?.alt || fallbacks.heroAlt}
              width={2400}
              quality={80}
              phone={PHONE_ABOVE_BAR}
            />
          )}
        </div>

        {/* Content overlay — couple name + meta */}
        <div className="hero-content journal-hero-content">
          {/* Il luogo è nell'h1 insieme al nome; il sottotitolo gli sta in mezzo solo a vista,
              con `order` in globals.css */}
          <h1>
            <span className="journal-hero-title">{post.coupleName}</span>
            {post.location && <>{' '}{heroMeta}</>}
          </h1>
          {post.subtitle && (
            <p className="journal-hero-subtitle">{post.subtitle}</p>
          )}
          {!post.location && heroMeta}
        </div>
      </section>

      <Breadcrumb
        items={[
          { label: 'Home', href: '/' },
          { label: 'Journal', href: '/journal' },
          { label: post.coupleName },
        ]}
      />

      {/* ═══════════════════════════════════════════
          SECTION 2: GALLERY — first half (~40%)
          ═══════════════════════════════════════════ */}
      {rowsBefore.length > 0 && (
        <section className="s-white journal-gallery-section">
          <div className="journal-gallery">
            {rowsBefore.map((row, i) => renderRow(row, i))}
          </div>
        </section>
      )}

      {/* ═══════════════════════════════════════════
          SECTION 3: PULL-QUOTE (only if pullQuote
          field is filled in Sanity — never subtitle)
          ═══════════════════════════════════════════ */}
      {post.pullQuote && (
        <section
          className="s-white"
          style={{ padding: '40px 64px 60px' }}
        >
          <div className="max" style={{ maxWidth: 900 }}>
            <RevealOnScroll>
              <p className="journal-pullquote">{post.pullQuote}</p>
            </RevealOnScroll>
          </div>
        </section>
      )}

      {/* ═══════════════════════════════════════════
          SECTION 4: GALLERY — second half (~60%)
          ═══════════════════════════════════════════ */}
      {rowsAfter.length > 0 && (
        <section className="s-white journal-gallery-section">
          <div className="journal-gallery">
            {rowsAfter.map((row, i) =>
              renderRow(row, rowsBefore.length + i)
            )}
          </div>
        </section>
      )}

      {/* ═══════════════════════════════════════════
          SECTION 5: NARRATIVE TEXT (SEO content)
          ═══════════════════════════════════════════ */}
      {post.seoContent && (
        <section
          className="s-white"
          style={{ padding: '64px 64px 72px' }}
        >
          <div
            className="max journal-body"
            style={{ maxWidth: 680 }}
          >
            <RevealOnScroll>
              <div
                style={{
                  borderTop: '1px solid var(--rule)',
                  paddingTop: 48,
                }}
              >
                <PortableText value={post.seoContent} />
              </div>
            </RevealOnScroll>
          </div>
        </section>
      )}

      {/* ═══════════════════════════════════════════
          SECTION 6: CREDITS — i fornitori e, sempre,
          Alex con il link alla home
          ═══════════════════════════════════════════ */}
      <section
        className="s-white"
        style={{ padding: '0 64px 72px' }}
      >
        <div className="max" style={{ maxWidth: 680 }}>
          <RevealOnScroll>
            <div
              style={{
                borderTop: '1px solid var(--rule)',
                paddingTop: 32,
              }}
            >
              <div
                className="f-label"
                style={{ marginBottom: 16 }}
              >
                Credits
              </div>
              <div className="journal-credits">
                {post.vendorCredits?.map(
                  (v, i) => (
                    <div key={i} className="journal-credit">
                      <span className="journal-credit-role">
                        {v.role}
                      </span>
                      {v.url ? (
                        <a
                          href={v.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="journal-credit-name"
                        >
                          {v.name}
                        </a>
                      ) : (
                        <span className="journal-credit-name">
                          {v.name}
                        </span>
                      )}
                    </div>
                  )
                )}
                <div className="journal-credit" style={{ gridColumn: '1 / -1' }}>
                  <span className="journal-credit-role">Photography</span>
                  <Link href="/" className="journal-credit-name">
                    Alex Cinisi, wedding photographer in Palermo, Sicily
                  </Link>
                </div>
              </div>
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* ═══════════════════════════════════════════
          SECTION 7: RELATED STORIES (2 cards)
          ═══════════════════════════════════════════ */}
      {relatedStories.length > 0 && (
        <section className="pad">
          <div className="max">
            <RevealOnScroll
              className="sec-head"
              style={{ marginBottom: 48 }}
            >
              <h2 className="f-label">Continue Exploring</h2>
            </RevealOnScroll>
            <div className="journal-related">
              {relatedStories
                .map((related) => (
                  <RevealOnScroll key={related._id}>
                    <Link
                      href={`/journal/${related.slug.current}`}
                      className="journal-related-card"
                    >
                      <div className="journal-related-img">
                        {hasPhoto(related.heroImage) ? (
                          <Image
                            src={urlFor(related.heroImage)
                              .width(900)
                              .height(600)
                              .quality(90)
                              .auto('format')
                              .url()}
                            alt={
                              related.heroImage?.alt ||
                              storyFallbacks(related.category, related.coupleName, related.location).heroAlt
                            }
                            width={900}
                            height={600}
                            style={{
                              width: '100%',
                              height: '100%',
                              objectFit: 'cover',
                            }}
                          />
                        ) : (
                          <div
                            style={{
                              width: '100%',
                              height: '100%',
                              background:
                                'linear-gradient(155deg, #E8E4DE, #D2CCC4)',
                            }}
                          />
                        )}
                      </div>
                      <h3 className="journal-related-title">
                        {related.coupleName}
                      </h3>
                      <p className="journal-related-location">
                        {related.location}
                      </p>
                    </Link>
                  </RevealOnScroll>
                ))}
            </div>
          </div>
        </section>
      )}

      {/* ═══════════════════════════════════════════
          SECTION 8: FINAL CTA
          ═══════════════════════════════════════════ */}
      <FinalCTA />
    </main>
  );
}
