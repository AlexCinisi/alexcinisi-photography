import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { client } from '@/lib/sanity/client';
import { urlFor } from '@/lib/sanity/image';
import { featuredJournalPostsQuery } from '@/lib/sanity/queries';
import SectionHead from '@/components/ui/SectionHead';

// Next aggiunge da sé il noindex. Il titolo proprio serve a riconoscere le 404 in Analytics.
export const metadata: Metadata = {
  title: 'Page Not Found',
  description: 'This page is not here. Start again from the home page, the wedding venues or the stories from Sicily.',
};

export default async function NotFound() {
  // Questa pagina resta ferma fino al deploy successivo: deve reggere anche senza storie.
  const featured = await client.fetch(featuredJournalPostsQuery).catch(() => null);
  const stories = (featured || [])
    .map((story: any) => ({ ...story, image: story.portfolioImage?.asset ? story.portfolioImage : story.heroImage }))
    .filter((story: any) => story.image?.asset && story.slug?.current)
    .slice(0, 3);

  return (
    <main>
      <section className="s-white pad" style={{ paddingTop: 'clamp(136px, 14vw, 192px)', paddingBottom: 0 }}>
        <div className="max" style={{ textAlign: 'center' }}>
          <SectionHead as="h1" center title={<>Page <em>Not Found</em></>} />
          <p style={{ marginTop: -32, marginBottom: 32, color: 'var(--charcoal)', lineHeight: 1.85 }}>
            The link may be old, or the page may have moved.
          </p>
          <p style={{ lineHeight: 2.4 }}>
            <Link href="/" className="btn-text">Home</Link>
            {' · '}
            <Link href="/locations" className="btn-text">Wedding Venues</Link>
          </p>
        </div>
      </section>

      <section className="s-white pad" style={{ paddingTop: 72 }}>
        <div className="max">
          {stories.length > 0 && (
            <>
              <div className="sec-head center" style={{ marginBottom: 32 }}>
                <h2 className="sec-title sec-title--h3">Stories <em>from Sicily</em></h2>
              </div>
              <div className="journal-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
                {stories.map((story: any) => (
                  <Link key={story._id} href={`/journal/${story.slug.current}`} className="journal-card">
                    <div className="journal-card-img">
                      <Image
                        src={urlFor(story.image).width(900).height(1200).url()}
                        alt={story.image.alt || story.title}
                        width={900}
                        height={1200}
                        sizes="(max-width: 480px) 100vw, 33vw"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    </div>
                    <div className="journal-card-info">
                      <h3>{story.coupleName}</h3>
                      <p>{story.location}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </>
          )}
          <p style={{ marginTop: 64, textAlign: 'center' }}>
            <Link href="/contact" className="btn-fill">Tell Me About Your Wedding</Link>
          </p>
        </div>
      </section>
    </main>
  );
}
