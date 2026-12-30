'use client';

import { followShift } from '@/lib/shift-bars';

/**
 * Il vetro scuro delle barre fisse sul blocco nero della home. Va per primo dentro la barra.
 * I colori stanno in globals.css, "LE BARRE SUL BLOCCO NERO".
 */
export default function BarBack() {
    return <div ref={followShift} className="bar-back" aria-hidden="true" />;
}
