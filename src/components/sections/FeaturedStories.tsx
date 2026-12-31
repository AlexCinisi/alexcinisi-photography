"use client";

import { useRef, useEffect } from 'react';
import Image from 'next/image';
import { chase } from '@/lib/color-shift';
import { followScroll } from '@/lib/follow-scroll';
import { hasPhoto, urlFor } from '@/lib/sanity/image';
import type { FeaturedJournalPostsQueryResult } from '@/lib/sanity/types.generated';
import Button from '@/components/ui/Button';
import ColorShift from '@/components/ui/ColorShift';
import RevealOnScroll from '@/components/ui/RevealOnScroll';

interface FeaturedStoriesProps {
  stories: FeaturedJournalPostsQueryResult;
}

/* Fallback gradients for cards without images */
const GRADIENTS = [
  'linear-gradient(155deg, #EDE9E3, #E2DDD6, #D8D2C9)',
  'linear-gradient(148deg, #E8E4DE, #DDD8D1, #D2CCC4)',
  'linear-gradient(162deg, #F0ECE6, #E5E0D9, #DAD4CC)',
];

/** Sul telefono la foto entra ingrandita e si apre mentre sale */
const ZOOM = 0.35;

function getBadge(story: FeaturedJournalPostsQueryResult[number]): string {
  if (story.tags && story.tags.length > 0) return story.tags[0];
  return 'Wedding';
}

