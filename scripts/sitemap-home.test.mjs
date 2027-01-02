/**
 * Data della home nella sitemap: node --test scripts/sitemap-home.test.mjs
 * Le letture vere, eseguite su documenti finti.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { evaluate, parse } from 'groq-js';
import {
    featuredJournalPostsQuery,
    featuredPortfolioQuery,
    featuredTestimonialsQuery,
    homepageLocationsQuery,
    sitemapDatesQuery,
} from '../src/lib/sanity/queries.ts';

const VECCHIA = '2026-01-01T00:00:00Z';
const NUOVA = '2026-12-01T00:00:00Z';

const doc = (_id, _type, altro) => ({ _id, _type, _updatedAt: VECCHIA, ...altro });
const molti = (n, crea) => Array.from({ length: n }, (_, i) => crea(i + 1, String(i + 1).padStart(2, '0')));

// Per ogni elenco con un limite, un documento in più: quello che la home non mostra
const DATASET = [
    doc('home', 'homePage'),
    doc('impostazioni', 'siteSettings'),
    ...molti(13, (order, n) => doc(`foto-${n}`, 'portfolioItem', { featured: true, order, coupleName: `foto-${n}` })),
    ...molti(4, (i, n) => doc(`recensione-${n}`, 'testimonial', { featured: true, sourceUrl: 'https://example.com', reviewDate: `2026-01-${30 - i}`, coupleName: `recensione-${n}` })),
    ...molti(7, (order, n) => doc(`storia-${n}`, 'journalPost', { featured: true, order })),
    doc('location', 'locationPage', { showOnHomepage: true, priority: 1 }),
    doc('foto-esclusa', 'portfolioItem', { featured: false, order: 0 }),
    doc('recensione-senza-fonte', 'testimonial', { featured: true, reviewDate: '2026-02-01' }),
    doc('storia-non-in-evidenza', 'journalPost', { featured: false, order: 0 }),
    doc('location-fuori-home', 'locationPage', { showOnHomepage: false, priority: 0 }),
    doc('about', 'aboutPage'),
];

const leggi = async (query, dataset) => (await evaluate(parse(query), { dataset })).get();

/** La data della home quando l'unico documento cambiato è `id`. */
async function dataHome(id) {
    const dataset = DATASET.map((d) => (d._id === id ? { ...d, _updatedAt: NUOVA } : d));
    return (await leggi(sitemapDatesQuery, dataset)).home;
}

/** Gli id di quello che le letture della home restituiscono davvero. */
async function mostrati() {
    const [foto, recensioni, storie, location] = await Promise.all(
        [featuredPortfolioQuery, featuredTestimonialsQuery, featuredJournalPostsQuery, homepageLocationsQuery].map((q) => leggi(q, DATASET)),
    );
    // Foto e recensioni non leggono l'_id: nei documenti finti coupleName è uguale all'id
    return new Set(['home', 'impostazioni', ...[...foto, ...recensioni].map((r) => r.coupleName), ...[...storie, ...location].map((r) => r._id)]);
}

test('la data della home segue ogni documento che la home mostra, e nessun altro', async () => {
    const inHome = await mostrati();
    assert.equal(inHome.size, 2 + 12 + 3 + 6 + 1);
    for (const { _id } of DATASET) {
        assert.equal(await dataHome(_id), inHome.has(_id) ? NUOVA : VECCHIA, _id);
    }
});
