"use client";

import React, { useRef, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { urlFor } from '@/lib/sanity/image';
import RevealOnScroll from '@/components/ui/RevealOnScroll';

/* Types for Sanity journal post data */
interface SanityStory {
  _id: string;
  title: string;
  slug: { current: string };
  coupleName: string;
  location: string;
  tags?: string[];
  heroImage?: any;
  portfolioImage?: any;
}

interface FeaturedStoriesProps {
  stories?: SanityStory[] | null;
}

/* Fallback gradients for cards without images */
const GRADIENTS = [
  'linear-gradient(155deg, #EDE9E3, #E2DDD6, #D8D2C9)',
  'linear-gradient(148deg, #E8E4DE, #DDD8D1, #D2CCC4)',
  'linear-gradient(162deg, #F0ECE6, #E5E0D9, #DAD4CC)',
];

function getBadge(story: SanityStory): string {
  if (story.tags && story.tags.length > 0) return story.tags[0];
  return 'Wedding';
}

export default function FeaturedStories({ stories }: FeaturedStoriesProps) {
    const introSectionRef = useRef<HTMLElement>(null);
    const hScrollSectionRef = useRef<HTMLDivElement>(null);
    const hScrollStickyRef = useRef<HTMLDivElement>(null);
    const hScrollFrameRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const section = introSectionRef.current;
        if (!section) return;

        // Color endpoints for background
        const BG_FROM = { r: 245, g: 243, b: 239 }; // pearl
        const BG_TO = { r: 10, g: 10, b: 9 }; // warm-black

        // Color endpoints for text
        const TEXT_FROM = { r: 30, g: 29, b: 27 };     // ink (dark text)
        const TEXT_TO = { r: 230, g: 228, b: 224 };   // off-white (light text)

        // Color endpoints for label/subtitle text
        const LABEL_FROM = { r: 122, g: 118, b: 114 };  // mid
        const LABEL_TO = { r: 180, g: 178, b: 174 };  // lighter mid

        let ticking = false;

        function lerp(from: number, to: number, t: number) {
            return Math.round(from + (to - from) * t);
        }

        function easeInOutCubic(t: number) {
            return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        }

        function updateColors() {
            const rect = section!.getBoundingClientRect();
            const vh = window.innerHeight;

            // Transition starts when the section is 60% into the viewport from the bottom
            // and completes when the section top reaches 20% from the top
            // Transition starts when section top passes viewport top (rect.top ≤ 0)
            // Completes when 70% of the section has scrolled past the viewport top
            const scrolledPast = Math.max(0, -rect.top);
            const transitionDistance = rect.height * 0.7;
            const rawProgress = scrolledPast / transitionDistance;
            const clampedProgress = Math.max(0, Math.min(1, rawProgress));
            const progress = easeInOutCubic(clampedProgress);

            // Background
            const r = lerp(BG_FROM.r, BG_TO.r, progress);
            const g = lerp(BG_FROM.g, BG_TO.g, progress);
            const b = lerp(BG_FROM.b, BG_TO.b, progress);
            section!.style.backgroundColor = `rgb(${r}, ${g}, ${b})`;

            // Sync the sticky container background with the intro transition
            const sticky = hScrollStickyRef.current;
            if (sticky) {
                sticky.style.backgroundColor = `rgb(${r}, ${g}, ${b})`;
            }

            // CTA changes color to stay visible
            const cta = section!.querySelector('.stories-intro-cta-link');
            if (cta) {
                const tr = lerp(TEXT_FROM.r, TEXT_TO.r, progress);
                const tg = lerp(TEXT_FROM.g, TEXT_TO.g, progress);
                const tb = lerp(TEXT_FROM.b, TEXT_TO.b, progress);
                (cta as HTMLElement).style.color = `rgb(${tr}, ${tg}, ${tb})`;
                (cta as HTMLElement).style.borderBottomColor = `rgba(${tr}, ${tg}, ${tb}, 0.4)`;
            }

            ticking = false;
        }

        function onScroll() {
            if (!ticking) {
                requestAnimationFrame(updateColors);
                ticking = true;
            }
        }

        window.addEventListener("scroll", onScroll, { passive: true });
        updateColors(); // initial state

        return () => window.removeEventListener("scroll", onScroll);
    }, []);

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
            const sectionRect = section!.getBoundingClientRect();
            const sectionTop = section!.offsetTop;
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
            window.scrollTo({ top: section!.offsetTop + progress * scrollDistance, behavior: 'instant' });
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

    // Zoom-out effect on mobile story cards (IntersectionObserver)
    useEffect(() => {
        if (typeof window === 'undefined' || window.innerWidth > 960) return;

        const containers = document.querySelectorAll('.story-card-h-img');
        if (containers.length === 0) return;

        // Target the child element (img or placeholder div) inside each container
        containers.forEach(container => {
            const child = container.querySelector('img, .story-card-img-ph') as HTMLElement;
            if (child) child.style.transform = 'scale(1.08)';
        });

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach(entry => {
                    const child = entry.target.querySelector('img, .story-card-img-ph') as HTMLElement;
                    if (!child) return;
                    if (entry.isIntersecting) {
                        child.style.transform = 'scale(1)';
                    } else {
                        child.style.transform = 'scale(1.08)';
                    }
                });
            },
            {
                threshold: 0.3,
            }
        );

        containers.forEach(container => observer.observe(container));

        return () => observer.disconnect();
    }, []);

    // Non mostrare la sezione se non ci sono stories da Sanity
    if (!stories || stories.length === 0) return null;

    return (
        <>
            <section ref={introSectionRef} className="stories-intro-section s-pearl pad-lg">
                <RevealOnScroll>
                    <div className="f-label">Real Weddings</div>
                    <h2 className="h2-lg">
                        Every Wedding Story Is<br />
                        <em>Unique</em>
                    </h2>
                    <div className="stories-intro-bottom">
                        <div className="stories-intro-description">
                            <p>The way he looked at you<br />before anyone else noticed.</p>
                            <p>A detail you chose with care.<br />A moment you almost missed.</p>
                            <p>Preserved with the intention<br />it deserves.</p>
                        </div>
                    </div>
                    <Link href="/journal" className="stories-intro-cta-link">See All Stories</Link>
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
                            const image = story.portfolioImage || story.heroImage;
                            const slug = story.slug?.current || '';
                            return (
                                <div key={story._id || i} className="story-card-h">
                                    <div className="story-card-h-img">
                                        {image ? (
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
                                        <Link
                                            href={`/journal/${slug}`}
                                            className="story-card-cta"
                                            aria-label={`Explore this story: ${story.coupleName}`}
                                        >
                                            Explore This Story &rarr;
                                        </Link>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </>
    );
}
