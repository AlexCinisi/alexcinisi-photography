import Image, { getImageProps } from 'next/image';
import Link from 'next/link';
import { hasPhoto, urlFor, type SanityPhoto } from '@/lib/sanity/image';
import sanityImageLoader from '@/lib/sanity/image-loader';
import type { AllLocationsQueryResult } from '@/lib/sanity/types.generated';
import Button from '@/components/ui/Button';
import RevealOnScroll from '@/components/ui/RevealOnScroll';
import SectionHead from '@/components/ui/SectionHead';

const GUIDE = '/getting-married-in-sicily';

/** Verticale sul computer, orizzontale sul telefono, dove il blocco deve restare corto. Se ne scarica una sola. */
function GuidePhoto({ image }: { image: SanityPhoto }) {
    const alt = image.alt || 'Bride and groom hand in hand above the sea in Sicily';
    const { props } = getImageProps({
        src: urlFor(image).width(1080).height(1440).url(),
        alt,
        width: 1080,
        height: 1440,
        sizes: '(max-width: 1328px) 38vw, 506px',
    });
    const phoneSrc = sanityImageLoader({ src: urlFor(image).width(750).height(500).url(), width: 750 });

    return (
        <picture>
            <source media="(max-width: 768px)" srcSet={phoneSrc} />
            <img {...props} alt={alt} />
        </picture>
    );
}

interface BeforeYouDecideProps {
    guideImage?: SanityPhoto | null;
    homeImage?: SanityPhoto | null;
    venues: AllLocationsQueryResult;
}

/** In fondo alle location: la guida, le altre venue e la home, che Google legge dal testo del link. */
export default function BeforeYouDecide({ guideImage, homeImage, venues }: BeforeYouDecideProps) {
    return (
        <section className="s-white pad">
            <div className="max">
                <div className={hasPhoto(guideImage) ? 'decide-guide' : undefined}>
                    <SectionHead label="Plan the Rest" title={<>Before You <em>Decide</em></>} />
                    {hasPhoto(guideImage) && (
                        <RevealOnScroll className="decide-guide-photo">
                            {/* Stesso indirizzo del pulsante: da tastiera e da lettore di schermo basta quello */}
                            <Link href={GUIDE} tabIndex={-1} aria-hidden="true" className="decide-img">
                                <GuidePhoto image={guideImage} />
                            </Link>
                        </RevealOnScroll>
                    )}
                    <RevealOnScroll className="decide-guide-text">
                        <h3>Getting married in Sicily</h3>
                        <p>A practical guide, written from Palermo.</p>
                        <ul>
                            <li>The paperwork for US, UK and Australian couples</li>
                            <li>How the light changes across the island</li>
                            <li>A calendar that starts 12–18 months out</li>
                        </ul>
                        <Button href={GUIDE}>Read the guide</Button>
                    </RevealOnScroll>
                </div>

                {venues.length > 0 && (
                    <RevealOnScroll className="decide-venues">
                        <div className="f-label">Still Choosing Your Venue?</div>
                        <div className="decide-venues-grid">
                            {venues.map((venue) => (
                                <Link key={venue._id} href={`/locations/${venue.slug.current}`} className="decide-venue">
                                    <div className="decide-img">
                                        {hasPhoto(venue.heroImage) && (
                                            <Image
                                                src={urlFor(venue.heroImage).width(800).height(1000).url()}
                                                alt={venue.heroImage.alt || `${venue.venueName} wedding venue`}
                                                width={800}
                                                height={1000}
                                                sizes="(max-width: 768px) 31vw, (max-width: 1328px) 29vw, 383px"
                                            />
                                        )}
                                    </div>
                                    <h3>{venue.venueName}</h3>
                                    <p>{venue.city}{venue.region && <span>, {venue.region}</span>}</p>
                                </Link>
                            ))}
                        </div>
                    </RevealOnScroll>
                )}

                <RevealOnScroll>
                    <Link href="/" className="decide-home">
                        {hasPhoto(homeImage) && (
                            <div className="decide-img">
                                <Image
                                    // Dal centro, non dal punto focale: in cima alla scansione c'è il filo nero del negativo
                                    src={urlFor({ ...homeImage, hotspot: null }).width(384).height(512).url()}
                                    alt={homeImage.alt || 'Bride and groom by the sea, photographed on 35mm film'}
                                    width={384}
                                    height={512}
                                    sizes="(max-width: 768px) 84px, 168px"
                                />
                            </div>
                        )}
                        <div>
                            <h3>Wedding photography in Sicily and Puglia</h3>
                            <span className="decide-more">How I work and what&apos;s included</span>
                        </div>
                    </Link>
                </RevealOnScroll>
            </div>
        </section>
    );
}
