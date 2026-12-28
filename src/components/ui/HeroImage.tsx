import { getImageProps } from 'next/image';
import { preload } from 'react-dom';
import { urlFor, getHotspotPosition } from '@/lib/sanity/image';
import sanityImageLoader from '@/lib/sanity/image-loader';

interface PhoneCrop {
    width: number;
    height: number;
    quality: number;
}

interface HeroImageProps {
    image: any;
    alt: string;
    /** Larghezza massima e qualità della foto orizzontale. */
    width?: number;
    quality?: number;
    /** Ritaglio per il telefono. Di norma quello a tutto schermo della home. */
    phone?: PhoneCrop;
    /** Punto della foto da tenere in vista. Di norma il punto focale scelto in Studio. */
    position?: string;
}

// Telefono in verticale: ritaglio attorno al punto focale scelto in Studio.
// Prima arrivava la foto orizzontale e il browser la ingrandiva 3,2 volte.
const PHONE = '(max-width: 767px) and (orientation: portrait)';
const NOT_PHONE = `not all and ${PHONE}`;

const PHONE_HOME: PhoneCrop = { width: 780, height: 1688, quality: 75 };
// Le foto aeree delle venue pesano il doppio di un ritratto: a qualità 50 restano più nitide
// della foto orizzontale di prima e su iPhone pesano circa la metà.
export const PHONE_FULL: PhoneCrop = { width: 736, height: 1593, quality: 50 };
export const PHONE_UNDER_BREADCRUMB: PhoneCrop = { width: 736, height: 1283, quality: 50 };

/** Foto hero a tutto schermo: verticale sul telefono, orizzontale altrove. Se ne scarica una sola. */
export default function HeroImage({
    image,
    alt,
    width = 3840,
    quality = 75,
    phone = PHONE_HOME,
    position = getHotspotPosition(image),
}: HeroImageProps) {
    const { props } = getImageProps({
        src: urlFor(image).fit('crop').crop('focalpoint').width(width).auto('format').quality(quality).url(),
        alt,
        fill: true,
        sizes: '100vw',
        quality,
        loading: 'eager',
        fetchPriority: 'high',
        style: { objectFit: 'cover', objectPosition: position },
    });

    const phoneSrc = sanityImageLoader({
        src: urlFor(image).width(phone.width).height(phone.height).url(),
        width: phone.width,
        quality: phone.quality,
    });

    // `media` decide quale delle due foto si anticipa
    preload(phoneSrc, { as: 'image', media: PHONE, fetchPriority: 'high' });
    preload(props.src, {
        as: 'image',
        media: NOT_PHONE,
        imageSrcSet: props.srcSet,
        imageSizes: props.sizes,
        fetchPriority: 'high',
    });

    return (
        <picture>
            <source media={PHONE} srcSet={phoneSrc} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img {...props} alt={alt} />
        </picture>
    );
}
