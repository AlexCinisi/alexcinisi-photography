import Image from 'next/image';
import { hasPhoto, urlFor } from '@/lib/sanity/image';
import type { HomePageQueryResult } from '@/lib/sanity/types.generated';

interface PressBarProps {
  logos?: NonNullable<HomePageQueryResult>['pressLogos'];
}

const FALLBACK_NAMES = [
  'Vogue Italia',
  'Marie Claire',
  "L'Officiel",
  'La Cucina Italiana',
];

export default function PressBar({ logos }: PressBarProps) {
  const shown = logos?.filter((item) => hasPhoto(item.logo));
  return (
    <section className="press-bar">
      {shown && shown.length > 0 ? (
        <div className="press-bar-inner">
          {shown.map((item, i) => {
            const imgEl = (
              <Image
                key={i}
                src={urlFor(item.logo).height(80).auto('format').url()}
                alt={item.name}
                width={120}
                height={40}
                className="press-bar-logo"
                style={{ width: 'auto', height: '40px' }}
              />
            );
            return item.url ? (
              <a
                key={i}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="press-bar-link"
                title={item.name}
              >
                {imgEl}
              </a>
            ) : (
              <span key={i}>{imgEl}</span>
            );
          })}
        </div>
      ) : (
        <div className="press-bar-text">
          {FALLBACK_NAMES.map((name, i) => (
            <span key={i}>{name}</span>
          ))}
        </div>
      )}
    </section>
  );
}
