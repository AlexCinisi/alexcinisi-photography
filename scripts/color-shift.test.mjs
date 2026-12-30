/** Prove del cambio di colore della home: node --test scripts/color-shift.test.mjs */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { blockDarkness, isSettled, reachAt, START, stepShift, toneAt } from '../src/lib/color-shift.ts';

/** Scorre fra i punti dati, `each` secondi per tratto, poi sta fermo un secondo e mezzo. */
function scroll(points, { fps = 60, each = 0.5, from = stepShift(START, points[0], 0, 0) } = {}) {
    let shift = from;
    const shown = [shift.shown];
    const push = (reach, idle) => shown.push((shift = stepShift(shift, reach, 1 / fps, idle)).shown);
    for (let p = 1; p < points.length; p++) {
        const n = Math.round(each * fps);
        for (let i = 1; i <= n; i++) push(points[p - 1] + (points[p] - points[p - 1]) * (i / n), 0);
    }
    for (let i = 1; i <= 1.5 * fps; i++) push(points.at(-1), i / fps);
    return { shift, shown };
}
const jump = (shown) => Math.max(...shown.slice(1).map((v, i) => Math.abs(v - shown[i])));
const goesBack = (shown) => shown.some((v, i) => i > 0 && v < shown[i - 1] - 1e-9);

test('il confine fra le sezioni dice a che punto è il cambio', () => {
    assert.equal(reachAt(0.9, 0.7, 0.05), 0);
    assert.equal(reachAt(0, 0.7, 0.05), 1);
    assert.ok(Math.abs(reachAt(0.45, 0.6, 0.3) - 0.5) < 1e-9);
});

test('fermo a metà finisce da solo, senza tornare indietro', () => {
    for (const stop of [0.2, 0.4, 0.5, 0.8]) {
        const { shift, shown } = scroll([0, stop]);
        assert.equal(shift.shown, 1, `fermo a ${stop}`);
        assert.ok(isSettled(shift));
        assert.ok(!goesBack(shown));
    }
});

test('ripartendo dopo la sosta il colore non torna grigio', () => {
    const { shift } = scroll([0, 0.4]);
    assert.ok(!goesBack(scroll([0.4, 1], { from: shift }).shown));
});

test('risalendo torna al colore di prima, e un tocco leggero non fa partire niente', () => {
    const dark = stepShift(START, 1, 0, 0);
    assert.equal(scroll([1, 0.6], { from: dark }).shift.shown, 0);
    assert.equal(scroll([0, 0.1]).shift.shown, 0);
    assert.equal(scroll([1, 0.9], { from: dark }).shift.shown, 1);
});

test('un tremolio del dito, o la pagina che si assesta, non ribalta il verso', () => {
    assert.equal(scroll([0, 0.5, 0.47]).shift.shown, 1);
    assert.equal(scroll([1, 0.5, 0.53], { from: stepShift(START, 1, 0, 0) }).shift.shown, 0);
    assert.equal(scroll([0, 0.6, 0.4]).shift.shown, 0, 'chi risale davvero torna indietro');
});

test('anche col dito velocissimo il salto resta sotto il 12%, uguale a 60 e a 120 Hz', () => {
    assert.ok(jump(scroll([0, 1], { each: 0.03 }).shown) < 0.12);
    const at = (fps) => scroll([0, 1], { fps }).shown[Math.round(0.3 * fps)];
    assert.ok(Math.abs(at(60) - at(120)) < 0.03);
});

test('il blocco nero comincia col primo cambio e finisce col secondo', () => {
    assert.equal(blockDarkness(0, 0), 0);
    assert.equal(blockDarkness(1, 0), 1);
    assert.equal(blockDarkness(1, 1), 0);
    assert.equal(blockDarkness(0, 1), 0, 'mai sotto zero, qualunque dei due si legga per primo');
});

const css = readFileSync(new URL('../src/app/globals.css', import.meta.url), 'utf8');
const rgb = (token) => css.match(new RegExp(`--${token}: #(\\w{6});`))[1].match(/../g).map((h) => parseInt(h, 16));
const light = (c) => {
    const [r, g, b] = c.map((v) => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

test('logo e righe del menu si leggono sul vetro, anche sopra una foto bianca', () => {
    const glass = Number(css.match(/opacity: min\(var\(--shift, 0\), (\.\d+)\)/)[1]);
    const mark = { light: rgb('black'), dark: rgb('white') };
    for (let d = 0; d <= 1; d += 0.005) {
        const back = rgb('white').map((v, i) => v + (rgb('warm-black')[i] - v) * Math.min(d, glass));
        const [a, b] = [light(back), light(mark[toneAt(d)])].sort((x, y) => y - x);
        const contrast = (a + 0.05) / (b + 0.05);
        assert.ok(contrast > (d === 0 || d > glass ? 4.5 : 3.9), `a ${Math.round(d * 100)}% il contrasto è ${contrast.toFixed(2)}`);
    }
});

test('i testi si leggono in ogni momento del cambio: contrasto sopra 4,3', () => {
    const text = { light: rgb('black'), dark: rgb('white') };
    for (let d = 0; d <= 1; d += 0.005) {
        const back = rgb('pearl').map((v, i) => v + (rgb('warm-black')[i] - v) * d);
        const [a, b] = [light(back), light(text[toneAt(d)])].sort((x, y) => y - x);
        assert.ok((a + 0.05) / (b + 0.05) > 4.3, `a ${Math.round(d * 100)}% il contrasto è ${((a + 0.05) / (b + 0.05)).toFixed(2)}`);
    }
});
