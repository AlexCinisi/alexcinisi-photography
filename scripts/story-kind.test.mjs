/** Prove delle frasi di riserva delle storie: node --test scripts/story-kind.test.mjs */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { storyFallbacks } from '../src/lib/story-kind.ts';

const texts = (category) => {
    const t = storyFallbacks(category, 'A & B', 'Palermo');
    return { ...t, photoName: t.photoName(1) };
};

test('i matrimoni tengono le frasi di prima', () => {
    assert.deepEqual(texts('wedding'), {
        metaDescription: "A & B's wedding at Palermo. Luxury destination wedding photography by Alex Cinisi.",
        articleDescription: "A & B's wedding at Palermo",
        heroAlt: 'A & B wedding at Palermo',
        galleryName: 'A & B Wedding Gallery',
        galleryDescription: 'Wedding photography gallery from Palermo',
        photoName: 'A & B wedding photo 1',
        photoDescription: 'Wedding photography at Palermo',
    });
});

test('fidanzamenti e proposte dicono Engagement, mai Wedding', () => {
    assert.deepEqual(texts('engagement'), {
        metaDescription: "A & B's engagement at Palermo. Luxury destination engagement photography by Alex Cinisi.",
        articleDescription: "A & B's engagement at Palermo",
        heroAlt: 'A & B engagement at Palermo',
        galleryName: 'A & B Engagement Gallery',
        galleryDescription: 'Engagement photography gallery from Palermo',
        photoName: 'A & B engagement photo 1',
        photoDescription: 'Engagement photography at Palermo',
    });
});

test('le altre categorie non dicono né l’una né l’altra', () => {
    for (const category of ['editorial', 'travel', 'bts']) {
        assert.deepEqual(texts(category), {
            metaDescription: 'A & B at Palermo. Luxury destination photography by Alex Cinisi.',
            articleDescription: 'A & B at Palermo',
            heroAlt: 'A & B at Palermo',
            galleryName: 'A & B Gallery',
            galleryDescription: 'Photography gallery from Palermo',
            photoName: 'A & B photo 1',
            photoDescription: 'Photography at Palermo',
        });
    }
});
