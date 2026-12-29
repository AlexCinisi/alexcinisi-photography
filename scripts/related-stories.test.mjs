/** Prove delle storie consigliate: node --test scripts/related-stories.test.mjs */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nextStories } from '../src/lib/related-stories.ts';

const story = (slug, category) => ({ slug: { current: slug }, category });
const STORIES = [
    story('p1', 'engagement'), story('p2', 'engagement'), story('w1', 'wedding'),
    story('w2', 'wedding'), story('p3', 'engagement'), story('w3', 'wedding'),
    story('w4', 'wedding'), story('w5', 'wedding'), story('w6', 'wedding'),
];
const slugs = (list) => list.map((s) => s.slug.current);

test('ogni storia riceve esattamente due link e non manda mai a sé stessa', () => {
    const received = {};
    for (const s of STORIES) {
        const next = slugs(nextStories(STORIES, s.slug.current));
        assert.equal(new Set(next).size, 2);
        assert.ok(!next.includes(s.slug.current));
        for (const n of next) received[n] = (received[n] || 0) + 1;
    }
    assert.deepEqual(Object.values(received), STORIES.map(() => 2));
});

test('resta nella categoria, e l’ultima ricomincia dalla prima', () => {
    assert.deepEqual(slugs(nextStories(STORIES, 'w6')), ['w1', 'w2']);
    assert.deepEqual(slugs(nextStories(STORIES, 'p3')), ['p1', 'p2']);
});

test('una categoria con una storia sola si completa con le altre', () => {
    const list = [...STORIES, story('e1', 'editorial')];
    assert.deepEqual(slugs(nextStories(list, 'e1')), ['p1', 'p2']);
});

test('elenco corto o slug sconosciuto non rompono la pagina', () => {
    assert.deepEqual(nextStories([story('w1', 'wedding')], 'w1'), []);
    assert.deepEqual(nextStories(STORIES, 'non-esiste'), []);
});
