'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

// Le pagine che hanno già il modulo: il pulsante scende lì, senza cambiare
// pagina. Nelle location così resta scritta la venue.
const PROPOSAL = '/proposal-photography-sicily';
const hasForm = (pathname: string) =>
    pathname === '/' || pathname === '/contact' || pathname === PROPOSAL || /^\/locations\/[^/]+$/.test(pathname);

export default function StickyMobileCTA() {
    const pathname = usePathname() || '';
    const formOnPage = hasForm(pathname);
    const [formInView, setFormInView] = useState(false);

    // Davanti al modulo il pulsante non serve, e ne copre i campi.
    useEffect(() => {
        setFormInView(false);
        const form = formOnPage ? document.getElementById('enquiry-form') : null;
        if (!form) return;
        const observer = new IntersectionObserver(([entry]) => setFormInView(entry.isIntersecting));
        observer.observe(form);
        return () => observer.disconnect();
    }, [pathname, formOnPage]);

    if (formInView) return null;

    return (
        <div className="sticky-mob">
            <Link href={formOnPage ? '#enquiry-form' : '/contact'}>
                {pathname === PROPOSAL ? 'Plan Your Proposal' : 'Reserve Your Date'}
            </Link>
        </div>
    );
}