export default function FeaturedStories({ stories }: FeaturedStoriesProps) {
    const hScrollSectionRef = useRef<HTMLDivElement>(null);
    const hScrollStickyRef = useRef<HTMLDivElement>(null);
    const hScrollFrameRef = useRef<HTMLDivElement>(null);

    // Horizontal scroll mechanism
    useEffect(() => {
        // Only enable h-scroll on desktop
        if (window.innerWidth <= 960) return;

        const section = hScrollSectionRef.current;
        const sticky = hScrollStickyRef.current;
        const frame = hScrollFrameRef.current;
        if (!section || !sticky || !frame) return;

        let ticking = false;

        function updateScroll() {
            // Non offsetTop: partirebbe da ColorShift, non dalla pagina
            const sectionTop = section!.getBoundingClientRect().top + window.scrollY;
            const sectionHeight = section!.offsetHeight;
            const viewportHeight = window.innerHeight;
            const scrollDistance = sectionHeight - viewportHeight;

            if (scrollDistance <= 0) {
                ticking = false;
                return;
            }

            // Calculate how far we've scrolled through the section
            const scrolled = window.scrollY - sectionTop;
            const rawProgress = scrolled / scrollDistance;
            const progress = Math.max(0, Math.min(1, rawProgress));

            // Apply horizontal translation
            const totalWidth = frame!.scrollWidth;
            const translateX = progress * (totalWidth - window.innerWidth);
            frame!.style.transform = `translate3d(-${translateX}px, 0, 0)`;

            ticking = false;
        }

        function onScroll() {
            if (!ticking) {
                requestAnimationFrame(updateScroll);
                ticking = true;
            }
        }

        // Tastiera: porta la pagina alla posizione della scheda che riceve il focus.
        // Solo :focus-visible: un clic del mouse a metà fra due schede non deve spostare la pagina.
        function onFocusIn(e: FocusEvent) {
            const target = e.target as HTMLElement;
            if (!target.matches(':focus-visible')) return;

            const cards = Array.from(frame!.children);
            const index = cards.findIndex(card => card.contains(target));
            if (index < 0) return;

            const scrollDistance = section!.offsetHeight - window.innerHeight;
            const progress = cards.length > 1 ? index / (cards.length - 1) : 0;
            const sectionTop = section!.getBoundingClientRect().top + window.scrollY;
            window.scrollTo({ top: sectionTop + progress * scrollDistance, behavior: 'instant' });
            updateScroll();
        }

        window.addEventListener('scroll', onScroll, { passive: true });
        frame.addEventListener('focusin', onFocusIn);
        updateScroll(); // initial position

        return () => {
            window.removeEventListener('scroll', onScroll);
            frame.removeEventListener('focusin', onFocusIn);
        };
    }, []);

    // Sul telefono la foto si apre mentre sale, seguendo il dito
    useEffect(() => {
        const frame = hScrollFrameRef.current;
        if (!frame || window.innerWidth > 960) return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        const photos = Array.from(frame.querySelectorAll<HTMLElement>('.story-card-h-img')).flatMap((box) => {
            const photo = box.querySelector<HTMLElement>('img, .story-card-img-ph');
            return photo ? [{ box, photo, scale: 0 }] : [];
        });

        return followScroll((seconds) => {
            const height = window.innerHeight;
            let moving = false;
            for (const item of photos) {
                const { top, bottom } = item.box.getBoundingClientRect();
                if (top > height * 1.3 || bottom < 0) continue;
                const left = 1 - Math.max(0, Math.min(1, (height - top) / (height * 0.9)));
                const target = 1 + ZOOM * left * left;
                const scale = item.scale ? chase(item.scale, target, seconds) : target;
                if (scale !== target) moving = true;
                if (scale === item.scale) continue;
                item.scale = scale;
                item.photo.style.transform = `scale(${scale.toFixed(4)})`;
            }
            return moving;
        });
    }, []);

    // Non mostrare la sezione se non ci sono stories da Sanity
    if (!stories || stories.length === 0) return null;

    return (
        <ColorShift to="dark">
            <section className="stories-intro-section s-pearl pad-lg">
                <RevealOnScroll>
                    <div className="f-label">Real Weddings</div>
                    <h2 className="h2-lg">
                        Sicily Weddings &amp;&nbsp;Proposals,<br />
                        <em>Told in Full</em>
                    </h2>
                    <div className="stories-intro-bottom">
                        <div className="stories-intro-description">
                            <p>The way he looked at you<br />before anyone else noticed.</p>
                            <p>A detail you chose with care.<br />A moment you almost missed.</p>
                            <p>Preserved with the intention<br />it deserves.</p>
                        </div>
                    </div>
                    <Button kind="text" href="/journal" className="stories-intro-cta-link">See All Stories</Button>
                </RevealOnScroll>
            </section>
            <div
                className="stories-hscroll-section"
                ref={hScrollSectionRef}
                style={{ height: `${stories.length * 100}vh` }}
            >
                <div className="stories-hscroll-sticky" ref={hScrollStickyRef}>
                    <div
                        className="stories-hscroll-frame"
                        ref={hScrollFrameRef}
                        style={{ width: `${stories.length * 100}vw` }}
                    >
                        {stories.map((story, i) => {
                            const image = hasPhoto(story.portfolioImage) ? story.portfolioImage : story.heroImage;
                            const slug = story.slug?.current || '';
                            return (
                                <div key={story._id || i} className="story-card-h">
                                    <div className="story-card-h-img">
                                        {hasPhoto(image) ? (
                                            <Image
                                                src={urlFor(image).width(1200).quality(90).auto('format').url()}
                                                alt={image.alt || `${story.coupleName} wedding`}
                                                fill
                                                sizes="100vw"
                                                style={{ objectFit: 'cover' }}
                                            />
                                        ) : (
                                            <div
                                                className="story-card-img-ph"
                                                style={{ background: GRADIENTS[i % GRADIENTS.length] }}
                                            />
                                        )}
                                    </div>
                                    <div className="story-card-h-copy">
                                        <span className="story-card-badge">{getBadge(story)}</span>
                                        <h3 className="story-card-couple">{story.coupleName}</h3>
                                        <span className="story-card-venue">{story.location}</span>
                                        <Button
                                            kind="text"
                                            href={`/journal/${slug}`}
                                            className="story-card-cta"
                                            aria-label={`Explore this story: ${story.coupleName}`}
                                        >
                                            Explore This Story &rarr;
                                        </Button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </ColorShift>
    );
}
