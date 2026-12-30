import Button from '@/components/ui/Button'
import RevealOnScroll from '@/components/ui/RevealOnScroll'
import SectionHead from '@/components/ui/SectionHead'
import type { ReactNode } from 'react'

interface SvcCTAProps { eyebrow?: string; heading?: ReactNode; body?: string | null; ctaText?: string; ctaHref?: string }

export default function SvcCTA({ eyebrow = 'Your Moment Awaits', heading, body, ctaText = 'Start the conversation', ctaHref = '/contact' }: SvcCTAProps) {
  return (
    <section className="svc-cta">
      {heading && <SectionHead as="h2" label={eyebrow} title={heading} center />}
      <RevealOnScroll>
        {body && <p>{body}</p>}
        <Button kind="outline" href={ctaHref}>{ctaText}</Button>
      </RevealOnScroll>
    </section>
  )
}
