/**
 * Dove portano i pulsanti «Reserve Your Date»: node --test scripts/enquiry-form.test.mjs
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { enquiryHref } from '../src/lib/enquiry-form.ts';

test('dove c’è il modulo si scende lì, altrove si va ai contatti', () => {
    // '/index' è la home rifatta da Vercel dopo una pubblicazione
    for (const path of ['/', '/index', '/contact', '/locations/villa-igiea-wedding-photographer', '/proposal-photography-sicily/cefalu']) {
        assert.equal(enquiryHref(path), '#enquiry-form', path);
    }
    for (const path of ['/about', '/locations', '/journal', '/journal/villa-igiea-wedding']) {
        assert.equal(enquiryHref(path), '/contact', path);
    }
});
