'use client';

import { useEffect, useRef, useState } from 'react';

type Errors = Record<string, string>;

/**
 * Gli errori dei moduli: quando compaiono, quando spariscono, come li annuncia un lettore
 * di schermo. Ogni modulo porta i suoi dati e la sua `validate`; `formId` distingue gli id.
 */
export default function useFormErrors<T>(formId: string, data: T, validate: (data: T) => Errors) {
    const formRef = useRef<HTMLFormElement>(null);
    const [errors, setErrors] = useState<Errors>({});

    // L'errore compare quando si lascia il campo. Se lo si lascia con un clic, aspetta
    // che il clic finisca: comparendo prima sposterebbe in basso ciò che sta sotto, e il
    // clic mancherebbe il bersaglio. Col mouse si aspetta il pointerup; col dito è già
    // passato, e basta setTimeout.
    const latestData = useRef(data);
    useEffect(() => { latestData.current = data; }, [data]);
    const pressing = useRef(false);
    const afterPress = useRef<(() => void)[]>([]);

    const handleBlur = (field: string) => {
        const show = () => setTimeout(() => {
            setErrors((prev) => ({ ...prev, [field]: validate(latestData.current)[field] || '' }));
        });
        if (pressing.current) afterPress.current.push(show);
        else show();
    };

    // Se il dito comincia a scorrere la pagina arriva pointercancel, mai pointerup
    const onPointerDown = () => {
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

    const fieldId = (field: string) => `${formId}-${field}`;

    return {
        formRef,
        onPointerDown,
        fieldId,
        fieldClass: (field: string) => (errors[field] ? 'fg fg--error' : 'fg'),
        errorProps: (field: string) => ({
            onBlur: () => handleBlur(field),
            'aria-invalid': errors[field] ? true : undefined,
            'aria-describedby': errors[field] ? `${fieldId(field)}-error` : undefined,
        }),
        errorMsg: (field: string) => (
            errors[field] ? <p className="fg-error" id={`${fieldId(field)}-error`}>{errors[field]}</p> : null
        ),
        /** Un errore già visibile sparisce alla prima correzione. */
        clearError: (field: string) => setErrors((prev) => (prev[field] ? { ...prev, [field]: '' } : prev)),
        /** Prima dell'invio. Se manca qualcosa mostra gli errori, porta al primo e risponde false. */
        check: () => {
            const found = validate(data);
            setErrors(found);
            // Il primo nell'ordine della pagina: prima il fuoco, poi lo scorrimento
            const first = Array.from(formRef.current?.querySelectorAll<HTMLElement>('[name]') ?? [])
                .find((el) => found[el.getAttribute('name') || '']);
            first?.focus({ preventScroll: true });
            first?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return Object.keys(found).length === 0;
        },
    };
}
