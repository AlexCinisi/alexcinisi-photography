/** Prove dei dati per Google delle FAQ: node --test scripts/schema.test.mjs */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { faqPage } from '../src/lib/schema.ts';

const INTERA = { question: 'Do you travel?', answer: 'Yes, across Italy.' };

test('ogni FAQ diventa una domanda con la sua risposta, nello stesso ordine', () => {
    assert.deepEqual(faqPage([INTERA, { question: 'Do you shoot film?', answer: 'On request.' }]), {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: [
            { '@type': 'Question', name: 'Do you travel?', acceptedAnswer: { '@type': 'Answer', text: 'Yes, across Italy.' } },
            { '@type': 'Question', name: 'Do you shoot film?', acceptedAnswer: { '@type': 'Answer', text: 'On request.' } },
        ],
    });
});

test('una FAQ senza domanda o senza risposta resta fuori, le altre no', () => {
    const aMeta = [{ question: 'How much?' }, { answer: 'From Palermo.' }, { question: '', answer: 'Yes.' }, { question: 'When?', answer: '' }, {}];
    for (const faq of aMeta) {
        assert.deepEqual(faqPage([faq, INTERA]).mainEntity.map(({ name }) => name), ['Do you travel?']);
    }
});
