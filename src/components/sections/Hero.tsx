import Button from '@/components/ui/Button';
import HeroImage from '@/components/ui/HeroImage';
import type { SanityPhoto } from '@/lib/sanity/image';

interface HeroProps {
    image?: SanityPhoto | null;
    alt?: string | null;
    darkText?: boolean | null;
}

export default function Hero({ image, alt, darkText }: HeroProps) {
    return (
        <section className={`hero hero--home ${darkText ? 'hero--dark-text' : ''}`}>
            <div className="hero-bg">
                {image && (
                    <HeroImage
                        image={image}
                        alt={alt || 'Luxury destination wedding photography in Sicily by Alex Cinisi'}
                    />
                )}
            </div>
            <div className="hero-content">
                {/* L'occhiello sta nell'h1: il titolo dice anche mestiere e luogo. Gli spazi tengono
                    staccate le righe per chi legge solo il testo, come Google. */}
                <h1>
                    <span className="hero-eyebrow f-label">Luxury Wedding Photographer · Sicily &amp; Worldwide</span>{' '}
                    <span className="l1">Your Love Story,</span>{' '}
                    <span className="l2">Told Like a Film</span>{' '}
                    <span className="l3">You&apos;ll Never Forget</span>
                </h1>
                <p className="hero-sub">
                    Timeless destination wedding photography in Sicily for couples who believe their day deserves to be captured with heart, artistry and soul — not just a camera.
                </p>
                <div className="hero-actions">
                    <Button href="#contact">Reserve Your Date</Button>
                    <Button kind="text" href="#portfolio">Discover the Work</Button>
                </div>
            </div>
        </section>
    );
}
