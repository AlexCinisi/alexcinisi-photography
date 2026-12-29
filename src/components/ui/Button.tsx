import Link from 'next/link';
import type { ComponentProps } from 'react';

const KINDS = {
    /** Pieno */
    fill: 'btn-fill',
    /** Pieno, variante a contorno sul fondo scuro */
    outline: 'btn-outline',
    /** Invio del modulo, largo quanto il modulo */
    submit: 'btn-sub',
    /** Compatto, nei menu */
    compact: 'btn-compact',
    /** Testo sottolineato */
    text: 'btn-text',
};

type ButtonProps = { kind?: keyof typeof KINDS } & (
    | ComponentProps<typeof Link>
    | (ComponentProps<'button'> & { href?: undefined })
);

/**
 * Ogni pulsante del sito. Con `href` è un link, senza è un <button>.
 * L'aspetto sta nel blocco BUTTONS di globals.css; su foto e fondi scuri i colori li dà
 * la regola della sezione, per esempio `.hero .btn-fill`.
 */
export default function Button({ kind = 'fill', className, ...props }: ButtonProps) {
    const classes = className ? `${KINDS[kind]} ${className}` : KINDS[kind];
    return props.href === undefined
        ? <button type="button" {...props} className={classes} />
        : <Link {...props} className={classes} />;
}
