'use client';

import { useRef, useEffect } from 'react';
import Button from '@/components/ui/Button';
import RevealOnScroll from '@/components/ui/RevealOnScroll';
import Image from 'next/image';
import { urlFor, type SanityPhoto } from '@/lib/sanity/image';

interface FilmSectionProps {
    image?: SanityPhoto | null;
    alt?: string | null;
}

export default function FilmSection({ image, alt }: FilmSectionProps) {
    const filmSectionRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const section = filmSectionRef.current;
        if (!section) return;

        // REVERSE: dark → light (specchia l'intro stories che fa light → dark)
        const BG_FROM = { r: 10,  g: 10,  b: 9   }; // warm-black
        const BG_TO   = { r: 245, g: 243, b: 239 }; // pearl

        let ticking = false;

        function lerp(a: number, b: number, t: number) {
            return Math.round(a + (b - a) * t);
        }

        function easeInOutCubic(t: number) {
            return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        }

        function updateColors() {
            if (!section) return;
            const rect = section.getBoundingClientRect();
            const sH = section.offsetHeight;

            // Inizia quando section top passa il viewport top (rect.top < 0)
            // Completa quando il 70% della sezione è uscito
            const scrolledPast = Math.max(0, -rect.top);
            const transitionDistance = sH * 0.7;
            const rawProgress = scrolledPast / transitionDistance;

            const clamped = Math.max(0, Math.min(1, rawProgress));
            const progress = easeInOutCubic(clamped);

            // Background: warm-black → pearl
            const r = lerp(BG_FROM.r, BG_TO.r, progress);
            const g = lerp(BG_FROM.g, BG_TO.g, progress);
            const b = lerp(BG_FROM.b, BG_TO.b, progress);
            section.style.backgroundColor = `rgb(${r},${g},${b})`;

            // Non transitare il colore del testo, resta chiaro

            ticking = false;
        }

        function onScroll() {
            if (!ticking) {
                requestAnimationFrame(updateColors);
                ticking = true;
            }
        }

        window.addEventListener('scroll', onScroll, { passive: true });
        updateColors();

        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    return (
        <div ref={filmSectionRef} className="film-wrap s-warm">
            <div className="film-media">
                <div className="film-single-img">
                    {image ? (
                        <Image
                            src={urlFor(image).width(800).quality(85).auto('format').url()}
                            alt={alt || 'Film photography by Alex Cinisi'}
                            width={600}
                            height={900}
                            style={{ objectFit: 'contain', width: '100%', height: 'auto' }}
                        />
                    ) : (
                        <div className="film-img-ph" />
                    )}
                </div>
            </div>
            <RevealOnScroll className="film-copy">
                <div className="f-label" style={{ marginBottom: '22px' }}>Film &amp; Digital</div>
                <h2 className="h2" style={{ color: 'var(--off-white)', marginBottom: '22px' }}>35mm Film for<br /><em>the Quiet Moments</em></h2>
                <p>Digital holds the whole day, in true colour and fine detail. Film slows the pace: a Canon AE-1 Program, 35mm, Kodak Portra 400. The grain is soft, the skin tones are warm, and the light looks the way you remember it.</p>
                <p>I reach for it in the quiet moments: a glance before the ceremony, late sun on a dress. Side by side, film and digital tell the same day at two different speeds.</p>
                <Button kind="outline" href="#invest" style={{ marginTop: '22px' }}>See Investment Details</Button>
            </RevealOnScroll>
        </div>
    );
}
