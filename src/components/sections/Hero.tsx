import PhotoIcon from '@/components/ui/PhotoIcon';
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
                {image ? (
                    <HeroImage
                        image={image}
                        alt={alt || 'Luxury destination wedding photography in Sicily by Alex Cinisi'}
                    />
                ) : (
                    <div className="iph">
                        <PhotoIcon size={48} />
                        Full-Width Hero Photo
                    </div>
                )}
            </div>
            <div className="hero-content">
                <div className="hero-eyebrow f-label">Luxury Wedding Photographer · Sicily &amp; Worldwide</div>
                <h1>
                    <span className="l1">Your Love Story,</span>
                    <span className="l2">Told Like a Film</span>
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
