import PhotoIcon from '@/components/ui/PhotoIcon';
import Button from '@/components/ui/Button';
import HeroImage, { PHONE_UNDER_BREADCRUMB } from '@/components/ui/HeroImage';
import type { SanityPhoto } from '@/lib/sanity/image';

interface HeroLocationProps {
  image?: SanityPhoto | null;
  eyebrow: string;
  titleL1: string;
  titleL2: string;
  titleL3: string;
  subtitle: string;
  darkText?: boolean;
}

export default function HeroLocation({
  image,
  eyebrow,
  titleL1,
  titleL2,
  titleL3,
  subtitle,
  darkText = false
}: HeroLocationProps) {
  return (
    <section className={`hero hero--location${darkText ? ' hero--dark-text' : ''}`}>
      {/* Background image — identical pattern to Hero.tsx */}
      <div className="hero-bg">
        {image ? (
          <HeroImage
            image={image}
            alt={image.alt || `${titleL1} — luxury wedding venue photography`}
            width={2400}
            quality={80}
            phone={PHONE_UNDER_BREADCRUMB}
          />
        ) : (
          <div className="iph">
            <PhotoIcon size={48} />
            Full-Width Hero Photo
          </div>
        )}
      </div>

      {/* Content overlay — identical pattern to Hero.tsx */}
      <div className="hero-content">
        <div className="hero-eyebrow f-label">{eyebrow}</div>
        <h1>
          <span className="l1">{titleL1}</span>
          <span className="l2">{titleL2}</span>
          <span className="l3">{titleL3}</span>
        </h1>
        <p className="hero-sub" style={{ maxWidth: '460px' }}>{subtitle}</p>
        <div className="hero-actions">
          <Button href="#contact">Tell Me About Your Wedding</Button>
          <Button kind="text" href="#portfolio">View Gallery</Button>
        </div>
      </div>
    </section>
  );
}
