'use client';

import { ReactNode, useEffect, useRef, useState } from 'react';
import { PORTFOLIO_HOME } from '@/lib/constants';
import PortfolioLightbox from '@/components/PortfolioLightbox';
import Image from 'next/image';
import { hasPhoto, urlFor, getHotspotPosition, type SanityPhoto } from '@/lib/sanity/image';

export interface PortfolioItem {
  coupleName: string
  image: SanityPhoto | null
  /** Proporzione dei riquadri di riserva, che non hanno la foto. */
  ratio?: string
}

interface PortfolioIntro {
    label: string;
    title: ReactNode;
    note?: string;
    /** Per una nota di due o tre righe: senza, la colonna è stretta. */
    wideNote?: boolean;
}

interface PortfolioGridProps {
    intro?: PortfolioIntro;
    items?: PortfolioItem[] | null;
}

function getAspectRatio(item: PortfolioItem): string {
  if (item.image?.asset?.metadata?.dimensions) {
    const { width, height } = item.image.asset.metadata.dimensions
    return `${width}/${height}`
  }
  return item.ratio || '3/4'
}

function PortfolioCard({ item, index, onOpenLightbox }: { item: PortfolioItem, index: number, onOpenLightbox: () => void }) {
    const ref = useRef<HTMLDivElement>(null);
    const [visible, setVisible] = useState(false);
    
    useEffect(() => {
        const obs = new IntersectionObserver(
            ([e]) => { 
                if (e.isIntersecting) { 
                    setVisible(true); 
                    obs.disconnect(); 
                } 
            },
            { threshold: 0.15, rootMargin: '0px 0px -40px 0px' }
        );
        if (ref.current) obs.observe(ref.current);
        return () => obs.disconnect();
    }, []);
    
    // Stagger: items nella stessa "onda" (posizione % colonne)
    const staggerDelay = (index % 3) * 0.12; // 0ms, 120ms, 240ms
    
    return (
        <div 
            ref={ref}
            className="port-item"
            style={{
                '--port-ratio': getAspectRatio(item),
                opacity: visible ? 1 : 0,
                transform: visible ? 'translateY(0)' : 'translateY(32px)',
                transition: `opacity 0.7s cubic-bezier(0.4,0,0.2,1) ${staggerDelay}s, 
                             transform 0.7s cubic-bezier(0.4,0,0.2,1) ${staggerDelay}s`,
            } as React.CSSProperties}
            onClick={onOpenLightbox}
        >
            <div className="port-bg">
                {hasPhoto(item.image) ? (
                    <Image
                        src={urlFor(item.image)
                            .width(800)
                            .quality(85)
                            .auto('format')
                            .fit('crop')
                            .crop('focalpoint')
                            .url()}
                        alt={item.image.alt || `${item.coupleName || 'Wedding'} photography by Alex Cinisi`}
                        fill
                        sizes="(max-width: 560px) 100vw, (max-width: 960px) 50vw, 33vw"
                        style={{
                            objectFit: 'cover',
                            objectPosition: getHotspotPosition(item.image),
                        }}
                        placeholder={item.image.asset.metadata?.lqip ? 'blur' : 'empty'}
                        blurDataURL={item.image.asset.metadata?.lqip || undefined}
                    />
                ) : (
                    <div style={{
                        width: '100%',
                        height: '100%',
                        background: '#E8E5E0',
                    }} />
                )}
            </div>
        </div>
    );
}

export default function PortfolioGrid({
    intro,
    items,
}: PortfolioGridProps) {
    const headerLabel = intro?.label || 'Selected Work';
    const headerTitle = intro?.title || <>Wedding Photographs<br /><em>From Sicily &amp;&nbsp;Puglia</em></>;
    const headerNote = intro?.note;

    const headRef = useRef<HTMLDivElement>(null);
    const [headVisible, setHeadVisible] = useState(false);
    const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

    useEffect(() => {
        const obs = new IntersectionObserver(
            ([e]) => { 
                if (e.isIntersecting) { 
                    setHeadVisible(true); 
                    obs.disconnect(); 
                } 
            },
            { threshold: 0.3 }
        );
        if (headRef.current) obs.observe(headRef.current);
        return () => obs.disconnect();
    }, []);

    const portfolioItems = (items && items.length > 0)
        ? items
        : PORTFOLIO_HOME.map(item => ({
            ...item,
            image: null,
        }));

    return (
        <section className="portfolio-masonry" id="portfolio">
            <div className="pad">
                <div 
                    ref={headRef}
                    className="sec-head center"
                    style={{
                        opacity: headVisible ? 1 : 0,
                        transform: headVisible ? 'translateY(0)' : 'translateY(24px)',
                        transition: 'all 0.8s cubic-bezier(0.4,0,0.2,1)',
                    }}
                >
                    <div className="f-label">{headerLabel}</div>
                    <h2 className="h2-lg">{headerTitle}</h2>
                    {headerNote && (
                        <p style={{ fontSize: 'var(--type-13)', color: 'rgba(250, 250, 248, .6)', maxWidth: intro?.wideNote ? 560 : 260, lineHeight: 1.7, margin: '0 auto' }}>
                            {headerNote}
                        </p>
                    )}
                </div>

                <div className="port-grid">
                    {portfolioItems.map((item, i) => (
                        <PortfolioCard 
                            key={i} 
                            item={item} 
                            index={i} 
                            onOpenLightbox={() => setLightboxIndex(i)} 
                        />
                    ))}
                </div>
            </div>

            {lightboxIndex !== null && (
                <PortfolioLightbox
                    items={portfolioItems}
                    startIndex={lightboxIndex}
                    onClose={() => setLightboxIndex(null)}
                />
            )}
        </section>
    );
}
