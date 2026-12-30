'use client';

import { type ReactNode, useEffect, useRef } from 'react';
import { followScroll } from '@/lib/follow-scroll';
import { isSettled, reachAt, START, stepShift, toneAt } from '@/lib/color-shift';
import { shiftBars } from '@/lib/shift-bars';

/**
 * Dove sta il confine fra le due sezioni quando il cambio comincia e quando finisce, in
 * altezze di schermo. Verso il chiaro è più corto: lì cambia tutto lo schermo, mentre
 * verso il nero la foto ne copre gran parte (Alex, 30/12/2026).
 */
const RUN = {
    dark: { from: 0.7, to: 0.05 },
    light: { from: 0.6, to: 0.3 },
};

/**
 * Due sezioni una dopo l'altra, col fondo che passa da un colore all'altro mentre si scorre.
 * Il primo figlio è la sezione da cui si parte. I colori dei testi stanno in `.shift`, in
 * globals.css. Senza JavaScript o con "meno movimento" ogni sezione tiene il suo colore.
 * Con lo stesso passo cambiano le due barre fisse, in lib/shift-bars.ts.
 */
export default function ColorShift({ to, children }: { to: 'dark' | 'light'; children: ReactNode }) {
    const ref = useRef<HTMLDivElement>(null);
    const backRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const wrap = ref.current;
        const back = backRef.current;
        const first = back?.nextElementSibling;
        if (!wrap || !back || !first) return;

        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            // Il fondo ha uno stacco netto: ogni barra cambia quando lo stacco le passa sotto
            const stop = followScroll(() => {
                const border = first.getBoundingClientRect().bottom;
                shiftBars(to, (bar) => {
                    const { top, bottom } = bar.getBoundingClientRect();
                    return Number(border < (top + bottom) / 2);
                });
                return false;
            });
            return () => {
                stop();
                shiftBars(to);
            };
        }

        let shift = START;

        const stop = followScroll((seconds, idle) => {
            const border = first.getBoundingClientRect().bottom / window.innerHeight;
            shift = stepShift(shift, reachAt(border, RUN[to].from, RUN[to].to), seconds, idle);

            // Si sfuma un fondo sopra l'altro: lo fa la scheda grafica, senza ridisegnare la pagina
            const opacity = shift.shown.toFixed(3);
            if (back.style.opacity !== opacity) back.style.opacity = opacity;
            const tone = toneAt(to === 'dark' ? shift.shown : 1 - shift.shown);
            if (wrap.dataset.tone !== tone) wrap.dataset.tone = tone;
            wrap.toggleAttribute('data-moving', shift.shown > 0 && shift.shown < 1);
            shiftBars(to, () => shift.shown);

            return !isSettled(shift);
        });

        return () => {
            stop();
            delete wrap.dataset.tone;
            wrap.removeAttribute('data-moving');
            shiftBars(to);
        };
    }, [to]);

    return (
        <div ref={ref} className={`shift shift--${to}`}>
            <div ref={backRef} className="shift-back" aria-hidden="true" />
            {children}
        </div>
    );
}
