// L'indirizzo della pagina di ogni documento: lo usano l'editor, per aprirla, e la Mappa.

/** Pagine con un documento solo. Il sito le legge con `*[_type == "..."][0]`. */
export const PAGES: Record<string, string> = {
    homePage: '/',
    aboutPage: '/about',
    contactPage: '/contact',
    proposalPage: '/proposal-photography-sicily',
    guidePage: '/getting-married-in-sicily',
    guideLandingPage: '/sicily-wedding-guide',
    adsLuxuryPage: '/ads/luxury-destination-wedding-sicily',
    adsProposalPage: '/ads/proposal-sicily',
}

/**
 * Tipi di cui esiste UN documento solo: sono pagine, non collezioni. Il sito li legge con
 * `*[_type == "..."][0]`, quindi un secondo documento non è una copia: è un ballottaggio
 * che il codice risolve a caso.
 */
export const SINGLETON_TYPES = [...Object.keys(PAGES), 'siteSettings']

/** Qui ogni documento ha la sua pagina, sotto questa cartella. */
export const FOLDERS: Record<string, string> = {
    locationPage: '/locations',
    proposalPlacePage: '/proposal-photography-sicily',
    journalPost: '/journal',
}

/** Undefined se il documento non ha una pagina sua, o se non ha ancora lo slug. */
export function pagePath(type: string, slug?: string | null) {
    return PAGES[type] ?? (FOLDERS[type] && slug ? `${FOLDERS[type]}/${slug}` : undefined)
}

/** Il contrario: `/about` è di aboutPage, `/journal` e `/journal/una-storia` di journalPost. */
export function pageType(path: string) {
    return (
        Object.keys(PAGES).find((type) => PAGES[type] === path) ??
        Object.keys(FOLDERS).find((type) => `${path}/`.startsWith(`${FOLDERS[type]}/`))
    )
}
