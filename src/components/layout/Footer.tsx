import Link from 'next/link';
import Image from 'next/image';
import CookiePrefsButton from '@/components/CookiePrefsButton';
import { copyrightLine } from '@/lib/copyright';
import type { SiteLogoQueryResult } from '@/lib/sanity/types.generated';

interface FooterProps {
    logo?: NonNullable<SiteLogoQueryResult>['siteLogo'];
    logoFooter?: NonNullable<SiteLogoQueryResult>['siteLogoFooter'];
}

export default function Footer({ logo, logoFooter }: FooterProps) {
    const displayLogo = logoFooter || logo;

    return (
        <footer>
            <Link href="/" className="footer-logo">
                {displayLogo?.asset?.url ? (
                    <Image
                        src={displayLogo.asset.url}
                        alt="Alex Cinisi Photography"
                        width={160}
                        height={32}
                    />
                ) : (
                    "Alex Cinisi Photography"
                )}
            </Link>
            <p className="footer-copy">{copyrightLine()}</p>
            <div className="footer-links">
                <Link href="/journal">Journal</Link>
                <Link href="/locations">Locations</Link>
                <Link href="/getting-married-in-sicily">Getting Married in Sicily</Link>
                <Link href="/proposal-photography-sicily">Proposals</Link>
                <Link href="/about">About</Link>
                <Link href="/contact">Contact</Link>
                <a href="https://www.instagram.com/alexcinisi" target="_blank" rel="noopener noreferrer">Instagram</a>
                <Link href="/privacy">Privacy</Link>
                <Link href="/cookie-policy">Cookies</Link>
                <CookiePrefsButton />
            </div>
        </footer>
    );

}
