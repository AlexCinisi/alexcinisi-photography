/**
 * Il cambio di colore della home, senza browser: quanto è avanzato e come si muove.
 *
 * Segue il dito, con un po' di ritardo che toglie gli scatti. Se il dito si ferma a metà,
 * finisce da solo nel verso in cui andava: lo schermo non resta grigio e non torna indietro.
 */
export interface Shift {
    /** Quanto dice lo scorrimento, da 0 a 1. `null` prima della prima lettura. */
    reach: number | null;
    /** Dove deve arrivare il colore */
    value: number;
    /** Il colore sullo schermo, che insegue `value` */
    shown: number;
    forward: boolean;
    /** Il punto più lontano raggiunto in questo verso */
    peak: number;
}

/** Secondi: quanto in fretta il colore insegue il dito, e quanto quando finisce da solo */
const FOLLOW = 0.15;
const FINISH = 0.22;
/** Secondi senza scorrere prima di finire da solo */
const IDLE = 0.18;
/** Un cambio appena sfiorato non parte: si torna al colore di prima */
const TOUCHED = 0.15;
/** Meno di così non è un cambio di verso: è il dito che trema o la pagina che si assesta */
const TREMOR = 0.06;

export const START: Shift = { reach: null, value: 0, shown: 0, forward: true, peak: 0 };

const clamp = (n: number) => Math.max(0, Math.min(1, n));

/** `border`: dove sta il confine fra le due sezioni, 0 in cima allo schermo e 1 in fondo */
export const reachAt = (border: number, from: number, to: number) => clamp((from - border) / (from - to));

/** Un inseguimento uguale a 60 e a 120 fotogrammi al secondo */
export const chase = (shown: number, target: number, seconds: number, speed = FOLLOW) => {
    const next = shown + (target - shown) * (1 - Math.exp(-seconds / speed));
    return Math.abs(target - next) < 0.003 ? target : next;
};

export function stepShift(shift: Shift, reach: number, seconds: number, idle: number): Shift {
    // Pagina aperta a metà: si parte già arrivati
    if (shift.reach === null) {
        const value = Math.round(reach);
        return { reach, value, shown: value, forward: true, peak: reach };
    }

    let { value, forward, peak } = shift;
    // Di quanto manca, non di quanto si è scorso: così va sempre nel verso del dito,
    // anche dopo aver finito da solo
    if (reach > shift.reach) {
        value += (1 - value) * (reach - shift.reach) / (1 - shift.reach);
    } else if (reach < shift.reach) {
        value -= value * (shift.reach - reach) / shift.reach;
    }
    if (forward ? reach < peak - TREMOR : reach > peak + TREMOR) forward = !forward;
    peak = forward === shift.forward ? Math[forward ? 'max' : 'min'](peak, reach) : reach;

    if (reach === 0 || reach === 1) value = reach;

    const resting = idle > IDLE;
    if (resting && value > 0 && value < 1) {
        value = forward ? Number(value > TOUCHED) : Number(value >= 1 - TOUCHED);
    }

    return { reach, value, shown: chase(shift.shown, value, seconds, resting ? FINISH : FOLLOW), forward, peak };
}

export const isSettled = ({ value, shown }: Shift) => shown === value && (value === 0 || value === 1);

/** Quanto è scuro il blocco nero: ci si entra col primo cambio e se ne esce col secondo */
export const blockDarkness = (entered: number, left: number) => clamp(entered - left);

/** Testi chiari o scuri: si cambia dove i due si leggono uguale. `darkness`: 0 perla, 1 nero */
export const toneAt = (darkness: number) => (darkness > 0.52 ? 'dark' : 'light');
