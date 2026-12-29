import assert from 'node:assert/strict';
import { test } from 'node:test';
import { giudica, MARGINE, MISURE } from './peso.mjs';

test('una pagina sotto il tetto e senza foto estranee passa', () => {
  assert.deepEqual(giudica({ kb: 900, tetto: 910, estranee: 0 }), []);
  assert.deepEqual(giudica({ kb: 910, tetto: 910, estranee: 0 }), []);
});

test('una pagina sopra il tetto si ferma, e dice di quanto', () => {
  assert.deepEqual(giudica({ kb: 950, tetto: 910, estranee: 0 }), ['40 KB sopra il tetto']);
});

test('una foto di un\'altra pagina ferma anche una pagina leggera', () => {
  assert.deepEqual(giudica({ kb: 100, tetto: 910, estranee: 3 }), ['3 foto di altre pagine']);
});

test('il difetto del 28/12 resta sopra il tetto dal computer, pagina per pagina', () => {
  // KB misurati il 29/12 prima delle correzioni. Contact passa di poco: lì lo vede il controllo sulle foto.
  const prima = {
    '/': 1489,
    '/locations/villa-igiea-wedding-photographer': 1521,
    '/journal/villa-igiea-wedding': 2441,
    '/proposal-photography-sicily': 1195,
    '/about': 1240,
    '/getting-married-in-sicily': 1178,
    '/locations': 2365,
  };
  for (const [percorso, kb] of Object.entries(prima)) {
    assert.ok(giudica({ kb, tetto: Math.round(MISURE[percorso][1] * MARGINE), estranee: 0 }).length, percorso);
  }
});
