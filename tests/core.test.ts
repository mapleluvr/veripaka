import test, { type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, readFile, rm, writeFile, appendFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';

const coreModule = '../src/core/index.js';
async function core() {
  try { return await import(coreModule); }
  catch (error) { assert.fail(`The core must be importable by an ordinary script: ${String(error)}`); }
}
async function fixture(t: TestContext) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'veripaka-core-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  return root;
}
async function json(file: string) { return JSON.parse(await readFile(file, 'utf8')); }
async function server() {
  const app = createServer((_request, response) => response.end('available'));
  await new Promise<void>(resolve => app.listen(0, '127.0.0.1', resolve));
  const address = app.address();
  assert.ok(address && typeof address !== 'string');
  return {
    url: `http://127.0.0.1:${address.port}`,
    close: () => new Promise<void>((resolve, reject) => app.close(error => error ? reject(error) : resolve())),
  };
}
const jsonMethod = {
  id: 'json-value/1',
  options: {},
  async compare(before: { path: string }, after: { path: string }) {
    const left = await json(before.path);
    const right = await json(after.path);
    return { status: JSON.stringify(left) === JSON.stringify(right) ? 'unchanged' : 'different', details: { before: left, after: right } };
  },
};

test('a script saves JSON and binary observations and associates them with its step', async t => {
  const { withRun } = await core();
  const root = await fixture(t);
  const directory = path.join(root, 'capture');
  const report = await withRun({ directory, scenario: 'mixed', inputs: { theme: 'dark' } }, async (run: any) => {
    const value = await run.step('read', async () => {
      await run.json('settings.current', { theme: 'dark' });
      await run.file('screen.current', Buffer.from([0, 255, 1]), { mediaType: 'application/octet-stream', extension: 'bin' });
      return 7;
    });
    assert.equal(value, 7);
  });
  assert.equal(report.execution.status, 'completed');
  const saved = await json(path.join(directory, 'record.json'));
  const settings = saved.artifacts.find((item: any) => item.id === 'settings.current');
  const screen = saved.artifacts.find((item: any) => item.id === 'screen.current');
  assert.deepEqual(await json(path.join(directory, settings.file)), { theme: 'dark' });
  assert.deepEqual(await readFile(path.join(directory, screen.file)), Buffer.from([0, 255, 1]));
  assert.equal(settings.step, saved.steps[0].instance);
  assert.equal(screen.step, saved.steps[0].instance);
  assert.deepEqual(saved.inputs, { theme: 'dark' });
});

test('a failed step keeps its earlier observation, runs other cleanups and never retries a side effect', async t => {
  const { withRun } = await core();
  const root = await fixture(t);
  const effect = path.join(root, 'effect.txt');
  const cleaned = path.join(root, 'cleaned.txt');
  const report = await withRun({ directory: path.join(root, 'failed'), scenario: 'failure' }, async (run: any) => {
    run.onCleanup('owned-file', () => writeFile(cleaned, 'cleaned'));
    run.onCleanup('broken-cleanup', async () => { throw new Error('cleanup could not finish'); });
    await run.json('before', { reached: true });
    await run.step('send', async () => {
      await appendFile(effect, 'sent\n');
      throw new Error('confirmation unavailable');
    });
  });
  assert.equal(report.execution.status, 'failed');
  assert.match(report.execution.error, /confirmation unavailable/);
  assert.equal(report.cleanup.status, 'failed');
  assert.equal(await readFile(effect, 'utf8'), 'sent\n');
  assert.equal(await readFile(cleaned, 'utf8'), 'cleaned');
  assert.equal(report.artifacts.length, 1);
  assert.equal(report.steps[0].status, 'failed');
});

test('cancellation closes an owned service while leaving a borrowed service available', async t => {
  const { withRun } = await core();
  const root = await fixture(t);
  const owned = await server();
  const borrowed = await server();
  t.after(() => borrowed.close());
  const cancellation = new AbortController();
  const report = await withRun({ directory: path.join(root, 'cancelled'), scenario: 'ownership', signal: cancellation.signal }, async (run: any) => {
    run.onCleanup('owned-service', () => owned.close());
    await run.json('borrowed', { response: await (await fetch(borrowed.url)).text() });
    await run.step('cancel', async () => {
      cancellation.abort(new Error('operator cancelled'));
      run.signal.throwIfAborted();
    });
  });
  assert.equal(report.execution.status, 'interrupted');
  assert.equal(report.cleanup.status, 'completed');
  await assert.rejects(fetch(owned.url));
  assert.equal(await (await fetch(borrowed.url)).text(), 'available');
  assert.equal(report.artifacts.length, 1);
});

