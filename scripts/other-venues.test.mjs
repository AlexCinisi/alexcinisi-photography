/** Prove delle venue proposte in fondo alle location: node --test scripts/other-venues.test.mjs */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { otherVenues } from '../src/lib/other-venues.ts';

const venue = (slug, region, hideFromOtherVenues = null) => ({ slug: { current: slug }, region, hideFromOtherVenues });
// Come in Studio, in ordine di `priority`
const VENUES = [
    venue('tonnara', 'Sicily', true), venue('igiea', 'Sicily'), venue('trabia', 'Sicily'),
    venue('monaci', 'Puglia'), venue('repos', 'Sicily'),
];
const slugs = (list) => list.map((v) => v.slug.current);

test('una venue spenta in Studio non si propone, e nessuna propone sé stessa', () => {
    for (const v of VENUES) {
        const shown = slugs(otherVenues(VENUES, v.slug.current));
        assert.equal(shown.length, 3);
        assert.ok(!shown.includes('tonnara'));
        assert.ok(!shown.includes(v.slug.current));
    }
});

test('ogni venue aperta compare almeno in una pagina', () => {
    const shown = new Set(VENUES.flatMap((v) => slugs(otherVenues(VENUES, v.slug.current))));
    assert.deepEqual([...shown].sort(), ['igiea', 'monaci', 'repos', 'trabia']);
});

test('prima la stessa regione, poi le altre, nell’ordine di Studio', () => {
    assert.deepEqual(slugs(otherVenues(VENUES, 'igiea')), ['trabia', 'repos', 'monaci']);
    assert.deepEqual(slugs(otherVenues(VENUES, 'monaci')), ['igiea', 'trabia', 'repos']);
});

test('riaccesa in Studio torna, e un elenco vuoto non rompe la pagina', () => {
    const reopened = VENUES.map((v) => ({ ...v, hideFromOtherVenues: false }));
    assert.deepEqual(slugs(otherVenues(reopened, 'igiea')), ['tonnara', 'trabia', 'repos']);
    assert.deepEqual(otherVenues([], 'igiea'), []);
});
