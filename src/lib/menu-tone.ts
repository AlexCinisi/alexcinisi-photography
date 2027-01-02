import { PHONE_ABOVE_BAR } from '@/components/ui/HeroImage';
import { getHotspotPosition, hasPhoto, urlFor, type SanityPhoto } from '@/lib/sanity/image';
import { readPng, toneFor, type Box, type Screen } from '@/lib/photo-tone';

/**
 * Il menu in cima sta sulla foto: qui si sceglie se farlo chiaro o scuro, guardando la foto
 * nei due punti dove cadono logo e righe. Si fa sul server, quando la pagina si prepara: a chi
 * visita non arriva niente in più.
 *
 * Il risultato va sulla sezione `.hero`, e i colori stanno in globals.css. Se nessuno dei due
 * colori si legge, o se la foto non arriva, l'attributo manca: menu chiaro, con il velo.
 */
const WIDE = {
    // Anche iPad e monitor in verticale, e monitor molto larghi: lì la foto si taglia in un altro modo
    screens: [
        [1024, 700], [1280, 640], [1366, 650], [1440, 780], [1512, 859], [1920, 960], [2560, 1300],
        [961, 1200], [1024, 1292], [1032, 1376], [1080, 1920], [1100, 1000], [1200, 1600],
        [2560, 1080], [3440, 1440], [3840, 1600],
    ] as Screen[],
    boxes: [{ left: 64, top: 28, width: 142, height: 28 }, { right: 64, top: 32, width: 26, height: 20 }] as Box[],
};
const PHONE = {
    screens: [[360, 640], [375, 553], [390, 664], [390, 844], [412, 780], [430, 800]] as Screen[],
    boxes: [{ left: 24, top: 30, width: 116, height: 22 }, { right: 24, top: 32, width: 26, height: 20 }] as Box[],
};

/** Altezza della foto: piena, meno il percorso e la barra, o quella più bassa di About e Contact */
const photoHeight = (height: number, short: boolean, phone: boolean) =>
    phone ? height - 111 : short ? height * 0.65 + 118 : height - 40;

async function load(url: string) {
    const response = await fetch(url, { cache: 'force-cache', signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error(`${response.status} per la foto`);
    return readPng(Buffer.from(await response.arrayBuffer()));
}

interface Options {
    /** La stessa `position` data a HeroImage */
    position?: string;
    /** About e Contact, più basse sul computer */
    short?: boolean;
    /** «Hero Text Dark» acceso: il velo lo decide la pagina */
    darkText?: boolean | null;
    /** Testo lungo sul telefono, come nelle location: la sua ombra può arrivare al menu */
    longText?: boolean;
}

export async function menuTone(image: SanityPhoto | null | undefined, { position, short = false, darkText, longText = false }: Options = {}) {
    if (!hasPhoto(image) || darkText) return {};
    const at = (position ?? getHotspotPosition(image)).split(' ').map((v) => parseFloat(v) / 100);
    const tone = async (url: string, { screens, boxes }: typeof WIDE, phone: boolean) => {
        try {
            const visible = screens.map(([w, h]): Screen => [w, photoHeight(h, short, phone)]);
            return toneFor(await load(url), visible, boxes, at, phone && longText);
        } catch (error) {
            console.error('Colore del menu: foto non letta, resta il velo', error);
        }
    };
    const [wide, phone] = await Promise.all([
        tone(urlFor(image).fit('crop').crop('focalpoint').width(480).format('png').url(), WIDE, false),
        tone(urlFor(image).width(PHONE_ABOVE_BAR.width / 2).height(Math.round(PHONE_ABOVE_BAR.height / 2)).format('png').url(), PHONE, true),
    ]);
    return { 'data-menu-wide': wide, 'data-menu-phone': phone };
}
