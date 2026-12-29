import Link from 'next/link';
import Image from 'next/image';
import { urlFor } from '@/lib/sanity/image';
import RevealOnScroll from '@/components/ui/RevealOnScroll';

interface LocationItem {
  _id: string;
  venueName: string;
  city: string;
  slug: { current: string };
  homepageDescription?: string;
  heroImage?: any;
}

interface LocationsGridProps {
  locations?: LocationItem[] | null;
}

export default function LocationsGrid({ locations }: LocationsGridProps) {
  if (!locations || locations.length === 0) return null;

  return (
    <section className="s-white pad" id="locations">
      <div className="max">
        <RevealOnScroll className="sec-head center">
          <div className="f-label">Wedding Venues</div>
          <h2 className="h2-lg">Luxury Venues Across<br /><em>Sicily &amp; Italy</em></h2>
          <p style={{ fontSize: 'var(--type-14)', color: 'var(--charcoal)', lineHeight: 1.85, maxWidth: 560, margin: '8px auto 0' }}>
            From Palermo&apos;s Art Nouveau palazzi to Taormina&apos;s cliffside terraces and Noto&apos;s baroque splendour — I was born here, and I know this island&apos;s light.
          </p>
        </RevealOnScroll>
      </div>

      <RevealOnScroll className="loc-grid d1">
        {/* Card dinamiche da Sanity */}
        {locations.map((loc) => (
          <Link
            key={loc._id}
            href={`/locations/${loc.slug.current}`}
            className="loc-card"
          >
            {/* Immagine di sfondo se presente */}
            {loc.heroImage && (
              <div className="loc-card-bg">
                <Image
                  src={urlFor(loc.heroImage)
                    .fit('crop')
                    .crop('focalpoint')
                    .width(800)
                    .height(600)
                    .quality(80)
                    .auto('format')
                    .url()}
                  alt={loc.heroImage.alt || `${loc.venueName} wedding venue`}
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  style={{ objectFit: 'cover' }}
                />
                <div className="loc-card-overlay" />
              </div>
            )}
            <div className="loc-card-city">{loc.venueName}</div>
            <div className="loc-card-venues">
              {loc.homepageDescription || loc.city}
            </div>
            <div className="loc-card-link">
              Explore {loc.venueName} Weddings
            </div>

          </Link>
        ))}

        {/* Card "Worldwide" fissa — sempre l'ultima */}
        <Link href="/journal" className="loc-card" style={{
          display: 'flex', flexDirection: 'column', justifyContent: 'center',
          alignItems: 'center', textAlign: 'center', background: 'var(--ink)'
        }}>
          <div className="loc-card-city" style={{ color: 'var(--off-white)' }}>Worldwide</div>
          <div className="loc-card-venues" style={{ color: 'rgba(250,250,248,.6)' }}>
            Italy · Greece · Available across Europe
          </div>
          <div className="loc-card-link" style={{ color: 'var(--accent)', justifyContent: 'center' }}>
            View All Stories
          </div>
        </Link>
      </RevealOnScroll>
    </section>
  );
}
