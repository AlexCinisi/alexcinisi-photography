/** Prove del prezzo nei dati per Google: node --test scripts/collection.test.mjs */

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COLLECTION_FALLBACK, priceDigits, resolveCollection } from '../src/lib/collection.ts';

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
