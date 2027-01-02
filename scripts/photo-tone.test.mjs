/** Prove del colore del menu sulla foto: node --test scripts/photo-tone.test.mjs */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deflateSync } from 'node:zlib';
import { readPng, toneFor } from '../src/lib/photo-tone.ts';

const screens = [[1000, 500]];
const boxes = [{ left: 50, top: 20, width: 140, height: 30 }, { right: 50, top: 20, width: 30, height: 20 }];
const center = [0.5, 0.5];

/** Una foto 100×50: `paint` dà il grigio di ogni pixel */
const photo = (paint) => {
    const data = new Uint8Array(100 * 50 * 3);
    for (let y = 0; y < 50; y++) for (let x = 0; x < 100; x++) data.fill(paint(x, y), (y * 100 + x) * 3, (y * 100 + x) * 3 + 3);
    return { width: 100, height: 50, channels: 3, data };
};

test('cielo chiaro: menu scuro; foto scura: menu chiaro', () => {
    assert.equal(toneFor(photo(() => 230), screens, boxes, center), 'dark');
    assert.equal(toneFor(photo(() => 40), screens, boxes, center), 'light');
});

test('chiaro sotto il logo e scuro sotto le righe: nessun colore, resta il velo', () => {
    assert.equal(toneFor(photo((x) => (x < 50 ? 240 : 20)), screens, boxes, center), undefined);
});

test('conta solo la parte di foto che si vede: in alto, non in basso', () => {
    assert.equal(toneFor(photo((x, y) => (y < 10 ? 240 : 10)), screens, boxes, center), 'dark');
});

test('su uno schermo verticale conta il punto scelto nella foto', () => {
    const half = photo((x) => (x < 50 ? 240 : 20));
    const tall = [[200, 500]];
    const box = [{ left: 20, top: 20, width: 60, height: 20 }];
    assert.equal(toneFor(half, tall, box, [0, 0.5]), 'dark');
    assert.equal(toneFor(half, tall, box, [1, 0.5]), 'light');
});

test('dove il testo ha la sua ombra il menu non diventa mai scuro', () => {
    assert.equal(toneFor(photo(() => 230), screens, boxes, center, true), undefined);
    assert.equal(toneFor(photo(() => 40), screens, boxes, center, true), 'light');
});

test('legge i cinque filtri di un PNG', () => {
    // 2×5 in RGB, ogni riga con un filtro diverso; i pixel di arrivo sono questi
    const rows = [[10, 20, 30, 40, 50, 60], [15, 25, 35, 45, 55, 65], [5, 15, 25, 35, 45, 55], [90, 80, 70, 60, 50, 40], [200, 100, 0, 250, 150, 50]];
    const paeth = (a, b, c) => {
        const [pa, pb, pc] = [b - c, a - c, a + b - 2 * c].map(Math.abs);
        return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
    };
    const raw = rows.flatMap((row, y) => [y, ...row.map((v, x) => {
        const a = x >= 3 ? row[x - 3] : 0;
        const b = y ? rows[y - 1][x] : 0;
        const c = y && x >= 3 ? rows[y - 1][x - 3] : 0;
        return (v - [0, a, b, (a + b) >> 1, paeth(a, b, c)][y] + 256) % 256;
    })]);
    const chunk = (name, body) => {
        const head = Buffer.alloc(4);
        head.writeUInt32BE(body.length);
        return Buffer.concat([head, Buffer.from(name, 'latin1'), body, Buffer.alloc(4)]);
    };
    const size = Buffer.from([0, 0, 0, 2, 0, 0, 0, 5, 8, 2, 0, 0, 0]);
    const file = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', size), chunk('IDAT', deflateSync(Buffer.from(raw))), chunk('IEND', Buffer.alloc(0))]);
    assert.deepEqual([...readPng(file).data], rows.flat());
});
