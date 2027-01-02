'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useState, useEffect, useRef } from 'react';
import { STUDIO_EMAIL } from '@/lib/studio';
import type { SiteLogoQueryResult } from '@/lib/sanity/types.generated';
import BarBack from '@/components/ui/BarBack';
import Button from '@/components/ui/Button';

interface NavProps {
    logo?: NonNullable<SiteLogoQueryResult>['siteLogo'];
}

export default function Nav({ logo }: NavProps) {
    const [scrolled, setScrolled] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    const navRef = useRef<HTMLElement>(null);
    const overlayRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        const handleScroll = () => {
            setScrolled(window.scrollY > 60);
        };
        // Ricaricando a metà pagina il menu chiaro finirebbe sul bianco
        handleScroll();
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    const toggleMenu = () => {
        setMenuOpen(!menuOpen);
        document.body.style.overflow = !menuOpen ? 'hidden' : '';
    };

    const closeMenu = () => {
        setMenuOpen(false);
        document.body.style.overflow = '';
    };

    // A menu aperto: Esc lo chiude, e il Tab gira solo tra la barra e le voci del menu.
    useEffect(() => {
        if (!menuOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                closeMenu();
                buttonRef.current?.focus();
                return;
            }
            if (e.key !== 'Tab') return;
            const items = [navRef.current, overlayRef.current]
                .flatMap((el) => Array.from(el?.querySelectorAll<HTMLElement>('a[href], button') ?? []))
                .filter((el) => el.getClientRects().length > 0);
            const first = items[0];
            const last = items[items.length - 1];
            const current = document.activeElement as HTMLElement;
            if (!items.includes(current)) {
                e.preventDefault();
                (e.shiftKey ? last : first)?.focus();
            } else if (e.shiftKey && current === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && current === last) {
                e.preventDefault();
                first.focus();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [menuOpen]);

    return (
        <>
            <nav id="nav" ref={navRef} className={`${scrolled ? 'scrolled' : ''}${menuOpen ? ' menu-open' : ''}`}>
                <BarBack />
                <Link href="/" className="nav-logo">
                    {logo?.asset?.url ? (
                        <Image
                            src={logo.asset.url}
                            alt="Alex Cinisi Photography"
                            width={180}
                            height={40}
                            priority={true}
                        />
                    ) : (
                        "Alex Cinisi Photography"
                    )}
                </Link>
                <div className="nav-right">
                    <Button kind="compact" href="/contact">Reserve Your Date</Button>
                    <button
                        className={`hamburger${menuOpen ? ' active' : ''}`}
                        id="hamburger"
                        ref={buttonRef}
                        type="button"
                        aria-label="Menu"
                        aria-expanded={menuOpen}
                        aria-controls="menuOverlay"
                        onClick={toggleMenu}
                    >
                        <span></span><span></span><span></span>
                    </button>
                </div>
            </nav>

            <div className={`menu-overlay${menuOpen ? ' open' : ''}`} id="menuOverlay" ref={overlayRef}>
                <div className="menu-nav">
                    <ul className="menu-links">
                        <li><Link href="/journal" onClick={closeMenu}>Journal</Link></li>
                        <li><Link href="/locations" onClick={closeMenu}>Locations</Link></li>
                        <li><Link href="/about" onClick={closeMenu}>About</Link></li>
                        <li><Link href="/contact" onClick={closeMenu}>Contact</Link></li>
                    </ul>
                </div>
                <div className="menu-footer">
                    <a href="https://www.instagram.com/alexcinisi" target="_blank" rel="noopener noreferrer">Instagram</a>
                    <a href={`mailto:${STUDIO_EMAIL}`}>Email</a>
                    <Link href="/privacy" onClick={closeMenu}>Privacy</Link>
                </div>
            </div>
        </>
    );
}
