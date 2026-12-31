/** Prove del controllo sulle foto di Sanity: node --test scripts/foto.test.mjs */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hasPhoto } from '../src/lib/sanity/image.ts';

const FILE = { _type: 'reference', _ref: 'image-1111111111111111111111111111111111111111-1200x1600-jpg' };

test('una foto tolta in Studio lascia il testo alternativo, ma non è una foto', () => {
    assert.equal(hasPhoto({ _type: 'image', alt: 'Bride at Villa Igiea' }), false);
    assert.equal(hasPhoto({ _type: 'image', alt: 'Bride at Villa Igiea', asset: null }), false);
});

test('con il file c’è, anche senza testo alternativo', () => {
    assert.equal(hasPhoto({ asset: FILE, alt: 'Bride at Villa Igiea' }), true);
    assert.equal(hasPhoto({ asset: FILE }), true);
});

test('un campo mai riempito non è una foto', () => {
    assert.equal(hasPhoto(null), false);
    assert.equal(hasPhoto(undefined), false);
});
