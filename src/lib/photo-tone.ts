import { inflateSync } from 'node:zlib';

export interface Pixels {
    width: number;
    height: number;
    channels: number;
    data: Uint8Array;
}

/** Legge i pixel di un PNG a 8 bit, RGB o RGBA, come quelli che prepara Sanity dalle foto. */
export function readPng(file: Buffer): Pixels {
    if (file.toString('latin1', 1, 4) !== 'PNG') throw new Error('Non è un PNG');
    const width = file.readUInt32BE(16);
    const height = file.readUInt32BE(20);
    const [depth, color, , , interlaced] = file.subarray(24, 29);
    const channels = color === 2 ? 3 : color === 6 ? 4 : 0;
    if (depth !== 8 || !channels || interlaced) throw new Error(`PNG non previsto: ${depth} bit, tipo ${color}`);

    const parts: Buffer[] = [];
    for (let at = 8; at < file.length; ) {
        const length = file.readUInt32BE(at);
        if (file.toString('latin1', at + 4, at + 8) === 'IDAT') parts.push(file.subarray(at + 8, at + 8 + length));
        at += length + 12;
    }
    const raw = inflateSync(Buffer.concat(parts));

    // Ogni riga comincia con il filtro usato: si somma al pixel a sinistra, sopra, o a tutti e due
    const stride = width * channels;
    const data = new Uint8Array(stride * height);
    for (let y = 0; y < height; y++) {
        const filter = raw[y * (stride + 1)];
        for (let x = 0; x < stride; x++) {
            const i = y * stride + x;
            const a = x >= channels ? data[i - channels] : 0;
            const b = y ? data[i - stride] : 0;
            const c = y && x >= channels ? data[i - stride - channels] : 0;
            let add = 0;
            if (filter === 1) add = a;
            else if (filter === 2) add = b;
            else if (filter === 3) add = (a + b) >> 1;
            else if (filter === 4) {
                const p = a + b - c;
                const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)];
                add = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
            }
            data[i] = raw[y * (stride + 1) + 1 + x] + add;
        }
    }
    return { width, height, channels, data };
}

type Tone = 'light' | 'dark';
/** Dove cade un pezzo del menu, in px dello schermo */
export type Box = { left?: number; right?: number; top: number; width: number; height: number };
/** Larghezza e altezza visibili della foto */
export type Screen = [width: number, height: number];

const MIN_CONTRAST = 3.5; // ne serve 3: il resto copre la foto rimpicciolita
const OFF_WHITE = luminance(250, 250, 248);
/** Il colore scritto nel file del logo: più chiaro di --ink, che hanno le righe. Conta il caso peggiore */
const LOGO = luminance(42, 49, 51);

function luminance(r: number, g: number, b: number) {
    const [x, y, z] = [r, g, b].map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
    return 0.2126 * x + 0.7152 * y + 0.0722 * z;
}

const contrast = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

/** Il contrasto che ha quasi tutto il riquadro: si scarta solo il 5% peggiore */
function worst(photo: Pixels, [width, height]: Screen, box: Box, [px, py]: number[], color: number) {
    // La stessa aritmetica di `object-fit: cover`
    const scale = Math.max(width / photo.width, height / photo.height);
    const offX = (width - photo.width * scale) * px;
    const offY = (height - photo.height * scale) * py;
    const left = box.left ?? width - box.right! - box.width;
    const at = (v: number, off: number, max: number) => Math.min(max - 1, Math.max(0, Math.floor((v - off) / scale)));
    const values: number[] = [];
    for (let y = at(box.top, offY, photo.height); y <= at(box.top + box.height, offY, photo.height); y++) {
        for (let x = at(left, offX, photo.width); x <= at(left + box.width, offX, photo.width); x++) {
            const i = (y * photo.width + x) * photo.channels;
            values.push(contrast(luminance(photo.data[i], photo.data[i + 1], photo.data[i + 2]), color));
        }
    }
    values.sort((a, b) => a - b);
    return values[Math.floor(values.length * 0.05)];
}

/**
 * Il colore che si legge in tutti i riquadri e su tutti gli schermi, se c'è. `onlyLight` per le
 * aperture con un'ombra dietro al testo: può salire fin sotto il menu, e il chiaro ci guadagna.
 */
export function toneFor(photo: Pixels, screens: Screen[], boxes: Box[], position: number[], onlyLight = false): Tone | undefined {
    const lowest = (color: number) => Math.min(...screens.flatMap((s) => boxes.map((b) => worst(photo, s, b, position, color))));
    const light = lowest(OFF_WHITE);
    const dark = onlyLight ? 0 : lowest(LOGO);
    if (Math.max(light, dark) < MIN_CONTRAST) return undefined;
    return light >= dark ? 'light' : 'dark';
}
