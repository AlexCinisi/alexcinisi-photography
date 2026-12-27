import { defineType, defineField } from 'sanity';

// Solo recensioni reali e verificabili, copiate dalla fonte (Wezoree, matrimonio.com, Google…).
// Il sito non mostra recensioni senza fonte: è una regola, non una preferenza.
export default defineType({
    name: 'testimonial',
    title: 'Recensione',
    type: 'document',
    fields: [
        defineField({ name: 'coupleName', title: 'Nome come pubblicato nella recensione', type: 'string', validation: (Rule) => Rule.required(), description: 'Es. "Gaia V." — esattamente come compare sulla piattaforma.' }),
        defineField({ name: 'quote', title: 'Testo', type: 'text', rows: 5, validation: (Rule) => Rule.required(), description: 'Testo della recensione. Se lo traduci, traduzione fedele: puoi accorciare solo con [...] e senza cambiare il senso.' }),
        defineField({ name: 'translatedFrom', title: 'Tradotto da', type: 'string', options: { list: ['Italian', 'German', 'French', 'Spanish'] }, description: 'Lascia vuoto se il testo è nella lingua originale. Resta qui come promemoria, sul sito non si vede.' }),
        defineField({ name: 'source', title: 'Piattaforma', type: 'string', options: { list: ['Wezoree', 'matrimonio.com', 'Google', 'Airbnb'] }, validation: (Rule) => Rule.required() }),
        defineField({ name: 'sourceUrl', title: 'Link alla fonte', type: 'url', validation: (Rule) => Rule.required().uri({ scheme: ['https'] }), description: 'Pagina pubblica dove si legge la recensione.' }),
        defineField({ name: 'reviewDate', title: 'Data della recensione', type: 'date', validation: (Rule) => Rule.required() }),
        defineField({ name: 'rating', title: 'Voto', type: 'number', validation: (Rule) => Rule.min(1).max(5), description: 'Solo se la piattaforma lo mostra.' }),
        defineField({ name: 'location', title: 'Venue / luogo', type: 'string', description: 'Solo se sei certo della venue di quel matrimonio. Altrimenti vuoto.' }),
        defineField({ name: 'country', title: 'Paese della coppia', type: 'string' }),
        defineField({ name: 'countryFlag', title: 'Bandiera (emoji)', type: 'string' }),
        defineField({ name: 'featured', title: 'In evidenza (home e About)', type: 'boolean', initialValue: false, description: 'Accendine 6: le 3 più recenti vanno in home, le 3 dopo in About.' }),
    ],
    preview: {
        select: { title: 'coupleName', subtitle: 'source', date: 'reviewDate' },
        prepare: ({ title, subtitle, date }) => ({ title, subtitle: [subtitle, date].filter(Boolean).join(' · ') }),
    },
});
