'use client';

import { useState, FormEvent, useRef, useEffect } from 'react';
import Turnstile, { type BoundTurnstileObject } from 'react-turnstile';
import { STUDIO_EMAIL } from '@/lib/studio';
import Button from '@/components/ui/Button';
import useFormErrors from '@/components/ui/useFormErrors';

interface GuideFormProps {
    heading: string;
    ctaLabel: string;
    gdprMicrocopy: string;
}

export default function GuideForm({ heading, ctaLabel, gdprMicrocopy }: GuideFormProps) {
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        weddingYear: '',
        privacyConsent: false,
    });

    const [trackingData, setTrackingData] = useState({
        pageUrl: '',
        referrer: '',
        userAgent: '',
        browserLang: '',
        formStartTime: 0,
    });

    useEffect(() => {
        setTrackingData({
            pageUrl: window.location.href,
            referrer: document.referrer || 'Direct',
            userAgent: navigator.userAgent,
            browserLang: navigator.language || (navigator.languages && navigator.languages[0]) || 'unknown',
            formStartTime: Date.now(),
        });
    }, []);

    const [honeypot, setHoneypot] = useState('');
    const [turnstileToken, setTurnstileToken] = useState('');
    const turnstileWidget = useRef<BoundTurnstileObject | null>(null);
    const [status, setStatus] = useState<'idle' | 'submitting' | 'error'>('idle');
    const [errorMessage, setErrorMessage] = useState('');

    const validateForm = (data: typeof formData) => {
        const errors: Record<string, string> = {};
        if (!data.name.trim()) errors.name = 'Required';
        if (!data.email.trim()) {
            errors.email = 'Required';
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) {
            errors.email = 'Check this address';
        }
        if (!data.privacyConsent) errors.privacyConsent = 'Please confirm you have read the Privacy Policy';
        return errors;
    };

    const { formRef, onPointerDown, fieldId, fieldClass, errorProps, errorMsg, clearError, check } =
        useFormErrors('guide-form', formData, validateForm);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();

        if (!check()) {
            setStatus('error');
            return;
        }

        setStatus('submitting');
        setErrorMessage('');

        try {
            const response = await fetch('/api/subscribe', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...formData,
                    ...trackingData,
                    timeOnPage: Math.round((Date.now() - trackingData.formStartTime) / 1000),
                    website: honeypot,
                    turnstileToken,
                }),
            });

            if (!response.ok) throw new Error('Subscribe failed');

            // Nessun dataLayer.push qui: la conversione CompleteRegistration
            // viene registrata da /guide-confirmed al load. Un push anche qui
            // produrrebbe un doppio conteggio.
            // Navigazione piena e non router.push: garantisce il pageview a GTM
            // senza dipendere da un trigger History Change.
            window.location.href = '/guide-confirmed';
        } catch {
            // Il codice Turnstile vale una volta sola: dopo un errore se ne chiede uno
            // nuovo, altrimenti il secondo tentativo verrebbe respinto. I campi restano.
            setTurnstileToken('');
            turnstileWidget.current?.reset();
            setStatus('error');
            setErrorMessage(`Something went wrong. Please try again, or email me directly at ${STUDIO_EMAIL}`);
        }
    };

    // §2.5 del brief: i blocchi di testo piccolo sono DUE e non uno. Il
    // consenso è legale e sta dentro la card, accanto alla casella che
    // spunta; questa è commerciale e sta sotto il form. Appiattirli in un
    // unico blocchetto grigio li fa leggere come la stessa cosa.
    const noteParts = gdprMicrocopy.split('Privacy Policy');

    return (
        <>
        <div className="ads-form-card">
            <form onSubmit={handleSubmit} onPointerDown={onPointerDown} ref={formRef}>
                <h3>{heading}</h3>

                <div className={fieldClass('name')}>
                    <label htmlFor={fieldId('name')}>First name</label>
                    <input
                        type="text"
                        id={fieldId('name')}
                        name="name"
                        value={formData.name}
                        onChange={(e) => { setFormData({ ...formData, name: e.target.value }); clearError('name'); }}
                        {...errorProps('name')}
                        autoComplete="given-name"
                    />
                    {errorMsg('name')}
                </div>

                <div className={fieldClass('email')}>
                    <label htmlFor={fieldId('email')}>Email address</label>
                    <input
                        type="email"
                        id={fieldId('email')}
                        name="email"
                        value={formData.email}
                        onChange={(e) => { setFormData({ ...formData, email: e.target.value }); clearError('email'); }}
                        {...errorProps('email')}
                        autoComplete="email"
                    />
                    {errorMsg('email')}
                </div>

                <div className="fg">
                    <label htmlFor="guide-form-year">
                        When are you getting married? <span className="fg-optional">(optional)</span>
                    </label>
                    <select
                        id="guide-form-year"
                        name="weddingYear"
                        value={formData.weddingYear}
                        onChange={(e) => setFormData({ ...formData, weddingYear: e.target.value })}
                    >
                        <option value="">Choose one</option>
                        <option value="2026">2026</option>
                        <option value="2027">2027</option>
                        <option value="2028">2028</option>
                        <option value="Not decided yet">Not decided yet</option>
                    </select>
                </div>

                {/* Honeypot — campo invisibile per catturare bot */}
                <div style={{ position: 'absolute', left: '-9999px', opacity: 0, height: 0, overflow: 'hidden' }} aria-hidden="true">
                    <label htmlFor="guide-form-website">Website</label>
                    <input
                        type="text"
                        id="guide-form-website"
                        name="website"
                        tabIndex={-1}
                        autoComplete="off"
                        value={honeypot}
                        onChange={(e) => setHoneypot(e.target.value)}
                    />
                </div>

                <div>
                    <label className="ads-form-privacy">
                        <input
                            type="checkbox"
                            name="privacyConsent"
                            checked={formData.privacyConsent}
                            onChange={(e) => { setFormData({ ...formData, privacyConsent: e.target.checked }); clearError('privacyConsent'); }}
                            {...errorProps('privacyConsent')}
                        />
                        <span>
                            I have read the{' '}
                            <a
                                href="/privacy"
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                            >
                                Privacy Policy
                            </a>
                        </span>
                    </label>
                    {errorMsg('privacyConsent')}
                </div>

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

                <Button kind="submit" type="submit" disabled={status === 'submitting' || !turnstileToken}>
                    {status === 'submitting' ? 'Sending…' : ctaLabel}
                </Button>

                {status === 'error' && errorMessage && (
                    <p className="fg-error" role="alert">{errorMessage}</p>
                )}
            </form>
        </div>

        <p className="guide-form-note">
            {noteParts.length === 2 ? (
                <>
                    {noteParts[0]}
                    <a href="/privacy" target="_blank" rel="noopener noreferrer">Privacy Policy</a>
                    {noteParts[1]}
                </>
            ) : (
                gdprMicrocopy
            )}
        </p>
        </>
    );
}
