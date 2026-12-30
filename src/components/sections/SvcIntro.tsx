import { PortableText } from '@portabletext/react'
import RevealOnScroll from '@/components/ui/RevealOnScroll'
import SectionHead from '@/components/ui/SectionHead'
import twoFonts from '@/components/ui/twoFonts'
import type { ProposalPageData } from '@/lib/sanity/queries'

interface SvcIntroProps {
  heading: ProposalPageData['introHeading']
  body: ProposalPageData['introBody']
}

export default function SvcIntro({ heading, body }: SvcIntroProps) {
  if (!body) return null
  return (
    <section className="svc-intro">
      <div className="svc-wrap">
        {heading && <SectionHead as="h2" title={twoFonts(heading)} />}
        <RevealOnScroll>
          <div className="svc-body">
            <PortableText value={body} />
          </div>
        </RevealOnScroll>
      </div>
    </section>
  )
}
