import Image from 'next/image'
import Link from 'next/link'
import { hasPhoto, urlFor, getHotspotPosition } from '@/lib/sanity/image'
import { pagePath } from '@/sanity/page-paths'
import RevealOnScroll from '@/components/ui/RevealOnScroll'
import SectionHead from '@/components/ui/SectionHead'
import twoFonts from '@/components/ui/twoFonts'
import type { ProposalPageData } from '@/lib/sanity/queries'

interface SvcLocationsProps {
  eyebrow?: string
  heading: ProposalPageData['locationsHeading']
  intro: ProposalPageData['locationsIntro']
  cards: ProposalPageData['locationCards']
}

export default function SvcLocations({ eyebrow = 'Sicily Locations', heading, intro, cards }: SvcLocationsProps) {
  if (!cards?.length) return null
  return (
    <section className="svc-locations">
      <div className="svc-wrap">
        <SectionHead
          as="h2"
          label={eyebrow}
          title={twoFonts(heading) || 'Where Will You Ask the Question?'}
          center
        />
        {intro && (
          <RevealOnScroll>
            <p className="svc-loc-intro">{intro}</p>
          </RevealOnScroll>
        )}
        <RevealOnScroll className="svc-loc-grid">
          {cards.map((loc, i) => {
            const inner = (
              <>
                {hasPhoto(loc.image) && (
                  <div className="svc-loc-img">
                    <Image
                      src={urlFor(loc.image).width(1000).auto('format').quality(85).url()}
                      alt={loc.image.alt || loc.name || ''}
                      fill sizes="(max-width: 860px) 100vw, 33vw"
                      style={{ objectFit: 'cover', objectPosition: getHotspotPosition(loc.image) }}
                    />
                  </div>
                )}
                <div className="svc-loc-body">
                  <h3>{loc.name}</h3>
                  {loc.city && <span className="svc-loc-city">{loc.city}</span>}
                  {loc.description && <p>{loc.description}</p>}
                </div>
              </>
            )
            const page = loc.locationPageRef && pagePath(loc.locationPageRef._type, loc.locationPageRef.slug)
            return page ? (
              <Link key={i} href={page} className="svc-loc-card">{inner}</Link>
            ) : (
              <div key={i} className="svc-loc-card">{inner}</div>
            )
          })}
        </RevealOnScroll>
      </div>
    </section>
  )
}
