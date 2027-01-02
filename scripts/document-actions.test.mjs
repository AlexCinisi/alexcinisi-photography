/**
 * Prove dei menu dello Studio: node --test scripts/document-actions.test.mjs
 * Il `sanity.config.ts` vero, con azioni finte: niente arriva a Sanity.
 */

import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { caricaSchemi } from './sanity-bozze-schema.mjs';

const modulo = (codice) => ({ url: `data:text/javascript,${encodeURIComponent(codice)}`, shortCircuit: true });
// Gli strumenti dello Studio sono schermate React: qui non servono
const FINTI = {
    sanity: 'export const defineConfig=x=>x;export const defineType=x=>x;export const defineField=x=>x;export const defineArrayMember=x=>x;',
    'sanity/structure': 'export const structureTool=x=>x;',
    './src/sanity/drafts': 'export const draftsTool={};',
    './src/sanity/site-map': 'export const siteMapTool={};',
};

async function caricaConfig() {
    const agganci = registerHooks({
        resolve(nome, contesto, prossimo) {
            if (FINTI[nome]) return modulo(FINTI[nome]);
            if (!nome.startsWith('.') || !contesto.parentURL?.endsWith('.ts')) return prossimo(nome, contesto);
            try {
                return prossimo(`${nome}.ts`, contesto);
            } catch {
                return prossimo(`${nome}/index.ts`, contesto);
            }
        },
    });
    try {
        return (await import('../sanity.config.ts')).default;
    } finally {
        agganci.deregister();
    }
}

const config = await caricaConfig();
const TIPI = [...(await caricaSchemi()).keys()];

const NATIVE = ['publish', 'unpublish', 'discardChanges', 'duplicate', 'delete', 'restore'];
let chiamate = [];
const native = NATIVE.map((nome) => Object.assign(() => (chiamate.push(nome), { label: nome }), { action: nome, displayName: nome }));
const senzaNome = () => ({ label: 'di un plugin' });

const azioni = (schemaType) => config.document.actions([...native, senzaNome], { schemaType });
const menu = (schemaType, documento) => azioni(schemaType).map((azione) => azione(documento)?.label).filter(Boolean);

const ONLINE = { ready: true, published: { _id: 'a' }, draft: { _id: 'drafts.a' } };
const SOLO_BOZZA = { ready: true, published: null, draft: { _id: 'drafts.a' } };
const IN_CARICAMENTO = { ready: false, published: null, draft: null };

const COLLEZIONI = ['journalPost', 'locationPage', 'proposalPlacePage', 'portfolioItem', 'testimonial'];
const PAGINE = ['homePage', 'aboutPage', 'contactPage', 'proposalPage', 'guidePage', 'siteSettings'];
const LANDING = ['adsProposalPage', 'adsLuxuryPage', 'guideLandingPage'];

const ATTESO = [
    [COLLEZIONI, ['publish', 'unpublish', 'discardChanges', 'duplicate', 'restore'], ['publish', 'unpublish', 'discardChanges', 'duplicate', 'delete', 'restore']],
    [PAGINE, ['publish', 'discardChanges', 'restore'], ['publish', 'restore']],
    [LANDING, ['publish', 'unpublish', 'discardChanges', 'restore'], ['publish', 'unpublish', 'restore']],
];

test('la tabella copre tutti i tipi dello schema: uno nuovo va deciso qui', () => {
    assert.deepEqual([...COLLEZIONI, ...PAGINE, ...LANDING].sort(), TIPI.sort());
});

for (const [tipi, online, soloBozza] of ATTESO) {
    for (const tipo of tipi) {
        test(`${tipo}: il menu da pubblicato e da non pubblicato`, () => {
            assert.deepEqual(menu(tipo, ONLINE), [...online, 'di un plugin']);
            assert.deepEqual(menu(tipo, SOLO_BOZZA), [...soloBozza, 'di un plugin']);
        });
    }
}

test('finché il documento si carica non si può né eliminare né scartare l’unica copia', () => {
    for (const tipo of TIPI) assert.ok(!menu(tipo, IN_CARICAMENTO).includes('delete'), tipo);
    for (const tipo of [...PAGINE, ...LANDING]) assert.ok(!menu(tipo, IN_CARICAMENTO).includes('discardChanges'), tipo);
});

test('le azioni sono sempre le stesse funzioni, e dentro si chiamano sempre tutte', () => {
    for (const tipo of TIPI) {
        const prima = azioni(tipo);
        azioni(tipo).forEach((azione, i) => assert.equal(azione, prima[i], tipo));
        const chiamateCon = (documento) => {
            chiamate = [];
            prima.forEach((azione) => azione(documento));
            return chiamate;
        };
        assert.deepEqual(chiamateCon(ONLINE), chiamateCon(SOLO_BOZZA), tipo);
        assert.equal(chiamate.length, prima.length - 1, tipo);
    }
});

test('il tasto destro su «Draft» non offre di scartare una pagina unica', () => {
    // Sanity mostra «Discard version» se fra le azioni c'è il nome `discardChanges`
    const nomi = (tipo) => azioni(tipo).map(({ action }) => action);
    for (const tipo of [...PAGINE, ...LANDING]) assert.ok(!nomi(tipo).includes('discardChanges'), tipo);
    for (const tipo of COLLEZIONI) assert.ok(nomi(tipo).includes('discardChanges') && nomi(tipo).includes('delete'), tipo);
});
