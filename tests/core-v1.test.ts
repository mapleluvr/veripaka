import test, { type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, mkdir, writeFile, access } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
const modulePath = '../src/core/index.js';
const core = () => import(modulePath);
async function fixture(t: TestContext) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'veripaka-v1-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  return root;
}
const read = async (file: string) => JSON.parse(await readFile(file, 'utf8'));

test('run input rejects lossy JSON before allocating a directory or performing work', async t => {
  const { withRun } = await core();
  const root = await fixture(t);
  for (const [index, inputs] of [{ score: NaN }, { date: new Date() }, { missing: undefined }, { n: 1n }].entries()) {
    const directory = path.join(root, String(index));
    await assert.rejects(withRun({ directory, scenario: 'json', inputs }, async () => { assert.fail('invalid input must precede effects'); }));
    await assert.rejects(access(directory));
  }
});

test('a completed run rejects stale writes and late cleanup registrations', async t => {
  const { withRun } = await core();
  const root = await fixture(t);
  let saved: any;
  await withRun({ directory: path.join(root, 'run'), scenario: 'lifecycle' }, async (run: any) => { saved = run; });
  await assert.rejects(saved.json('late', 1), /closed|ended/i);
  await assert.rejects(saved.step('late', async () => {}), /closed|ended/i);
  assert.throws(() => saved.onCleanup('late', async () => {}), /closed|ended/i);
});

test('external files are copied independently and notes stay associated with the actual step', async t => {
  const { withRun } = await core();
  const root = await fixture(t);
  const source = path.join(root, 'source.txt');
  await writeFile(source, 'original');
  const directory = path.join(root, 'run');
  const report = await withRun({ directory, scenario: 'import' }, async (run: any) => {
    await run.step('capture', async () => {
      await run.importFile('external', source, { mediaType: 'text/plain', filename: 'external.txt' });
      await run.note('Observed response; interpretation remains open.', { observation: 'external' });
    });
  });
  await writeFile(source, 'changed');
  assert.equal(await readFile(path.join(directory, report.artifacts[0].file), 'utf8'), 'original');
  assert.equal(report.notes[0].step, report.steps[0].instance);
  assert.equal(report.notes[0].message, 'Observed response; interpretation remains open.');
});

test('record persistence errors remain visible even when the caller catches the file error', async t => {
  const { withRun } = await core();
  const root = await fixture(t);
  const directory = path.join(root, 'run');
  const effect = path.join(root, 'cleaned');
  const report = await withRun({ directory, scenario: 'write-error' }, async (run: any) => {
    run.onCleanup('marker', () => writeFile(effect, 'yes'));
    await rm(path.join(directory, 'record.json'));
    await mkdir(path.join(directory, 'record.json'));
    await assert.rejects(run.json('captured', 1));
    await rm(path.join(directory, 'record.json'), { recursive: true });
  });
  assert.equal(report.execution.status, 'failed');
  assert.ok(report.recording.errors.length > 0);
  assert.equal(await readFile(effect, 'utf8'), 'yes');
});

test('inspection and selected export use only verified files and survive moving away from the source', async t => {
  const api = await core();
  const root = await fixture(t);
  const source = path.join(root, 'source');
  await api.withRun({ directory: source, scenario: 'export' }, async (run: any) => {
    await run.json('keep', 1); await run.json('private', 2);
  });
  await api.exportCollection({ from: source, to: path.join(root, 'export'), ids: ['keep'] });
  await rm(source, { recursive: true });
  const inspection = await api.inspectCollection(path.join(root, 'export'));
  assert.equal(inspection.integrity, 'verified');
  assert.deepEqual(inspection.artifacts.map((a: any) => a.id), ['keep']);
  const exported = await read(path.join(root, 'export/record.json'));
  assert.equal(exported.exported.selection[0], 'keep');
  const bytes = path.join(root, 'export', exported.artifacts[0].file);
  await writeFile(bytes, '9');
  const damaged = await api.inspectCollection(path.join(root, 'export'));
  assert.equal(damaged.integrity, 'mismatch');
  await assert.rejects(api.exportCollection({ from: path.join(root, 'export'), to: path.join(root, 'broken') }));
});

test('built-in JSON comparison ignores object order but exposes values, selected observations and missing files', async t => {
  const api = await core();
  const root = await fixture(t);
  await api.withRun({ directory: path.join(root, 'before'), scenario: 'compare' }, async (run: any) => {
    await run.json('json', { a: 1, b: 2 }); await run.json('other', 7);
  });
  await api.createReference({ from: path.join(root, 'before'), to: path.join(root, 'reference'), reason: 'Example from the initial flow.' });
  await api.withRun({ directory: path.join(root, 'after'), scenario: 'compare' }, async (run: any) => {
    await run.json('json', { b: 2, a: 1 }); await run.json('other', 8);
  });
  const result = await api.compareCollections({ current: path.join(root, 'after'), reference: path.join(root, 'reference'), directory: path.join(root, 'analysis'), ids: ['json'], method: api.jsonValues });
  assert.equal(result.changed, 0);
  assert.deepEqual(result.observations.map((x: any) => x.id), ['json']);
  const manifest = await read(path.join(root, 'reference/reference.json'));
  assert.equal(manifest.reason, 'Example from the initial flow.');
});

