import { ReactNode } from 'react';
import Link from 'next/link';
import RevealOnScroll from '@/components/ui/RevealOnScroll';
import SectionHead from '@/components/ui/SectionHead';
import { COLLECTION_FALLBACK } from '@/lib/collection';

interface InvestmentProps {
    heading?: string;
    price?: string;
    priceRange?: string;
    includes?: string[];
    enhancements?: string[];
    ctaText?: string;
    signatureQuote?: ReactNode;
}

export default function Investment({
    heading,
    price = COLLECTION_FALLBACK.price,
    priceRange = COLLECTION_FALLBACK.priceRange,
    includes = COLLECTION_FALLBACK.includes,
    enhancements = COLLECTION_FALLBACK.enhancements,
    ctaText = 'Request Your Bespoke Proposal',
    signatureQuote,
}: InvestmentProps) {
    const quote = signatureQuote || <>&ldquo;No packages.<br />No templates.<br />Just your story, your way.&rdquo;</>;
    const title = heading || <>Complete Transparency,<br /><em>No Surprises</em></>;

    return (
        <section className="s-offwh pad" id="invest">
            <div className="max">
                <SectionHead
                    as="h2"
                    label="Your Investment"
                    title={title}
                />
                <div className="invest-grid">
                    <RevealOnScroll>
                        <div className="invest-price-block">
                            <span className="price-eye">Full Day, Album Included</span>
                            <span className="price-big">{price}</span>
                            <span className="price-rng">{priceRange}</span>
                        </div>
                        <ul className="includes">
                            {includes.map((item, i) => (
                                <li key={i}>{item}</li>
                            ))}
                        </ul>
                        <Link href="#contact" className="btn-fill" style={{ marginTop: '32px' }}>{ctaText}</Link>
                    </RevealOnScroll>
                    <RevealOnScroll className="d2">
                        <div className="enhancements-box">
                            <h3>Bespoke Enhancements</h3>
                            <p>Every story is unique. Tailor your experience — all options detailed in your personalised proposal.</p>
                            {enhancements.map((item, i) => (
                                <div key={i} className="e-item">{item}</div>
                            ))}
                        </div>
                        <blockquote className="inv-quote">
                            <p>{quote}</p>
                            <cite>— Alex Cinisi</cite>
                        </blockquote>
                    </RevealOnScroll>
                </div>
            </div>
        </section>
    );
}
