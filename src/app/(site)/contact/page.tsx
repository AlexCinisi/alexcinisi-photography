import type { Metadata } from 'next';
import { client } from '@/lib/sanity/client';
import { hasPhoto } from '@/lib/sanity/image';
import { contactPageQuery, siteSettingsQuery } from '@/lib/sanity/queries';
import { bookingBaseYear, weddingDatePlaceholder } from '@/lib/availability';
import { breadcrumbList } from '@/lib/schema';
import JsonLd from '@/components/ui/JsonLd';
import Breadcrumb from '@/components/sections/Breadcrumb';
import ContactForm from '@/components/sections/ContactForm';
import FinalCTA from '@/components/sections/FinalCTA';
import HeroImage, { PHONE_ABOVE_BAR } from '@/components/ui/HeroImage';
import { menuTone } from '@/lib/menu-tone';
import RevealOnScroll from '@/components/ui/RevealOnScroll';

export const revalidate = 3600;

/* ── Default values ── */
const DEFAULTS = {
  title: "Let's Start The Conversation.",
  subtitle: 'Every love story begins with a hello. Tell me about your wedding — I reply personally to every enquiry, usually within one working day.',
};

export async function generateMetadata(): Promise<Metadata> {
  const data = await client.fetch(contactPageQuery);
  const title = data?.metaTitle || 'Contact — Begin Your Wedding Story';
  const description = data?.metaDescription || 
    "Get in touch about your Sicily destination wedding. Personal response, usually within one working day. Luxury editorial wedding photographer based in Palermo.";

  return {
    title,
    description,
    alternates: {
      canonical: 'https://alexcinisiphotography.com/contact',
    },
    openGraph: {
      title: title,
      description,
      url: 'https://alexcinisiphotography.com/contact',
      type: 'website',
      images: [{ url: 'https://alexcinisiphotography.com/og-default.jpg' }],
    },
  };
}

export default async function ContactPage() {
  const [data, settings] = await Promise.all([
    client.fetch(contactPageQuery),
    client.fetch(siteSettingsQuery).catch(() => null),
  ]);

  const title = data?.title || DEFAULTS.title;
  const subtitle = data?.subtitle || DEFAULTS.subtitle;
  const withHero = hasPhoto(data?.heroImage);
  const heroTextDark = data?.heroTextDark || false;

  const contactSchema = {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    name: 'Contact Alex Cinisi Photography',
    description: 'Get in touch for luxury destination wedding photography in Sicily and worldwide.',
    url: 'https://alexcinisiphotography.com/contact',
    mainEntity: { '@id': 'https://alexcinisiphotography.com/#business' },
  };

  return (
    <main>
      <JsonLd data={[contactSchema, breadcrumbList(['Contact', '/contact'])]} />

      {/* ═══ HERO — solo con la foto in Studio; senza, l'H1 è il titolo accanto al modulo ═══ */}
      {withHero && data?.heroImage && (
        <section
          className={`hero hero--contact ${heroTextDark ? 'hero--dark-text' : ''}`}
          {...await menuTone(data.heroImage, { position: '50% 50%', short: true, darkText: heroTextDark })}
        >
          <div className="hero-bg">
            <HeroImage
              image={data.heroImage}
              alt={data.heroImage.alt || 'Contact Alex Cinisi Photography'}
              width={2400}
              phone={PHONE_ABOVE_BAR}
              position="50% 50%"
            />
          </div>
          <div className="hero-content" style={{ maxWidth: 600 }}>
            <RevealOnScroll>
              <p className="f-label">Inquiries</p>
            </RevealOnScroll>
            <RevealOnScroll delay="d1">
              <h1>
                <span className="l1">{title.split(' ').slice(0, 2).join(' ')}</span>
                <span className="l2"><em>{title.split(' ').slice(2).join(' ')}</em></span>
              </h1>
            </RevealOnScroll>
            <RevealOnScroll delay="d2">
              <p className="hero-sub">{subtitle}</p>
            </RevealOnScroll>
          </div>
        </section>
      )}

      <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'Contact' }]} />

      {/* Form — il sidebar è DENTRO il componente */}
      <ContactForm
        variant="full"
        headingAs={withHero ? 'h2' : 'h1'}
        datePlaceholder={weddingDatePlaceholder(bookingBaseYear(settings?.availabilityRolloverMonth ?? undefined))}
        sidebarImage={data?.sidebarImage}
        sidebarTestimonial={data?.sidebarTestimonial}
      />

      {/* ═══ FINAL CTA ═══ */}
      <FinalCTA />
    </main>
  );
}
