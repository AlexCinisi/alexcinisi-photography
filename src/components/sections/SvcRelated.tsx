import Image from 'next/image'
import Link from 'next/link'
import { hasPhoto, urlFor, getHotspotPosition } from '@/lib/sanity/image'
import SectionHead from '@/components/ui/SectionHead'
import type { GuidePageData, ProposalPageData } from '@/lib/sanity/queries'
import type { ReactNode } from 'react'

interface SvcRelatedProps {
  eyebrow?: string
  heading?: ReactNode
  intro?: string | null
  posts: (GuidePageData | ProposalPageData)['relatedJournalPosts']
}

export default function SvcRelated({ eyebrow = 'Real Stories', heading, intro, posts }: SvcRelatedProps) {
  if (!posts?.length) return null
  return (
    <section className="svc-related">
      <div className="svc-wrap">
        <SectionHead as="h2" label={eyebrow} title={heading} />
        {intro && <p>{intro}</p>}
        <div className={posts.length > 2 ? 'svc-rel-slider' : 'svc-rel-grid'}>
          {posts.map((post, i) => (
            post?.slug && (
              <Link key={i} href={`/journal/${post.slug}`} className="svc-rel-card">
                {hasPhoto(post.heroImage) && (
                  <div className="svc-rel-img">
                    <Image
                      src={urlFor(post.heroImage).width(1000).auto('format').quality(85).url()}
                      alt={post.heroImage.alt || post.title || ''}
                      fill sizes="(max-width: 860px) 80vw, 33vw"
                      style={{ objectFit: 'cover', objectPosition: getHotspotPosition(post.heroImage) }}
                    />
                  </div>
                )}
                <div className="svc-rel-title">{post.coupleName || post.title}</div>
                {post.location && <div className="svc-rel-loc">{post.location}</div>}
              </Link>
            )
          ))}
        </div>
      </div>
    </section>
  )
}
