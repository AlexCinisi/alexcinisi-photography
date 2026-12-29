import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { contaArchivio, differenze, eta } from './sanity-backup.mjs';

const cartella = mkdtempSync(join(tmpdir(), 'backup-'));
after(() => rmSync(cartella, { recursive: true }));

// Un archivio come quello di Sanity: una cartella con dentro i dati, le foto e i file
const export1 = join(cartella, 'production-export-2026');
mkdirSync(join(export1, 'images'), { recursive: true });
mkdirSync(join(export1, 'files'));
writeFileSync(join(export1, 'data.ndjson'), '{"_id":"a"}\n{"_id":"drafts.a"}\n{"_id":"b"}\n');
writeFileSync(join(export1, 'assets.json'), '{}');
writeFileSync(join(export1, 'images/uno-100x100.jpg'), 'x'.repeat(5000));
writeFileSync(join(export1, 'images/due-100x100.jpg'), 'y');
writeFileSync(join(export1, 'files/guida.pdf'), 'z');
const archivio = join(cartella, 'copia.tar.gz');
execFileSync('tar', ['-czf', archivio, '-C', cartella, 'production-export-2026']);

test("conta documenti, foto e file dentro l'archivio", async () => {
  assert.deepEqual(await contaArchivio(archivio), { documenti: 3, foto: 2, file: 1 });
});

test('un archivio tagliato a metà non passa', async () => {
  const intero = readFileSync(archivio);
  const tagliato = join(cartella, 'tagliato.tar.gz');
  writeFileSync(tagliato, intero.subarray(0, intero.length / 2));
  await assert.rejects(contaArchivio(tagliato));
});

test('dice cosa manca rispetto a Sanity', () => {
  assert.deepEqual(differenze({ documenti: 3, foto: 2 }, { documenti: 3, foto: 2 }), []);
  assert.deepEqual(differenze({ documenti: 3, foto: 2 }, { documenti: 3, foto: 1 }), ["foto: in Sanity 2, nell'archivio 1"]);
});

test('oltre i 30 giorni, o senza nessuna copia, avvisa', () => {
  const copia = { data: '2026-12-01T10:00:00Z', archivio: 'x.tar.gz' };
  assert.equal(eta(copia, new Date('2026-12-31T11:00:00Z')).vecchia, false);
  assert.equal(eta(copia, new Date('2027-01-01T11:00:00Z')).vecchia, true);
  assert.equal(eta(null).vecchia, true);
});
