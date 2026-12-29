/**
 * Prove della Mappa: node --test scripts/mappa-sito.test.mjs
 * Un sito finto su 127.0.0.1, con un errore di ogni tipo.
 */

import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { after, before, test } from 'node:test';
import { findProblems, readPage, readSite, sitePath } from '../src/sanity/site-map/read-site.ts';

const SITO = 'https://alexcinisiphotography.com';
const pagina = (testo, testa = '') => `<html><head><title>Titolo &amp; prova</title>${testa}</head><body><nav><a href="/solo-menu">m</a></nav><main class="x">${testo}</main><footer><a href="/solo-menu">m</a></footer></body></html>`;

const PAGINE = {
    '/': pagina('<a href="/storie/">s</a><a href="/rotta">r</a><a class="b" href="/vecchia">v</a><a href="/call">c</a>'),
    '/storie': pagina('<a href="/">h</a><a href="/muta">m</a><a href="/privacy">p</a>'),
    '/orfana': pagina('<a href="/orfana">io</a><a href="/">h</a>'),
    '/nascosta': pagina('<a href="/storie">s</a>', '<meta name="robots" content="noindex, follow"/>'),
    '/privacy': pagina('<a href="/nascosta">n</a>', '<meta name="robots" content="noindex"/>'),
};
const RIMANDI = { '/vecchia': '/storie', '/call': 'https://example.com/altrove' };
let server;
let base;

before(async () => {
    server = createServer((req, res) => {
        if (req.url === '/muta') return req.socket.destroy();
        if (RIMANDI[req.url]) return res.writeHead(307, { location: RIMANDI[req.url] }).end();
        if (req.url === '/sitemap.xml') return res.end(['/', '/storie', '/orfana', '/nascosta'].map((p) => `<url><loc>${SITO}${p}</loc></url>`).join(''));
        const html = PAGINE[req.url];
        return res.writeHead(html ? 200 : 404).end(html);
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

test('un indirizzo del sito diventa un percorso; il resto no', () => {
    const da = (href) => sitePath(href, `${SITO}/journal/una-storia`);
    assert.equal(da('/about/'), '/about');
    assert.equal(da('altra'), '/journal/altra');
    assert.equal(da('/contact?utm=1#form'), '/contact');
    assert.equal(da('https://www.alexcinisiphotography.com/'), '/');
    assert.equal(da('/caff%C3%A8'), '/caffè');
    for (const fuori of ['https://example.com/about', 'mailto:a@b.it', 'tel:+39', '/downloads/guida.pdf', '/studio/structure', '/api/contact', '/_next/x', '/%E0%A4%A']) assert.equal(da(fuori), null, fuori);
    assert.equal(da('/studio-tour'), '/studio-tour');
});

test('di una pagina si leggono titolo, foto e link del testo, senza menu, doppioni e link a sé stessa', () => {
    const foto = 'https://cdn.sanity.io/images/x/production/a-10x20.jpg';
    const html = pagina(`<img alt="logo" src="/logo.svg"/><img style="object-position:35% 16%" srcSet="${foto}?w=640 640w" src="${foto}?w=3840&amp;q=75"/><a href="/b">1</a><a href='/b#x'>2</a><a data-x="1" href="/a">io</a>`);
    assert.deepEqual(readPage(html, `${SITO}/a`), {
        title: 'Titolo & prova', noindex: false, photo: { url: foto, x: 0.35, y: 0.16 }, linksTo: ['/b'],
    });
});

test('il giro completo trova un problema di ogni tipo', async () => {
    const pages = await readSite(base, { extra: ['/spenta'] });
    const { broken, detours, orphans, hidden } = findProblems(pages);
    const pagine = Object.fromEntries(pages.map((page) => [page.path, page]));

    assert.deepEqual(broken.map(({ from, to }) => [from.path, to.path, to.status]), [['/', '/rotta', 404], ['/storie', '/muta', 0]]);
    assert.deepEqual(detours.map(({ from, to }) => [from.path, to.path, to.redirectsTo]), [['/', '/vecchia', '/storie']]);
    assert.deepEqual(hidden.map((page) => page.path), ['/nascosta']);
    // /nascosta è linkata solo da /privacy, che non è nella sitemap: per Google resta orfana
    assert.deepEqual(orphans.map((page) => page.path), ['/orfana', '/nascosta']);
    assert.deepEqual(pagine['/storie'].linkedFrom, ['/', '/nascosta']);
    // Un rimando verso un altro sito è voluto
    assert.equal(pagine['/call'].redirectsTo, 'https://example.com/altrove');
    // Una pagina spenta che nessuno linka non è un link rotto
    assert.equal(pagine['/spenta'].status, 404);
    assert.ok(!pagine['/solo-menu'], 'i link del menu non contano');
});

test('se la sitemap non risponde si ferma, invece di dire che va tutto bene', async () => {
    await assert.rejects(readSite(`${base}/altro`), /sitemap\.xml non risponde \(404\)/);
});