test('a stored record whose step is still running cannot be used as an ended capture', async t => {
  const api = await core();
  const root = await fixture(t);
  const source = path.join(root, 'source');
  await api.withRun({ directory: source, scenario: 'unfinished' }, async (run: any) => { await run.json('first', 1); });
  const file = path.join(source, 'record.json');
  const record = await read(file);
  record.steps.push({ id: 'lost', instance: '1', status: 'running', startedAt: record.startedAt });
  await writeFile(file, JSON.stringify(record));
  await assert.rejects(api.createReference({ from: source, to: path.join(root, 'reference') }), /running|unfinished/i);
});

test('a damaged unpaired observation is a file failure rather than an innocent missing position', async t => {
  const api = await core(); const root = await fixture(t);
  await api.withRun({ directory: path.join(root, 'before'), scenario: 'damage' }, async (run: any) => { await run.json('first', 1); });
  await api.createReference({ from: path.join(root, 'before'), to: path.join(root, 'reference') });
  await api.withRun({ directory: path.join(root, 'after'), scenario: 'damage' }, async (run: any) => { await run.json('first', 1); await run.json('extra', 2); });
  await rm(path.join(root, 'after/artifacts/extra.json'));
  const result = await api.compareCollections({ current: path.join(root, 'after'), reference: path.join(root, 'reference'), directory: path.join(root, 'analysis'), method: api.jsonValues });
  assert.equal(result.status, 'failed');
  assert.equal(result.observations.find((x: any) => x.id === 'extra').status, 'failed');
  assert.equal(result.observations.find((x: any) => x.id === 'first').status, 'unchanged');
});

test('artifact filenames can be portable names with spaces and collection readers accept what the writer creates', async t => {
  const api = await core(); const root = await fixture(t);
  await api.withRun({ directory: path.join(root, 'run'), scenario: 'names' }, async (run: any) => { await run.json('screen:1', 1, { filename: 'screen one.json' }); });
  await api.createReference({ from: path.join(root, 'run'), to: path.join(root, 'reference') });
  assert.equal((await api.inspectCollection(path.join(root, 'reference'))).integrity, 'verified');
});

test('inspection and export preserve failure reasons and cleanup diagnostics', async t => {
  const api = await core(); const root = await fixture(t);
  const source = path.join(root, 'source');
  await api.withRun({ directory: source, scenario: 'failed-record' }, async (run: any) => {
    run.onCleanup('bad', async () => { throw new Error('cleanup unavailable'); });
    await run.json('first', 1); throw new Error('operation interrupted');
  });
  const report = await api.inspectCollection(source);
  assert.equal(report.record.execution.error, 'operation interrupted');
  assert.equal(report.record.cleanup.errors[0].error, 'cleanup unavailable');
  await api.exportCollection({ from: source, to: path.join(root, 'export') });
  const exported = await read(path.join(root, 'export/record.json'));
  assert.equal(exported.execution.error, 'operation interrupted');
});

test('nested tool errors retain their cause and code without looping on cyclic causes', async t => {
  const api = await core(); const root = await fixture(t);
  const cause = Object.assign(new Error('socket closed'), { code: 'ECONNRESET' });
  const error = new Error('fetch failed', { cause });
  const report = await api.withRun({ directory: path.join(root, 'failure'), scenario: 'diagnostic' }, async (run: any) => {
    await run.step('request', async () => { throw error; });
  });
  assert.match(report.execution.error, /fetch failed.*ECONNRESET.*socket closed/);
  assert.equal(report.steps[0].error, report.execution.error);
  const cyclic = new Error('cycle'); (cyclic as any).cause = cyclic;
  const loop = await api.withRun({ directory: path.join(root, 'cycle'), scenario: 'diagnostic' }, async () => { throw cyclic; });
  assert.match(loop.execution.error, /cycle/);
});

test('inspection can read partial files during a live run without allowing them to become a reference', async t => {
  const api = await core(); const root = await fixture(t);
  const directory = path.join(root, 'live');
  const report = await api.withRun({ directory, scenario: 'live' }, async (run: any) => {
    await run.json('first', 1);
    const view = await api.inspectCollection(directory);
    assert.equal(view.record.execution.status, 'running');
    assert.equal(view.integrity, 'verified');
    await assert.rejects(api.createReference({ from: directory, to: path.join(root, 'reference') }), /finish/i);
  });
  assert.equal(report.execution.status, 'completed');
});
