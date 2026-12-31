import PhotoIcon from '@/components/ui/PhotoIcon';
import Button from '@/components/ui/Button';
import RevealOnScroll from '@/components/ui/RevealOnScroll';
import Image from 'next/image';
import { hasPhoto, urlFor, type SanityPhoto } from '@/lib/sanity/image';

interface VenueIntroProps {
  label: string;
  title: React.ReactNode;
  description: React.ReactNode;
  galleryLinkText?: string;
  image?: SanityPhoto | null;
}

export default function VenueIntro({ label, title, description, galleryLinkText = "See Weddings", image }: VenueIntroProps) {
  return (
    <div className="venue-grid">
      <RevealOnScroll className="venue-copy">
        <div className="f-label" style={{ marginBottom: '22px' }}>{label}</div>
        <h2 className="h2-lg" style={{ marginBottom: '28px' }}>{title}</h2>
        {description}
        <div style={{ marginTop: '36px' }}>
          <Button kind="text" href="#portfolio">{galleryLinkText}</Button>
        </div>
      </RevealOnScroll>

      <RevealOnScroll className="venue-media floating-frame-container --light d2">
        {hasPhoto(image) ? (
          <div className="floating-frame">
            <Image
              src={urlFor(image).width(1200).height(1600).quality(85).auto('format').fit('crop').crop('focalpoint').url()}
              alt={image.alt || 'Venue editorial photograph'}
              width={1200}
              height={1600}
              sizes="(max-width: 960px) 100vw, 50vw"
              style={{ width: '100%', height: 'auto', objectFit: 'contain', display: 'block' }}
            />
          </div>
        ) : (
          <div className="floating-frame">
            <div style={{ width: '100%', aspectRatio: '3/4', background: 'linear-gradient(170deg, #DDD6CA, #C8C0B3, #B8AC98)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <PhotoIcon size={36} />
            </div>
          </div>
        )}
      </RevealOnScroll>
    </div>
  );
}
