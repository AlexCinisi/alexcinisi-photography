import PhotoIcon from '@/components/ui/PhotoIcon';
import RevealOnScroll from '@/components/ui/RevealOnScroll';
import Image from 'next/image';
import { hasPhoto, urlFor, type SanityPhoto } from '@/lib/sanity/image';

interface VenueCalloutProps {
    label?: string;
    title: React.ReactNode;
    content: React.ReactNode;
    imageAlt?: string;
    image?: SanityPhoto | null;
}

export default function VenueCallout({ label, title, content, imageAlt = "Venue Context", image }: VenueCalloutProps) {
    return (
        <div className="venue-callout">
            <RevealOnScroll className="vc-copy">
                <div className="f-label" style={{ marginBottom: '22px' }}>{label}</div>
                <h2 className="h2" style={{ marginBottom: '22px' }}>{title}</h2>
                {content}
            </RevealOnScroll>
      <div className="vc-media floating-frame-container --dark">
        {hasPhoto(image) ? (
          <div className="floating-frame">
            <Image
              src={urlFor(image).width(1200).height(1600).quality(85).auto('format').url()}
              alt={image.alt || imageAlt}
              width={1200}
              height={1600}
              sizes="(max-width: 960px) 100vw, 50vw"
              style={{ width: '100%', height: 'auto', objectFit: 'contain', display: 'block' }}
            />
          </div>
        ) : (
          <div className="floating-frame">
            <div style={{ width: '100%', aspectRatio: '3/4', background: 'linear-gradient(170deg, #3A3835, #2A2826)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <PhotoIcon size={32} />
            </div>
          </div>
        )}
      </div>
        </div>
    );
}
