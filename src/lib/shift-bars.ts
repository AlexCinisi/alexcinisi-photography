import { blockDarkness, toneAt } from '@/lib/color-shift';

/**
 * Il menu in alto e "Reserve Your Date" in basso, scuri insieme al fondo della home.
 *
 * Le barre stanno nel layout, i cambi di colore nella pagina: qui si incontrano. Ogni
 * ColorShift dice a che punto è, ogni barra prende il colore del blocco nero. Senza
 * ColorShift, quindi in tutte le altre pagine, sulle barre non c'è scritto niente.
 */
type Progress = (bar: HTMLElement) => number;

const none: Progress = () => 0;
const progress = { dark: none, light: none };
const bars = new Set<HTMLElement>();

function paint(bar: HTMLElement) {
    const darkness = blockDarkness(progress.dark(bar), progress.light(bar));
    if (darkness === 0) {
        bar.style.removeProperty('--shift');
        delete bar.dataset.tone;
    } else {
        bar.style.setProperty('--shift', darkness.toFixed(3));
        bar.dataset.tone = toneAt(darkness);
    }
    bar.toggleAttribute('data-moving', darkness > 0 && darkness < 1);
}

/** Lo chiama ColorShift a ogni passo; senza `at` il suo cambio non c'è più */
export function shiftBars(to: 'dark' | 'light', at: Progress = none) {
    progress[to] = at;
    bars.forEach(paint);
}

/** `ref` del fondo scuro di una barra: la barra è l'elemento che lo contiene */
export function followShift(back: HTMLElement | null) {
    const bar = back?.parentElement;
    if (!bar) return;
    bars.add(bar);
    paint(bar);
    return () => {
        bars.delete(bar);
    };
}
