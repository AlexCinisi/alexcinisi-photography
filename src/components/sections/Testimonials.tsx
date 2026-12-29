import RevealOnScroll from '@/components/ui/RevealOnScroll';

// Solo recensioni reali da Sanity. Nessun fallback: senza recensioni la sezione non si mostra.
interface TestimonialItem {
    quote?: string | null;
    flag?: string | null;
    countryFlag?: string | null;
    author?: string | null;
    coupleName?: string | null;
    location?: string | null;
    rating?: number | null;
}

interface TestimonialsProps {
    items?: TestimonialItem[] | null;
}

function TestimonialCard({ item }: { item: TestimonialItem }) {
    const name = item.author || item.coupleName;
    const flag = item.flag || item.countryFlag;
    const stars = item.rating ? '★ '.repeat(Math.round(item.rating)).trim() : null;
    return (
        <div className="tcard">
            {flag && <span className="tcard-flag">{flag}</span>}
            {stars && <div className="tcard-stars"><span>{stars}</span></div>}
            <p className="tcard-quote"><em>&ldquo;{item.quote}&rdquo;</em></p>
            <div className="tcard-auth">
                {name && <strong>{name}</strong>}
                {item.location && <span>{item.location}</span>}
            </div>
        </div>
    );
}

export default function Testimonials({ items }: TestimonialsProps) {
    const displayItems = (items || []).filter((item) => item && item.quote);
    if (displayItems.length === 0) return null;
    const topItems = displayItems.slice(0, 3);
    const bottomItems = displayItems.slice(3, 5);

    return (
        <section className="testimonials-section s-pearl pad" id="reviews">
            <RevealOnScroll className="sec-head center">
                <div className="f-label">What Couples Say</div>
                <h2 className="h2-lg">Straight From<br /><em>Their Hearts</em></h2>
            </RevealOnScroll>
            <div style={{ padding: '44px 0 0' }}>
                <RevealOnScroll className="test-grid d1">
                    {topItems.map((item, i) => <TestimonialCard key={i} item={item} />)}
                </RevealOnScroll>
                {bottomItems.length > 0 && (
                    <RevealOnScroll className="test-grid-2 d2">
                        {bottomItems.map((item, i) => <TestimonialCard key={i} item={item} />)}
                    </RevealOnScroll>
                )}
            </div>
        </section>
    );
}
