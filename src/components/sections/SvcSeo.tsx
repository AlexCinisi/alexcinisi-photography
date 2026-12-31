import Image from 'next/image'
import { PortableText, type PortableTextComponents } from '@portabletext/react'
import RevealOnScroll from '@/components/ui/RevealOnScroll'
import { hasPhoto, urlFor } from '@/lib/sanity/image'
import type { GuidePageData, ProposalPageData } from '@/lib/sanity/queries'

const components: PortableTextComponents = {
  types: {
    image: ({ value }) => hasPhoto(value) ? (
      <figure className="svc-seo-figure">
        <Image
          src={urlFor(value).width(1600).auto('format').quality(85).url()}
          alt={value.alt || ''}
          fill sizes="(max-width: 860px) 100vw, 740px"
          placeholder={value.asset.metadata?.lqip ? 'blur' : 'empty'}
          blurDataURL={value.asset.metadata?.lqip}
          style={{ objectFit: 'cover' }}
        />
        {value.caption && <figcaption className="svc-seo-caption">{value.caption}</figcaption>}
      </figure>
    ) : null,
  },
}

/** Il testo lungo con le foto dentro, in fondo a Getting Married e Proposal. */
export default function SvcSeo({ body }: { body: (GuidePageData | ProposalPageData)['seoContent'] }) {
  if (!body) return null
  return (
    <section className="svc-seo">
      <div className="svc-wrap--narrow">
        <RevealOnScroll className="svc-body">
          <PortableText value={body} components={components} />
        </RevealOnScroll>
      </div>
    </section>
  )
}
