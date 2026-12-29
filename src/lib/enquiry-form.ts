// Le pagine che hanno già il modulo: chi preme un invito scende lì, senza
// cambiare pagina. Nelle location così resta scritta la venue.
export const PROPOSAL_PATH = '/proposal-photography-sicily';

export const hasEnquiryForm = (pathname: string) =>
    pathname === '/' || pathname === '/contact' || pathname === PROPOSAL_PATH || /^\/locations\/[^/]+$/.test(pathname);

export const enquiryHref = (pathname: string) => (hasEnquiryForm(pathname) ? '#enquiry-form' : '/contact');
