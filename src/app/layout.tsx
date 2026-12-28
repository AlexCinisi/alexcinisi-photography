import type { Metadata } from "next";
import { Red_Hat_Display, Bodoni_Moda, Jost } from "next/font/google";
import "./globals.css";
import LayoutShell from "@/components/layout/LayoutShell";
import OutsideStudio from "@/components/layout/OutsideStudio";
import { GoogleTagManager } from '@next/third-parties/google'
import CookieConsent from '@/components/CookieConsent'
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';


const redhat = Red_Hat_Display({
    variable: "--font-redhat",
    subsets: ["latin"],
    weight: ["300", "400", "500", "700"],
    style: ["normal", "italic"],
    display: "swap",
});

const bodoniModa = Bodoni_Moda({
    variable: "--font-bodoni",
    subsets: ["latin"],
    weight: ["400"],
    style: ["normal", "italic"],
    display: "swap",
});

const jost = Jost({
    variable: "--font-jost",
    subsets: ["latin"],
    weight: ["200", "300", "400"],
    display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
    const data = await sanityClient.fetch(siteLogoQuery).catch(() => null);
    const faviconUrl = data?.favicon?.asset?.url;

    return {
        metadataBase: new URL('https://alexcinisiphotography.com'),
        title: {
            default: 'Alex Cinisi Photography | Luxury Wedding Photographer in Sicily',
            template: '%s | Alex Cinisi Photography',
        },
        description:
            "Luxury destination wedding photographer based in Sicily. Editorial film & digital photography for refined couples worldwide.",
        icons: {
            icon: !faviconUrl
                ? '/favicon.ico'
                : faviconUrl.endsWith('.svg')
                    ? [{ url: faviconUrl, sizes: 'any', type: 'image/svg+xml' }]
                    : [
                        { url: faviconUrl, sizes: '32x32', type: 'image/png' },
                        { url: faviconUrl, sizes: '16x16', type: 'image/png' },
                    ],
            apple: data?.appleTouchIcon?.asset?.url || faviconUrl || '/apple-icon.png',
        },
        openGraph: {
            title: "Alex Cinisi Photography — Luxury Wedding Photographer in Sicily",
            description:
                "Timeless editorial wedding photography for destination weddings in Sicily & Italy. For couples who believe their love story deserves artistry.",
            type: "website",
            images: [
                {
                    url: "https://alexcinisiphotography.com/og-default.jpg",
                },
            ],
            locale: "en_US",
            siteName: "Alex Cinisi Photography",
        },
        twitter: {
            card: "summary_large_image",
            title: "Alex Cinisi Photography — Luxury Wedding Photographer Sicily",
            description:
                "Editorial destination wedding photography in Sicily. 50+ weddings photographed since 2019.",
        },
    };
}



import { client as sanityClient } from "@/lib/sanity/client";
import { siteLogoQuery } from "@/lib/sanity/queries";

// ISR: rigenera la pagina ogni ora per riflettere i contenuti Sanity (per il logo)
export const revalidate = 3600;

export default async function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    const layoutData = await sanityClient.fetch(siteLogoQuery).catch(() => null);
    const siteLogo = layoutData?.siteLogo;
    const siteLogoFooter = layoutData?.siteLogoFooter;

    return (
        // data-scroll-behavior: da Next 16 serve questo per saltare in cima al cambio pagina,
        // altrimenti lo `scroll-behavior: smooth` di globals.css fa scorrere tutta la pagina.
        <html lang="en" data-scroll-behavior="smooth">
            <body
                className={`${jost.variable} ${redhat.variable} ${bodoniModa.variable}`}
                style={{ fontFamily: "var(--font-jost), sans-serif" }}
            >

                <LayoutShell logo={siteLogo} logoFooter={siteLogoFooter}>
                    {children}
                </LayoutShell>
                <OutsideStudio>
                    {/* Prima di GoogleTagManager: imposta il consenso negato */}
                    <CookieConsent />
                    <Analytics />
                    <SpeedInsights />
                    {process.env.NEXT_PUBLIC_GTM_ID && process.env.NEXT_PUBLIC_VERCEL_ENV === 'production' && (
                        <GoogleTagManager gtmId={process.env.NEXT_PUBLIC_GTM_ID} />
                    )}
                </OutsideStudio>
            </body>
        </html>
    );
}
