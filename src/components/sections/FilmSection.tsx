import Button from '@/components/ui/Button';
import RevealOnScroll from '@/components/ui/RevealOnScroll';
import Image from 'next/image';
import { hasPhoto, urlFor, type SanityPhoto } from '@/lib/sanity/image';

interface FilmSectionProps {
    image?: SanityPhoto | null;
    alt?: string | null;
}

export default function FilmSection({ image, alt }: FilmSectionProps) {
    return (
        <div className="film-wrap s-warm">
            <div className="film-media">
                <div className="film-single-img">
                    {hasPhoto(image) ? (
                        <Image
                            src={urlFor(image).width(800).quality(85).auto('format').url()}
                            alt={alt || 'Film photography by Alex Cinisi'}
                            width={600}
                            height={900}
                            style={{ objectFit: 'contain', width: '100%', height: 'auto' }}
                        />
                    ) : (
                        <div className="film-img-ph" />
                    )}
                </div>
            </div>
            <RevealOnScroll className="film-copy">
                <div className="f-label" style={{ marginBottom: '22px' }}>Film &amp; Digital</div>
                <h2 className="h2" style={{ marginBottom: '22px' }}>35mm Film for<br /><em>the Quiet Moments</em></h2>
                <p>Digital holds the whole day, in true colour and fine detail. Film slows the pace: a Canon AE-1 Program, 35mm, Kodak Portra 400. The grain is soft, the skin tones are warm, and the light looks the way you remember it.</p>
                <p>I reach for it in the quiet moments: a glance before the ceremony, late sun on a dress. Side by side, film and digital tell the same day at two different speeds.</p>
                <Button kind="outline" href="#invest" style={{ marginTop: '22px' }}>See Investment Details</Button>
            </RevealOnScroll>
        </div>
    );
}
