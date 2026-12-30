import Link from 'next/link';
import type { ReactNode } from 'react';
import RevealOnScroll from '@/components/ui/RevealOnScroll';
import { COLLECTION_FALLBACK, costAnswer } from '@/lib/collection';

interface FAQItemData {
    q?: string;
    a?: ReactNode;
}

interface FAQProps {
    heading?: ReactNode;
    label?: string;
    items?: FAQItemData[];
    /** Solo per le domande della home, quando non c'è `items`. */
    price?: string;
    priceRange?: string;
}

const homeItems = (cost: string): FAQItemData[] => [
    {
        q: "How much does a luxury wedding photographer in Sicily cost?",
        a: cost,
    },
    {
        q: "How far in advance should we book?",
        a: "As soon as your venue is confirmed: peak-season weekends (May–October) are the first to go. If your date is closer, write to me anyway. I'll tell you honestly if I'm free.",
    },
    {
        q: "Do you travel for destination weddings outside Sicily?",
        a: "Yes. Sicily is home, and I also photograph weddings across Italy and in Greece. Travel and accommodation are agreed with you and written in your proposal.",
    },
    {
        q: "What is the best time of year to get married in Sicily?",
        a: "Late spring (May–June) and early autumn (September–October) offer the softest light and the most comfortable temperatures. These months are ideal for outdoor ceremonies and golden-hour portraits.",
    },
    {
        q: "What wedding venues in Sicily do you photograph at?",
        // La Tonnara di Scopello non c'è: è chiusa ai matrimoni
        a: (
            <>
                In and around Palermo: <Link href="/locations/villa-igiea-wedding-photographer">Villa Igiea</Link>,{' '}
                <Link href="/journal/villa-alliata-cardillo-wedding">Villa Alliata Cardillo</Link>,{' '}
                <Link href="/locations/castello-di-trabia-wedding-photographer">Castello di Trabia</Link>,{' '}
                <Link href="/journal/sea-club-terrasini-wedding">Sea Club in Terrasini</Link> and Villa Valguarnera in Bagheria.
                In the east: <Link href="/locations/villa-mon-repos-wedding-photographer">Villa Mon Repos in Taormina</Link>, and Noto.
                If you haven&apos;t chosen yet, tell me your guest count and the kind of day you want, and I&apos;ll suggest a few.
            </>
        ),
    },
    {
        q: "When will we receive our photos?",
        a: "Within 72 hours you'll have a preview to share. Your complete gallery is delivered within 8–10 weeks. If your collection includes an album, it arrives within 10 months.",
    },
    {
        q: "Do you speak Italian and English?",
        a: "Yes. I work in English and Italian with couples and planners, and in Italian with local families and vendors.",
    },
];

export default function FAQ({
    heading,
    label,
    items,
    price = COLLECTION_FALLBACK.price,
    priceRange = COLLECTION_FALLBACK.priceRange,
}: FAQProps) {
    const displayItems = items || homeItems(costAnswer(price, priceRange));
    const displayLabel = label || 'Common Questions';
    const displayHeading = heading
        ? <h2 className="h2-lg">{heading}</h2>
        : <h2 className="h2-lg">Everything You<br /><em>Need to Know</em></h2>;

    return (
        <section className="s-pearl pad">
            <div className="max">
                <RevealOnScroll className="sec-head center">
                    <div className="f-label">{displayLabel}</div>
                    {displayHeading}
                </RevealOnScroll>
                <RevealOnScroll className="faq-wrap d1">
                    {displayItems.map((item, index) => (
                        <details key={index} className="faq-nat">
                            <summary className="faq-nat-q">
                                <h3 className="faq-nat-q-t">{item.q}</h3>
                                <span className="faq-nat-ico" aria-hidden="true">+</span>
                            </summary>
                            <div className="faq-nat-a"><p>{item.a}</p></div>
                        </details>
                    ))}
                </RevealOnScroll>
            </div>
        </section>
    );
}