test('a reference survives deletion of its source run and matches observations by id instead of order or filename', async t => {
  const { withRun, createReference, compareCollections } = await core();
  const root = await fixture(t);
  const first = path.join(root, 'first');
  const reference = path.join(root, 'reference');
  await withRun({ directory: first, scenario: 'settings' }, async (run: any) => {
    await run.json('initial', { theme: 'light' });
    await run.json('saved', { theme: 'dark' });
  });
  await createReference({ from: first, to: reference });
  const manifestBefore = await readFile(path.join(reference, 'reference.json'));
  await rm(first, { recursive: true });
  const current = path.join(root, 'current');
  await withRun({ directory: current, scenario: 'settings' }, async (run: any) => {
    await run.json('saved', { theme: 'dark' }, { filename: 'different-name.json' });
    await run.json('initial', { theme: 'dark' });
  });
  const compared = await compareCollections({ current, reference, directory: path.join(root, 'analysis'), method: jsonMethod });
  assert.equal(compared.status, 'completed');
  assert.equal(compared.changed, 1);
  assert.deepEqual(compared.observations.map((item: any) => [item.id, item.status]), [['initial', 'different'], ['saved', 'unchanged']]);
  assert.deepEqual(await readFile(path.join(reference, 'reference.json')), manifestBefore);
  await assert.rejects(createReference({ from: current, to: reference }));
  assert.deepEqual(await readFile(path.join(reference, 'reference.json')), manifestBefore);
});

test('partial captures report absent positions while still comparing the positions actually obtained', async t => {
  const { withRun, createReference, compareCollections } = await core();
  const root = await fixture(t);
  const original = path.join(root, 'original');
  const reference = path.join(root, 'reference');
  await withRun({ directory: original, scenario: 'branch' }, async (run: any) => {
    await run.json('first', 1);
    await run.json('second', 2);
  });
  await createReference({ from: original, to: reference });
  const current = path.join(root, 'current');
  await withRun({ directory: current, scenario: 'branch' }, async (run: any) => {
    await run.json('first', 3);
    await run.json('extra', 4);
    throw new Error('later branch unavailable');
  });
  const result = await compareCollections({ current, reference, directory: path.join(root, 'partial'), method: jsonMethod });
  assert.equal(result.status, 'partial');
  assert.equal(result.changed, undefined);
  assert.deepEqual(result.observations.map((item: any) => [item.id, item.status]), [
    ['extra', 'missing-reference'], ['first', 'different'], ['second', 'missing-current'],
  ]);
  assert.equal(result.currentExecution, 'failed');
});

test('a missing or modified reference is an explicit comparison failure and does not discard current files', async t => {
  const { withRun, createReference, compareCollections } = await core();
  const root = await fixture(t);
  const current = path.join(root, 'current');
  await withRun({ directory: current, scenario: 'integrity' }, async (run: any) => { await run.json('first', { value: 1 }); });
  const missing = await compareCollections({ current, reference: path.join(root, 'absent'), directory: path.join(root, 'missing'), method: jsonMethod });
  assert.equal(missing.status, 'failed');
  assert.equal(missing.changed, undefined);
  const reference = path.join(root, 'reference');
  await createReference({ from: current, to: reference });
  const manifest = await json(path.join(reference, 'reference.json'));
  await writeFile(path.join(reference, manifest.artifacts[0].file), '{"value":2}');
  const changed = await compareCollections({ current, reference, directory: path.join(root, 'changed'), method: jsonMethod });
  assert.equal(changed.status, 'failed');
  assert.equal(changed.changed, undefined);
  assert.match(changed.observations[0].error, /changed|digest/i);
  assert.deepEqual(await json(path.join(current, 'record.json')).then(record => readFile(path.join(current, record.artifacts[0].file), 'utf8')).then(JSON.parse), { value: 1 });
});

test('duplicate observation identities and unsafe filenames cannot overwrite captured content', async t => {
  const { withRun } = await core();
  const root = await fixture(t);
  const directory = path.join(root, 'capture');
  const report = await withRun({ directory, scenario: 'paths' }, async (run: any) => {
    const first = await run.json('first', { keep: true });
    await assert.rejects(run.json('first', { keep: false }));
    await assert.rejects(run.json('escape', {}, { filename: '../escape.json' }));
    assert.deepEqual(await json(first.path), { keep: true });
  });
  assert.equal(report.execution.status, 'completed');
  assert.equal(report.artifacts.length, 1);
  assert.deepEqual(await readdir(root), ['capture']);
  await assert.rejects(withRun({ directory, scenario: 'paths' }, async () => { assert.fail('An existing run cannot be reused.'); }));
});

test('concurrent steps retain their own file associations and cannot reserve the same observation twice', async t => {
  const { withRun } = await core();
  const root = await fixture(t);
  const report = await withRun({ directory: path.join(root, 'parallel'), scenario: 'parallel' }, async (run: any) => {
    await Promise.all([
      run.step('left', async () => { await run.json('left.value', 1); }),
      run.step('right', async () => { await run.json('right.value', 2); }),
    ]);
    const duplicate = await Promise.allSettled([
      run.json('duplicate', 1, { filename: 'one.json' }),
      run.json('duplicate', 2, { filename: 'two.json' }),
    ]);
    assert.deepEqual(duplicate.map(item => item.status).sort(), ['fulfilled', 'rejected']);
  });
  assert.equal(report.execution.status, 'completed');
  const owner = (id: string) => report.steps.find((step: any) => step.instance === report.artifacts.find((item: any) => item.id === id).step)?.id;
  assert.equal(owner('left.value'), 'left');
  assert.equal(owner('right.value'), 'right');
  assert.equal(report.artifacts.filter((item: any) => item.id === 'duplicate').length, 1);
});
