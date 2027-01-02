/**
 * Prove di «Bozze da pubblicare»: node --test scripts/pubblica-bozze.test.mjs
 * Con un client finto: niente arriva a Sanity.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { evaluate, parse } from 'groq-js';
import { draftsQuery } from '../src/lib/sanity/queries.ts';
import { SINGLETON_TYPES } from '../src/sanity/page-paths.ts';
import { draftErrors, publishDrafts } from '../src/sanity/drafts/publish-drafts.ts';

const bozza = (id, altro) => ({ id: `drafts.${id}`, rev: `rev-${id}`, name: id, ...altro });

test('pubblica solo le bozze ricevute, e solo nella versione controllata', async () => {
    const azioni = [];
    const esiti = await publishDrafts({ action: async (azione) => azioni.push(azione) }, [bozza('a', { publishedRev: 'online-a' }), bozza('b')]);
    assert.deepEqual(azioni, [
        { actionType: 'sanity.action.document.publish', draftId: 'drafts.a', publishedId: 'a', ifDraftRevisionId: 'rev-a', ifPublishedRevisionId: 'online-a' },
        { actionType: 'sanity.action.document.publish', draftId: 'drafts.b', publishedId: 'b', ifDraftRevisionId: 'rev-b' },
    ]);
    assert.ok(esiti.every(({ problem }) => problem === undefined));
});

test('una bozza rifiutata non ferma le altre, e si sa quale e perché', async () => {
    const action = async ({ publishedId }) => {
        if (publishedId === 'cambiata') throw Object.assign(new Error('conflict'), { statusCode: 409 });
        if (publishedId === 'vietata') throw new Error('Insufficient permissions');
    };
    const esiti = await publishDrafts({ action }, [bozza('cambiata'), bozza('vietata'), bozza('buona')]);
    assert.deepEqual(esiti.map(({ draft, problem }) => [draft.name, problem]), [
        ['cambiata', 'è cambiata dopo il controllo: riguardala e riprova'],
        ['vietata', 'Insufficient permissions'],
        ['buona', undefined],
    ]);
});

test('una bozza di un tipo tolto dallo Studio ha un errore, anche se Sanity non segnala niente', () => {
    const errori = draftErrors(undefined, [], String, false);
    assert.equal(errori.length, 1);
    assert.match(errori[0], /non esiste più nello Studio/);
});

test('un tipo che c’è ha solo gli errori di Sanity, con il nome del campo', () => {
    const tipo = { name: 'homePage' };
    const avvisi = [
        { level: 'error', message: 'Required', path: ['title'] },
        { level: 'error', message: 'Documento incompleto', path: [] },
        { level: 'warning', message: 'Troppo lungo', path: ['title'] },
    ];
    assert.deepEqual(draftErrors(tipo, [], String, false), []);
    assert.deepEqual(draftErrors(tipo, avvisi, (path) => path.join(), false), ['title: Required', 'Documento incompleto']);
});

/** Gli errori di ogni bozza, per id, con la lettura vera eseguita su documenti finti. */
async function erroriPerBozza(documenti) {
    const dataset = documenti.map(([_id, _type]) => ({ _id, _type, _rev: `rev-${_id}`, _updatedAt: '2027-01-02T00:00:00Z' }));
    const params = { singletonTypes: SINGLETON_TYPES };
    const righe = await (await evaluate(parse(draftsQuery, { params }), { dataset, params })).get();
    return Object.fromEntries(righe.map(({ doc, isDouble }) => [doc._id, draftErrors({ name: doc._type }, [], String, isDouble)]));
}

test('la bozza mai pubblicata di una pagina unica che online ha già un altro documento non si pubblica', async () => {
    for (const tipo of SINGLETON_TYPES) {
        const errori = await erroriPerBozza([['online', tipo], ['drafts.doppia', tipo]]);
        assert.equal(errori['drafts.doppia'].length, 1, tipo);
        assert.match(errori['drafts.doppia'][0], /Online ce n'è già un altro/);
    }
});

test('le altre bozze restano pubblicabili', async () => {
    const errori = await erroriPerBozza([
        // Pagina unica non ancora online: un'altra bozza e una versione in programma non contano
        ['drafts.lusso', 'adsLuxuryPage'], ['drafts.lusso-2', 'adsLuxuryPage'], ['versions.r1.lusso', 'adsLuxuryPage'],
        // Modifica di un documento già online, anche se ce n'è un secondo
        ['home', 'homePage'], ['drafts.home', 'homePage'], ['home-2', 'homePage'],
        // Una collezione ha tanti documenti
        ['storia', 'journalPost'], ['drafts.storia-nuova', 'journalPost'],
    ]);
    assert.deepEqual(errori, { 'drafts.lusso': [], 'drafts.lusso-2': [], 'drafts.home': [], 'drafts.storia-nuova': [] });
});
