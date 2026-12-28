import Link from 'next/link'
import HeroImage, { PHONE_FULL } from '@/components/ui/HeroImage'

interface SvcHeroProps {
  image?: any
  eyebrow?: string
  headingLines?: string[]
  subtitle?: string
  ctaText?: string
  ctaHref?: string
  fallbackEyebrow?: string
  fallbackHeading?: string[]
}

export default function SvcHero({
  image, eyebrow, headingLines, subtitle,
  ctaText = 'Get in Touch', ctaHref = '/contact',
  fallbackEyebrow = '', fallbackHeading = [],
}: SvcHeroProps) {
  const lines = (headingLines && headingLines.length ? headingLines : fallbackHeading)
  return (
    <section className="svc-hero">
      <div className="svc-hero-bg">
        {image?.asset && (
          <HeroImage image={image} alt={image.alt || lines.join(' ') || ''} width={2400} quality={80} phone={PHONE_FULL} />
        )}
      </div>
      <div className="svc-hero-content">
        <div className="svc-eyebrow">{eyebrow || fallbackEyebrow}</div>
        <h1>
          {lines.map((line: string, i: number) => (
            <span key={i} className={i > 0 ? 'svc-serif' : ''}>{line}</span>
          ))}
        </h1>
        {subtitle && <p className="svc-hero-sub">{subtitle}</p>}
        <div className="svc-hero-actions">
          <Link href={ctaHref} className="svc-btn">{ctaText}</Link>
        </div>
      </div>
    </section>
  )
}
