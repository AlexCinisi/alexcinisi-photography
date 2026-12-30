/**
 * Prove di «Bozze da pubblicare»: node --test scripts/pubblica-bozze.test.mjs
 * Con un client finto: niente arriva a Sanity.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { publishDrafts } from '../src/sanity/drafts/publish-drafts.ts';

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
