'use client';

import { useState, FormEvent, useRef, useEffect } from 'react';
import Turnstile, { type BoundTurnstileObject } from 'react-turnstile';
import RevealOnScroll from '@/components/ui/RevealOnScroll';

import Image from 'next/image';
import { urlFor } from '@/lib/sanity/image';

const HOW_FOUND_OPTIONS = [
    'Google',
    'Instagram',
    'A friend or family member',
    'Wedding planner or venue',
    'ChatGPT or another AI assistant',
    'Wedding directory',
    'Other',
];

interface ContactFormProps {
    variant?: 'compact' | 'full' | 'proposal'; // DEFAULT: 'compact'
    datePlaceholder?: string;         // esempio di data: l'anno lo calcola la pagina, non questo file
    venueHidden?: boolean;            // true nelle location pages
    venueValue?: string;              // pre-filled venue name
    ctaText?: string;                 // testo bottone submit
    sidebarImage?: any;               // Sanity image object (solo nella contact page)
    sidebarTestimonial?: {            // Testimonial nel sidebar (solo dove serve)
        quote: string;
        author: string;
        location: string;
        country: string;
    };
}

export default function ContactForm({
    variant = 'compact',
    // Il ripiego è senza anno di proposito: questo è un componente client e
    // non può calcolare l'anno di stagione senza rischiare un mismatch di
    // idratazione. Meglio nessun anno che un anno scaduto.
    datePlaceholder = "June 14 · or 'TBD'",
    venueHidden = false,
    venueValue = "",
    ctaText,
    sidebarImage,
    sidebarTestimonial,
}: ContactFormProps) {
    const [formData, setFormData] = useState({
        name: '',
        partnerName: '',
        email: '',
        phone: '',
        instagram: '',
        partnerInstagram: '',
        planner: '',
        weddingDate: '',
        location: venueValue,
        guestCount: '',         // non usato, ma mantenuto per backward compat API
        howFound: '',
        budget: '',             // non usato
        vision: '',
        privacyConsent: false
    });

    const [trackingData, setTrackingData] = useState({
        pageUrl: '',
        referrer: '',
        formStartTime: 0
    });

    useEffect(() => {
        // Lo schema accetta al massimo 500 caratteri: oltre, la richiesta verrebbe rifiutata.
        setTrackingData({
            pageUrl: window.location.href.slice(0, 500),
            referrer: (document.referrer || 'Direct').slice(0, 500),
            formStartTime: Date.now()
        });
    }, []);

    // Security: honeypot (anti-spam) + Turnstile token (anti-bot)
    const [honeypot, setHoneypot] = useState('');
    const [turnstileToken, setTurnstileToken] = useState('');
    const turnstileWidget = useRef<BoundTurnstileObject | null>(null);
    const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
    const [errorMessage, setErrorMessage] = useState('');
    const [formErrors, setFormErrors] = useState<Record<string, string>>({});

    // Refs for scrolling to errors
    const formRef = useRef<HTMLFormElement>(null);

    // Turnstile pesa oltre 1 MB: si carica quando il modulo è a una schermata di
    // distanza, o al primo focus. Una volta montato resta montato.
    const [turnstileNeeded, setTurnstileNeeded] = useState(false);
    useEffect(() => {
        const form = formRef.current;
        if (!form) return;
        const observer = new IntersectionObserver((entries) => {
            if (!entries.some((entry) => entry.isIntersecting)) return;
            setTurnstileNeeded(true);
            observer.disconnect();
        }, { rootMargin: '100% 0px' });
        observer.observe(form);
        return () => observer.disconnect();
    }, []);

    // Dopo l'invio il modulo sparisce e la pagina si accorcia: senza questo chi ha
    // inviato resta più in basso del ringraziamento e vede uno spazio vuoto.
    const successRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (status !== 'success') return;
        successRef.current?.focus({ preventScroll: true });
        successRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, [status]);

    // Derivare tutto dalla variant
    const isCompact = variant === 'compact';
    const isFull = variant === 'full';
    // Chi vuole fare una proposta scrive da solo e non ha una data di matrimonio.
    const isProposal = variant === 'proposal';

    const showGroupLabels = isFull;
    const showDualInstagram = isFull;
    const showPlanner = isFull;

    const defaultCtaText = isProposal
        ? 'Plan Your Proposal →'
        : isCompact
            ? 'Tell Me About Your Wedding →'
            : 'Request Your Bespoke Proposal →';

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        // Clear error when user types
        if (formErrors[name]) {
            setFormErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors[name];
                return newErrors;
            });
        }
    };

    // Special handler for privacy consent since it has a specific name
    const handlePrivacyChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const checked = e.target.checked;
        setFormData(prev => ({ ...prev, privacyConsent: checked }));
        if (checked && formErrors.privacyConsent) {
            setFormErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors.privacyConsent;
                return newErrors;
            });
        }
    };

    const validateForm = (data = formData) => {
        const errors: Record<string, string> = {};

        if (!data.name.trim()) errors.name = "This field is required";
        if (!isProposal && !data.partnerName.trim()) errors.partnerName = "This field is required";
        if (!data.email.trim()) errors.email = "This field is required";
        else if (!/\S+@\S+\.\S+/.test(data.email)) errors.email = "Please enter a valid email";

        if (!data.weddingDate.trim()) errors.weddingDate = "This field is required";

        if (!venueHidden && !data.location.trim()) errors.location = "This field is required";

        if (!data.vision.trim()) errors.vision = "This field is required";

        if (!data.privacyConsent) errors.privacyConsent = "You must accept the Privacy Policy to continue";

        return errors;
    };

    // Errore quando si lascia il campo, come in GuideForm. Se lo si lascia con un
    // clic, l'errore aspetta che il clic finisca: comparendo prima sposterebbe in
    // basso ciò che sta sotto, e il clic mancherebbe il bersaglio. Col mouse si
    // aspetta il pointerup; col dito è già passato, e basta setTimeout.
    const latestData = useRef(formData);
    useEffect(() => { latestData.current = formData; }, [formData]);
    const pressing = useRef(false);
    const afterPress = useRef<(() => void)[]>([]);

    const handleBlur = (field: string) => {
        const show = () => setTimeout(() => {
            setFormErrors(prev => ({ ...prev, [field]: validateForm(latestData.current)[field] || '' }));
        });
        if (pressing.current) afterPress.current.push(show);
        else show();
    };

    // Se il dito comincia a scorrere la pagina arriva pointercancel, mai pointerup
    const handlePointerDown = () => {
        pressing.current = true;
        const end = () => {
            window.removeEventListener('pointerup', end);
            window.removeEventListener('pointercancel', end);
            pressing.current = false;
            afterPress.current.splice(0).forEach((show) => show());
        };
        window.addEventListener('pointerup', end);
        window.addEventListener('pointercancel', end);
    };

    const fieldId = (field: string) => `contact-form-${field}`;
    const fieldClass = (field: string) => (formErrors[field] ? 'fg fg--error' : 'fg');
    const errorProps = (field: string) => ({
        onBlur: () => handleBlur(field),
        'aria-invalid': formErrors[field] ? true : undefined,
        'aria-describedby': formErrors[field] ? `${fieldId(field)}-error` : undefined,
    });

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();

        // precise validation
        const errors = validateForm();

        if (Object.keys(errors).length > 0) {
            setFormErrors(errors);
            setErrorMessage("Please complete all required fields before submitting");
            setStatus('error'); // Show general error message at top

            // Il primo errore nell'ordine della pagina: prima il fuoco, poi lo scorrimento
            const element = Array.from(formRef.current?.querySelectorAll<HTMLElement>('[name]') ?? [])
                .find((el) => errors[el.getAttribute('name') || '']);
            if (element) {
                element.focus({ preventScroll: true });
                element.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
            return;
        }

        setStatus('submitting');
        setErrorMessage('');
        setFormErrors({});

        try {
            const eventId = 'lead_' + Date.now() + '_' + Math.random().toString(36).slice(2, 11);

            const response = await fetch('/api/contact', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    ...formData,
                    // Senza partner si manda "N/A", come AdsForm: le email lo riconoscono (cleanName).
                    ...(isProposal && {
                        serviceType: 'Proposal',
                        partnerName: formData.partnerName.trim() || 'N/A',
                    }),
                    ...trackingData,
                    timeOnPage: Math.round((Date.now() - trackingData.formStartTime) / 1000),
                    website: honeypot,
                    turnstileToken,
                    eventId,
                }),
            });

            if (!response.ok) {
                throw new Error('Failed to send message');
            }

            // Analytics: push dataLayer event for GTM
            // Triggers Meta Pixel Lead, GA4 form_submit_contact, Google Ads conversion
            if (typeof window !== 'undefined') {
                const formLocation = (() => {
                    const path = window.location.pathname;
                    if (path === '/' || path === '') return 'homepage';
                    if (path.startsWith('/contact')) return 'contact';
                    if (path.startsWith('/locations/')) return 'location';
                    if (path.startsWith('/journal/')) return 'journal';
                    if (path === '/proposal-photography-sicily') return 'proposal';
                    return 'other';
                })();

                (window as any).dataLayer = (window as any).dataLayer || [];
                (window as any).dataLayer.push({
                    event: 'form_submit_success',
                    event_id: eventId,
                    form_name: 'contact_form',
                    form_variant: variant,
                    form_location: formLocation,
                    // Wedding context
                    venue: formData.location || undefined,
                    wedding_date: (!isProposal && formData.weddingDate) || undefined,
                });
            }

            setStatus('success');
            setFormData({
                name: '',
                partnerName: '',
                email: '',
                phone: '',
                instagram: '',
                partnerInstagram: '',
                planner: '',
                weddingDate: '',
                location: venueValue, // Keep venue value if provided via props
                guestCount: '',
                howFound: '',
                budget: '',
                vision: '',
                privacyConsent: false
            });
        } catch (error) {
            console.error(error);
            // Il codice Turnstile vale una volta sola: dopo un errore se ne chiede uno
            // nuovo, altrimenti il secondo tentativo verrebbe respinto. I campi restano.
            setTurnstileToken('');
            turnstileWidget.current?.reset();
            setStatus('error');
            setErrorMessage('Something went wrong. Please try again, or email me directly at info@alexcinisiphotography.com');
        }
    };

    // Funzioni e non componenti: un componente definito qui dentro rinascerebbe a
    // ogni render, e un'etichetta sostituita a metà clic non attiva il suo campo.
    const label = (field: string, text: string, required = false) => (
        <label htmlFor={fieldId(field)}>
            {text}
            {required && <span style={{ marginLeft: '4px' }}>*</span>}
        </label>
    );

    const errorMsg = (field: string) => (
        formErrors[field] ? <p className="fg-error" id={`${fieldId(field)}-error`}>{formErrors[field]}</p> : null
    );

    const successMessage = (
        <div ref={successRef} tabIndex={-1} style={{ padding: '2rem', background: 'var(--off-white)', borderRadius: '0', outline: 'none' }}>
            <h3 className="h2">Thank you.</h3>
            <p style={{ fontSize: '.87rem', color: 'var(--charcoal)', lineHeight: 1.85, marginTop: 12 }}>
                Your message has been received. I&apos;ll reply personally, usually within one working day.
            </p>
            <button onClick={() => setStatus('idle')} className="btn-sub" style={{ marginTop: '1.5rem' }}>
                Send another message
            </button>
        </div>
    );

    const formContent = (
        <form onSubmit={handleSubmit} onPointerDown={handlePointerDown} onFocus={() => setTurnstileNeeded(true)} ref={formRef}>
            {/* ── ABOUT YOU ── */}
            {showGroupLabels && <div className="form-group-label">About you</div>}

            <div className={fieldClass('name')}>
                {label('name', 'First Name', true)}
                <input type="text" id={fieldId('name')} name="name" autoComplete="given-name" placeholder="Your Name" value={formData.name} onChange={handleInputChange} {...errorProps('name')} />
                {errorMsg('name')}
            </div>
            <div className={fieldClass('partnerName')}>
                {label('partnerName', "Partner's Name", !isProposal)}
                <input type="text" id={fieldId('partnerName')} name="partnerName" autoComplete="off" placeholder="Partner's Name" value={formData.partnerName} onChange={handleInputChange} {...errorProps('partnerName')} />
                {errorMsg('partnerName')}
            </div>

            <div className={fieldClass('email')}>
                {label('email', 'Email Address', true)}
                <input type="email" id={fieldId('email')} name="email" autoComplete="email" placeholder="best.email@example.com" value={formData.email} onChange={handleInputChange} {...errorProps('email')} />
                {errorMsg('email')}
            </div>
            <div className="fg">
                {label('phone', 'Phone Number')}
                <input type="tel" id={fieldId('phone')} name="phone" autoComplete="tel" placeholder="+1 (555) 000-0000" value={formData.phone} onChange={handleInputChange} />
            </div>

            {!isFull && (
                <>
                    <div className={fieldClass('weddingDate')}>
                        {label('weddingDate', isProposal ? 'Proposal Date' : 'Wedding Date', true)}
                        <input type="text" id={fieldId('weddingDate')} name="weddingDate" placeholder={isProposal ? "A date, or when you're in Sicily" : datePlaceholder} value={formData.weddingDate} onChange={handleInputChange} {...errorProps('weddingDate')} />
                        {errorMsg('weddingDate')}
                    </div>
                    <div className="fg">
                        {label('instagram', 'Instagram Handle')}
                        <input type="text" id={fieldId('instagram')} name="instagram" placeholder="@yourhandle" value={formData.instagram} onChange={handleInputChange} />
                    </div>
                </>
            )}

            {isFull && (
                <>
                    <div className="fg">
                        {label('instagram', 'Your Instagram')}
                        <input type="text" id={fieldId('instagram')} name="instagram" placeholder="@yourhandle" value={formData.instagram} onChange={handleInputChange} />
                    </div>
                    <div className="fg">
                        {label('partnerInstagram', "Partner's Instagram")}
                        <input type="text" id={fieldId('partnerInstagram')} name="partnerInstagram" placeholder="@partnerhandle" value={formData.partnerInstagram} onChange={handleInputChange} />
                    </div>
                </>
            )}

            {/* ── YOUR WEDDING ── */}
            {showGroupLabels && <div className="form-group-label">Your wedding</div>}

            {/* Venue — sempre visibile. Disabilitato quando pre-compilato */}
            <div className={`${fieldClass('location')} full`} style={{ gridColumn: '1 / -1' }}>
                {label('location', isProposal ? 'Location' : 'Venue / Location', !venueHidden)}
                <input
                    type="text"
                    id={fieldId('location')}
                    name="location"
                    placeholder={isProposal ? "The place you picture, or 'Suggest one'" : "e.g. Tonnara di Scopello, or 'Undecided'"}
                    value={formData.location}
                    onChange={handleInputChange}
                    disabled={venueHidden}
                    style={venueHidden ? {
                        opacity: 0.6,
                        cursor: 'not-allowed',
                        backgroundColor: 'var(--grey-bg, #F3F1EE)',
                    } : undefined}
                    {...errorProps('location')}
                />
                {errorMsg('location')}
            </div>

            {isFull && (
                <>
                    <div className={fieldClass('weddingDate')}>
                        {label('weddingDate', 'Wedding Date', true)}
                        <input type="text" id={fieldId('weddingDate')} name="weddingDate" placeholder={datePlaceholder} value={formData.weddingDate} onChange={handleInputChange} {...errorProps('weddingDate')} />
                        {errorMsg('weddingDate')}
                    </div>
                    <div className="fg">
                        {label('planner', 'Wedding Planner')}
                        <input type="text" id={fieldId('planner')} name="planner" placeholder="Name of your planner, or 'Not yet'" value={formData.planner} onChange={handleInputChange} />
                    </div>
                </>
            )}

            {/* ── YOUR VISION ── */}
            {showGroupLabels && <div className="form-group-label">Your vision</div>}

            <div className={`${fieldClass('vision')} full`} style={{ gridColumn: '1 / -1' }}>
                {label('vision', isProposal ? 'Tell Me Your Idea' : 'Tell Me About Your Story', true)}
                <textarea id={fieldId('vision')} name="vision" placeholder={isProposal ? "How do you imagine the moment? Where are you staying? Is it a surprise?" : "How did you meet? What is the vibe of your day? Be as detailed as you like - I love stories."} value={formData.vision} onChange={handleInputChange} {...errorProps('vision')} />
                {errorMsg('vision')}
            </div>

            <div className="fg full" style={{ gridColumn: '1 / -1' }}>
                {label('howFound', 'How Did You Find Me?')}
                <select id={fieldId('howFound')} name="howFound" value={formData.howFound} onChange={handleInputChange}>
                    <option value="">Choose an option</option>
                    {HOW_FOUND_OPTIONS.map((option) => (
                        <option key={option} value={option}>{option}</option>
                    ))}
                </select>
            </div>

            {/* Honeypot — campo invisibile per catturare bot */}
            <div style={{ position: 'absolute', left: '-9999px', opacity: 0, height: 0, overflow: 'hidden' }} aria-hidden="true">
                <label htmlFor="website">Website</label>
                <input
                    type="text"
                    id="website"
                    name="website"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                />
            </div>

            <div className="priv-row" style={{ display: 'flex', alignItems: 'center', gap: '10px', gridColumn: '1 / -1', marginTop: 12 }}>
                <label style={{
                    position: 'relative',
                    display: 'inline-block',
                    width: '20px',
                    height: '20px',
                    flexShrink: 0,
                    cursor: 'pointer'
                }}>
                    <input
                        type="checkbox"
                        id={fieldId('privacyConsent')}
                        name="privacyConsent"
                        aria-label="I have read the Privacy Policy"
                        checked={formData.privacyConsent}
                        onChange={handlePrivacyChange}
                        {...errorProps('privacyConsent')}
                        style={{
                            opacity: 0,
                            width: 0,
                            height: 0,
                            position: 'absolute'
                        }}
                    />
                    <span style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        height: '20px',
                        width: '20px',
                        backgroundColor: formData.privacyConsent ? 'var(--ink, #1E1D1B)' : 'transparent',
                        border: '1px solid var(--ink, #1E1D1B)',
                        borderRadius: '2px', // Slight radius or 0 depending on design system
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'all 0.2s ease'
                    }}>
                        {formData.privacyConsent && (
                            <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ width: '14px', height: '14px' }}>
                                <polyline points="20 6 9 17 4 12"></polyline>
                            </svg>
                        )}
                    </span>
                </label>
                <span style={{ fontSize: '0.78rem', lineHeight: '1.5', cursor: 'pointer', color: 'var(--mid)' }} onClick={() => handlePrivacyChange({ target: { checked: !formData.privacyConsent } } as any)}>
                    I have read the <a href="/privacy" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'underline' }}>Privacy Policy</a>
                </span>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>{errorMsg('privacyConsent')}</div>

            {/* Cloudflare Turnstile — verifica anti-bot */}
            <div style={{ gridColumn: '1 / -1', marginTop: '8px' }}>
                {turnstileNeeded && (
                    <Turnstile
                        sitekey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || ''}
                        onVerify={(token, widget) => {
                            turnstileWidget.current = widget;
                            setTurnstileToken(token);
                        }}
                        onExpire={() => setTurnstileToken('')}
                        theme="light"
                        size="flexible"
                    />
                )}
            </div>

            <button
                type="submit"
                className="btn-sub"
                disabled={status === 'submitting' || !formData.privacyConsent || !turnstileToken}
                style={{
                    opacity: (status === 'submitting' || !formData.privacyConsent || !turnstileToken) ? 0.5 : 1,
                    marginTop: '1.5rem',
                    cursor: (status === 'submitting' || !formData.privacyConsent || !turnstileToken) ? 'not-allowed' : 'pointer',
                    gridColumn: '1 / -1'
                }}
            >
                {status === 'submitting' ? 'Sending...' : (ctaText || defaultCtaText)}
            </button>

            {status === 'error' && errorMessage && (
                <div style={{ gridColumn: '1 / -1' }}>
                    <p className="fg-error" role="alert">{errorMessage}</p>
                </div>
            )}
        </form>
    );

    return (
        <section className="s-white pad" id="contact">
            <div className="max">
                <div className="contact-grid">
                    {/* Sidebar SX — identico sempre */}
                    <RevealOnScroll className="contact-left">
                        <div className="f-label">Inquiries</div>
                        <h2 className="h2">Let&apos;s Start<br />The Conversation.</h2>
                        <p>Please use the form to check availability for your date. I reply personally to every enquiry, usually within one working day.</p>
                        <div className="contact-details">
                            <div className="cd">
                                <span className="cd-lbl">Response</span>
                                <span className="cd-val">Usually within one working day</span>
                            </div>
                            <div className="cd">
                                <span className="cd-lbl">Email</span>
                                <span className="cd-val">
                                    <a href="mailto:info@alexcinisiphotography.com" style={{ color: 'inherit', textDecoration: 'none' }}>info@alexcinisiphotography.com</a>
                                </span>
                            </div>
                            <div className="cd">
                                <span className="cd-lbl">Studio</span>
                                <span className="cd-val">Palermo, Sicily</span>
                            </div>
                            <div className="cd">
                                <span className="cd-lbl">Social</span>
                                <span className="cd-val">
                                    <a href="https://www.instagram.com/alexcinisi" target="_blank" rel="noopener noreferrer" style={{ color: 'inherit', textDecoration: 'none' }}>@alexcinisi</a>
                                </span>
                            </div>
                        </div>

                        {/* Immagine sidebar — opzionale, da prop */}
                        {sidebarImage && (
                            <div style={{ marginTop: '32px' }}>
                                <Image
                                    src={urlFor(sidebarImage).fit('crop').crop('focalpoint').width(800).quality(85).auto('format').url()}
                                    alt={sidebarImage.alt || 'Alex Cinisi Photography'}
                                    width={400}
                                    height={533}
                                    style={{ width: '100%', height: 'auto', display: 'block' }}
                                />
                            </div>
                        )}

                        {/* Testimonial — opzionale, da prop */}
                        {sidebarTestimonial?.quote && (
                            <blockquote style={{ marginTop: '32px' }}>
                                <p>&ldquo;{sidebarTestimonial.quote}&rdquo;</p>
                                <cite>{sidebarTestimonial.author} · {sidebarTestimonial.country} · {sidebarTestimonial.location}</cite>
                            </blockquote>
                        )}
                    </RevealOnScroll>

                    {/* Form DX */}
                    <div id="enquiry-form">
                        <RevealOnScroll className="d2">
                            {status === 'success' ? successMessage : formContent}
                        </RevealOnScroll>
                    </div>
                </div>
            </div>
        </section>
    );
}
