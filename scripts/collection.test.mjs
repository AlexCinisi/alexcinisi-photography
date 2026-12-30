/** Prove del prezzo nei dati per Google e nelle FAQ della home: node --test scripts/collection.test.mjs */

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COLLECTION_FALLBACK, costAnswer, priceDigits, resolveCollection } from '../src/lib/collection.ts';

test('in Studio il prezzo si scrive a mano: vale il primo importo, senza centesimi', () => {
    const casi = {
        '€ 2,500': '2500',
        '€2.500': '2500',
        '€ 2 500': '2500',
        '2500': '2500',
        '€ 2.500,00': '2500',
        '€2,500.00': '2500',
        '€ 2,500 – 3,500': '2500',
        'From €2,500 to €3,500': '2500',
        '€ 12,500': '12500',
    };
    for (const [scritto, atteso] of Object.entries(casi)) assert.equal(priceDigits(scritto), atteso, scritto);
});

test('con il campo vuoto in Studio resta il prezzo di riserva', () => {
    for (const vuoto of [null, undefined, {}, { collectionPrice: null }, { collectionPrice: '' }]) {
        assert.equal(resolveCollection(vuoto).price, COLLECTION_FALLBACK.price);
    }
    assert.equal(resolveCollection({ collectionPrice: '€ 3,000' }).price, '€ 3,000');
});

test('la FAQ sul costo usa le cifre di Studio', () => {
    const { price, priceRange } = resolveCollection({ collectionPrice: '€ 3,000', collectionPriceRange: 'Most couples invest between €3,000 – €4,000.' });
    const risposta = costAnswer(price, priceRange);
    assert.match(risposta, /section above is €3,000: the full wedding day/);
    assert.match(risposta, /an album\. Most couples invest between €3,000 – €4,000\. A wedding video/);
    assert.doesNotMatch(risposta, /2,500|3,500/);
});
