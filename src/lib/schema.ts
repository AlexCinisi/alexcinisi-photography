// I dati per Google che si ripetono da una pagina all'altra. Nella pagina li mette <JsonLd>.

const SITE = 'https://alexcinisiphotography.com';

export const AUTHOR = {
    '@type': 'Person',
    '@id': `${SITE}/#alex`,
    name: 'Alex Cinisi',
    url: `${SITE}/about`,
};

/** Il percorso della pagina, senza la Home: `breadcrumbList(['About', '/about'])`. */
export function breadcrumbList(...steps: [name: string, path: string][]) {
    return {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [['Home', ''], ...steps].map(([name, path], i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name,
            item: SITE + path,
        })),
    };
}

/** Una domanda senza testo o senza risposta resta fuori: per Google è un errore. */
export function faqPage(faqs: { question?: string; answer?: string }[]) {
    return {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqs.filter(({ question, answer }) => question && answer).map(({ question, answer }) => ({
            '@type': 'Question',
            name: question,
            acceptedAnswer: { '@type': 'Answer', text: answer },
        })),
    };
}
