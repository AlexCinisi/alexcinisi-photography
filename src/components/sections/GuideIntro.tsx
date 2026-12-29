import { PortableText } from '@portabletext/react'
import RevealOnScroll from '@/components/ui/RevealOnScroll'
import type { GuidePageData } from '@/lib/sanity/queries'

interface GuideIntroProps { eyebrow?: string; body: GuidePageData['introBody'] }

export default function GuideIntro({ eyebrow, body }: GuideIntroProps) {
  if (!body) return null
  return (
    <section className="s-white pad">
      <div className="max">
        <RevealOnScroll className="guide-intro">
          {eyebrow && <div className="svc-eyebrow">{eyebrow}</div>}
          <div className="guide-intro-body">
            <PortableText value={body} />
          </div>
        </RevealOnScroll>
      </div>
    </section>
  )
}
