import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    poweredByHeader: false,
    images: {
        // Ridimensiona la pipeline di Sanity, non Vercel: vedi src/lib/sanity/image-loader.ts
        loader: 'custom',
        loaderFile: './src/lib/sanity/image-loader.ts',
        // Nessuna foto passa da /_next/image. Da Next 16 Vercel lo tiene acceso anche con un
        // loader nostro, e un robot può consumare le 5.000 trasformazioni al mese del piano
        // gratuito (successo il 23/11): i due elenchi vuoti gli fanno rifiutare tutto.
        remotePatterns: [],
        localPatterns: [],
        qualities: [75, 85, 90],
    },
    experimental: {
        optimizePackageImports: ['@sanity/client', '@sanity/image-url', 'next-sanity', 'resend'],
    },
    async redirects() {
        return [
            // Ads redirects — preserve old WordPress URLs
            {
              source: '/luxury-destination-wedding-photography-in-sicily',
              destination: '/',
              permanent: true,
            },
            {
              source: '/proposal-in-sicily',
              destination: '/proposal-photography-sicily',
              permanent: true,
            },
            // WordPress stories → journal
            { source: '/villa-igiea-wedding-a-luxury-love-story', destination: '/journal/villa-igiea-wedding', permanent: true },
            { source: '/sea-club-terrasini-wedding-a-timeless-pastel-sunset-celebration', destination: '/journal/sea-club-terrasini-wedding', permanent: true },
            // Indirizzi mai esistiti, ma visitati (Vercel Analytics, dicembre 2026)
            { source: '/portfolio', destination: '/journal', permanent: true },
            { source: '/proposal', destination: '/proposal-photography-sicily', permanent: true },
            { source: '/villa-igiea-wedding', destination: '/journal/villa-igiea-wedding', permanent: true },
            { source: '/proposal-in-sicily-kevin-and-safia', destination: '/journal/proposal-sicily-kevin-safia', permanent: true },
            { source: '/engagement-session-at-villa-igiea', destination: '/journal/engagement-villa-igiea', permanent: true },
            { source: '/discover-the-wedding-at-villa-alliata-cardillo', destination: '/journal/villa-alliata-cardillo-wedding', permanent: true },
            { source: '/explore-the-enchanting-wedding-journey-of-gaetano-e-kim', destination: '/journal/gaetano-kim-wedding', permanent: true },
            { source: '/the-winter-wedding-of-annamaria-fabrizio', destination: '/journal/annamaria-fabrizio-winter-wedding', permanent: true },
            {
              source: '/marta-e-roberto',
              destination: '/journal/marta-roberto-wedding',
              permanent: true
            },
            // Secondo giro di vecchi indirizzi WordPress, dallo storico di Search Console
            { source: '/marta-roberto', destination: '/journal/marta-roberto-wedding', permanent: true },
            { source: '/annamaria-fabrizio', destination: '/journal/annamaria-fabrizio-winter-wedding', permanent: true },
            { source: '/gaetano-kim', destination: '/journal/gaetano-kim-wedding', permanent: true },
            { source: '/giorgio-alessia', destination: '/journal/villa-alliata-cardillo-wedding', permanent: true },
            // WordPress locale prefixes → homepage
            { source: '/it', destination: '/', permanent: true },
            // Tranne /it/privacy, che è una pagina vera
            { source: '/it/:path((?!privacy$).*)', destination: '/:path', permanent: true },
            { source: '/en', destination: '/', permanent: true },
            { source: '/en/:path*', destination: '/:path*', permanent: true },
            // WordPress category pages → journal
            { source: '/category/:slug*', destination: '/journal', permanent: true },
            // WordPress privacy & legal pages
            { source: '/privacypolicyfull', destination: '/privacy', permanent: true },
            { source: '/privacy-policy', destination: '/privacy', permanent: true },
            { source: '/policies/Privacy_Policy_Alex_Cinisi_Photography.pdf', destination: '/privacy', permanent: true },
            // WordPress FAQ → contact
            { source: '/faq', destination: '/contact', permanent: true },
            // WordPress pages → new structure
            { source: '/stories-2', destination: '/journal', permanent: true },
            { source: '/stories', destination: '/journal', permanent: true },
            { source: '/storie', destination: '/journal', permanent: true },
            { source: '/locations/castello-monaci-wedding-photographer', destination: '/locations/castell-monaci-wedding-photographer', permanent: true },
            { source: '/blog', destination: '/journal', permanent: true },
            // Catch-all: any /stories/slug or /blog/slug → /journal/slug
            { source: '/stories/:slug', destination: '/journal/:slug', permanent: true },
            { source: '/blog/:slug', destination: '/journal/:slug', permanent: true },
            // WordPress location pages → new routes (same slugs, different path)
            { source: '/villa-igiea-wedding-photographer', destination: '/locations/villa-igiea-wedding-photographer', permanent: true },
            { source: '/wedding-photographer-palermo', destination: '/locations', permanent: true }, // TEMP: retarget a hub finché la location page non esiste in Sanity
            { source: '/wedding-photographer-taormina', destination: '/locations', permanent: true }, // TEMP: retarget a hub finché la location page non esiste in Sanity
            { source: '/tonnara-di-scopello-wedding', destination: '/locations/tonnara-di-scopello-wedding', permanent: true },
            { source: '/wedding-photographer-noto', destination: '/locations', permanent: true }, // TEMP: retarget a hub finché la location page non esiste in Sanity

            // Vanity URL campagna guida — temporanei di proposito (permanent: false)
            { source: '/guide', destination: '/sicily-wedding-guide', permanent: false },
            { source: '/guide-pdf', destination: '/downloads/The-Sicily-Wedding-Guide-Alex-Cinisi.pdf', permanent: false },
            { source: '/call', destination: 'https://cal.com/alexcinisi/wedding-consultation', permanent: false },
        ];
    },
};

export default nextConfig;
