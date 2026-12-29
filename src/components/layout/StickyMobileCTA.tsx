'use client';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { enquiryHref, hasEnquiryForm, PROPOSAL_PATH } from '@/lib/enquiry-form';
import Button from '@/components/ui/Button';

export default function StickyMobileCTA() {
    const pathname = usePathname() || '';
    const formOnPage = hasEnquiryForm(pathname);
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
            <Button href={enquiryHref(pathname)}>
                {pathname === PROPOSAL_PATH ? 'Plan Your Proposal' : 'Reserve Your Date'}
            </Button>
        </div>
    );
}
