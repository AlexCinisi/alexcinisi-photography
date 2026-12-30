import { defineField, defineType } from 'sanity'
import proposalPage from './proposalPage'

const TWO_FONTS = 'Quello che segue il | va in corsivo. Es: "Your Investment|in Cefalù"'

// Una pagina Proposal per un luogo solo, come Cefalù. I campi sono quelli della pagina
// Proposal, presi da lì: un campo aggiunto o corretto là vale anche qui.
export default defineType({
  name: 'proposalPlacePage',
  title: 'Service — Proposal in un luogo',
  type: 'document',
  fieldsets: [
    ...(proposalPage.fieldsets ?? []).filter((fieldset) => fieldset.name !== 'testimonials'),
    { name: 'closing', title: '🟡 Chiusura — ultimo invito', options: { collapsible: true, collapsed: true } },
  ],
  fields: [
    defineField({ name: 'title', title: 'Nome del servizio', type: 'string', description: 'Es: "Proposal Photography in Cefalù". Lo legge Google, nella pagina non si vede.', validation: (Rule) => Rule.required() }),
    defineField({ name: 'placeName', title: 'Luogo', type: 'string', description: 'Es: "Cefalù". Compila il campo Location del modulo e dice a Google la zona.', validation: (Rule) => Rule.required() }),
    defineField({
      name: 'slug',
      title: 'Indirizzo',
      type: 'slug',
      options: { source: 'placeName' },
      description: 'Dopo /proposal-photography-sicily/. Una volta online non si cambia senza un redirect.',
      validation: (Rule) => Rule.required(),
    }),
    // Il nome è già sopra; le recensioni questa pagina non le mostra
    ...proposalPage.fields.filter((field) => !['title', 'testimonials'].includes(field.name)),
    defineField({ name: 'galleryHeading', title: 'Titolo della gallery', type: 'string', fieldset: 'gallery', description: TWO_FONTS }),
    defineField({ name: 'galleryNote', title: 'Nota sotto il titolo', type: 'text', rows: 2, fieldset: 'gallery', description: 'Dice che foto sono: sessioni di fidanzamento o proposte vere.' }),
    defineField({ name: 'investmentNote', title: 'Riga sotto i prezzi', type: 'string', fieldset: 'investment' }),
    defineField({ name: 'relatedHeading', title: 'Titolo delle storie', type: 'string', fieldset: 'relatedStories', description: TWO_FONTS }),
    defineField({ name: 'relatedIntro', title: 'Riga sotto il titolo delle storie', type: 'string', fieldset: 'relatedStories' }),
    defineField({ name: 'closingHeading', title: 'Titolo', type: 'string', fieldset: 'closing', description: TWO_FONTS }),
    defineField({ name: 'closingBody', title: 'Testo', type: 'text', rows: 3, fieldset: 'closing' }),
  ],
  preview: {
    select: { title: 'placeName', slug: 'slug.current', media: 'heroImage' },
    prepare: ({ title, slug, media }) => ({ title: title || 'Senza luogo', subtitle: `/proposal-photography-sicily/${slug ?? ''}`, media }),
  },
})
