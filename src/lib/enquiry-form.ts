// Le pagine che hanno già il modulo: chi preme un invito scende lì, senza
// cambiare pagina. Nelle location così resta scritta la venue.
export const PROPOSAL_PATH = '/proposal-photography-sicily';

/** La pagina Proposal e quelle dei singoli luoghi, che stanno sotto. */
export const isProposalPath = (pathname: string) =>
    pathname === PROPOSAL_PATH || pathname.startsWith(`${PROPOSAL_PATH}/`);

// Quando Vercel rifà la home dopo una pubblicazione, `usePathname` risponde '/index'. L'href
// scritto lì resta anche nel browser: React non lo corregge.
const isHome = (pathname: string) => pathname === '/' || pathname === '/index';

export const hasEnquiryForm = (pathname: string) =>
    isHome(pathname) || pathname === '/contact' || isProposalPath(pathname) || /^\/locations\/[^/]+$/.test(pathname);

export const enquiryHref = (pathname: string) => (hasEnquiryForm(pathname) ? '#enquiry-form' : '/contact');
