import Button from '@/components/ui/Button'
import HeroImage, { PHONE_FULL } from '@/components/ui/HeroImage'
import { hasPhoto, type SanityPhoto } from '@/lib/sanity/image'

interface SvcHeroProps {
  image: SanityPhoto | null
  eyebrow: string | null
  /** Un | nel testo manda a capo. */
  heading: string | null
  subtitle: string | null
  ctaText?: string
  ctaHref?: string
  fallbackEyebrow?: string
  fallbackHeading?: string
}

export default function SvcHero({
  image, eyebrow, heading, subtitle,
  ctaText = 'Get in Touch', ctaHref = '/contact',
  fallbackEyebrow = '', fallbackHeading = '',
}: SvcHeroProps) {
  const lines = (heading || fallbackHeading).split('|').map((line) => line.trim()).filter(Boolean)
  return (
    <section className="svc-hero">
      <div className="svc-hero-bg">
        {hasPhoto(image) && (
          <HeroImage image={image} alt={image.alt || lines.join(' ') || ''} width={2400} quality={80} phone={PHONE_FULL} />
        )}
      </div>
      <div className="svc-hero-content">
        <div className="svc-eyebrow">{eyebrow || fallbackEyebrow}</div>
        <h1>
          {lines.map((line, i) => (
            // Lo spazio non si vede, le righe sono blocchi: serve a chi legge il testo senza lo stile
            <span key={i} className={i > 0 ? 'svc-serif' : ''}>{i > 0 && ' '}{line}</span>
          ))}
        </h1>
        {subtitle && <p className="svc-hero-sub">{subtitle}</p>}
        <div className="svc-hero-actions">
          <Button href={ctaHref}>{ctaText}</Button>
        </div>
      </div>
    </section>
  )
}
