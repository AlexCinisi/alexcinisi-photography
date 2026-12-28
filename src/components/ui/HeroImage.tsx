import { getImageProps } from 'next/image';
import { preload } from 'react-dom';
import { urlFor, getHotspotPosition } from '@/lib/sanity/image';
import sanityImageLoader from '@/lib/sanity/image-loader';

interface HeroImageProps {
    image: any;
    alt: string;
}

// Telefono in verticale: ritaglio 780×1688 attorno al punto focale scelto in Studio.
// Prima arrivava la foto orizzontale e il browser la ingrandiva 3,2 volte.
const PHONE = '(max-width: 767px) and (orientation: portrait)';
const NOT_PHONE = `not all and ${PHONE}`;
const PHONE_W = 780;
const PHONE_H = 1688;

/** Foto hero a tutto schermo: verticale sul telefono, orizzontale altrove. Se ne scarica una sola. */
export default function HeroImage({ image, alt }: HeroImageProps) {
    const { props } = getImageProps({
        src: urlFor(image).fit('crop').crop('focalpoint').width(3840).auto('format').quality(90).url(),
        alt,
        fill: true,
        sizes: '100vw',
        quality: 75,
        loading: 'eager',
        fetchPriority: 'high',
        style: { objectFit: 'cover', objectPosition: getHotspotPosition(image) },
    });

    const phone = sanityImageLoader({
        src: urlFor(image).width(PHONE_W).height(PHONE_H).url(),
        width: PHONE_W,
        quality: 75,
    });

    // `media` decide quale delle due foto si anticipa
    preload(phone, { as: 'image', media: PHONE, fetchPriority: 'high' });
    preload(props.src, {
        as: 'image',
        media: NOT_PHONE,
        imageSrcSet: props.srcSet,
        imageSizes: props.sizes,
        fetchPriority: 'high',
    });

    return (
        <picture>
            <source media={PHONE} srcSet={phone} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img {...props} alt={alt} />
        </picture>
    );
}
