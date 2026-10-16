import test, { type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import path from 'node:path';

const example = fileURLToPath(new URL('../../examples/backend/', import.meta.url));
const checkpointIds = ['initial', 'save-response', 'after-save', 'after-restart'];
interface RecordFile {
  execution: { status: string; error?: string };
  cleanup: { status: string; error?: string };
  comparison: { status: string; changed?: number; error?: string; observations?: { id: string; status: string; error?: string }[] };
  reference: { status: string; error?: string };
  steps: { id: string; status: string }[];
  checkpoints: { id: string; file: string }[];
}
async function fixture(t: TestContext) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'veripaka-automation-'));
  await cp(example, root, { recursive: true, filter: file => !file.split(path.sep).includes('.veripaka') });
  await mkdir(path.join(root, 'node_modules'));
  await symlink(fileURLToPath(new URL('../../', import.meta.url)), path.join(root, 'node_modules/veripaka'), process.platform === 'win32' ? 'junction' : 'dir');
  t.after(() => rm(root, { recursive: true, force: true }));
  return root;
}
async function invoke(root: string, args: string[]) {
  const child = spawn(process.execPath, ['automation/settings-flow.mjs', ...args], {
    cwd: root, stdio: ['ignore', 'pipe', 'pipe'], timeout: 15000,
  });
  let stdout = ''; let stderr = '';
  child.stdout.on('data', chunk => { stdout += chunk; });
  child.stderr.on('data', chunk => { stderr += chunk; });
  const code = await new Promise<number | null>((resolve, reject) => {
    child.once('error', reject); child.once('close', resolve);
  });
  return { code, stdout, stderr };
}
async function record(root: string, output: string): Promise<RecordFile> {
  const captured = JSON.parse(await readFile(path.join(root, output, 'capture/record.json'), 'utf8'));
  const summary = JSON.parse(await readFile(path.join(root, output, 'summary.json'), 'utf8'));
  return { ...captured, checkpoints: captured.artifacts, comparison: summary.comparison, reference: summary.reference };
}
async function capture(root: string, output: string, id: string) {
  const captured = JSON.parse(await readFile(path.join(root, output, 'capture/record.json'), 'utf8'));
  const artifact = captured.artifacts.find((item: { id: string }) => item.id === id);
  assert.ok(artifact);
  return JSON.parse(await readFile(path.join(root, output, 'capture', artifact.file), 'utf8'));
}
async function hashes(root: string): Promise<Record<string, string>> {
  const result: Record<string, string> = {};
  for (const entry of await readdir(root, { withFileTypes: true, recursive: true })) {
    if (entry.isFile()) {
      const file = path.join(entry.parentPath, entry.name);
      result[path.relative(root, file)] = createHash('sha256').update(await readFile(file)).digest('hex');
    }
  }
  return result;
}
async function reference(root: string) {
  const result = await invoke(root, ['--output', 'runs/original', '--save-reference', 'reference']);
  assert.equal(result.code, 0, result.stderr || result.stdout);
  return hashes(path.join(root, 'reference'));
}
async function changeDefault(root: string) {
  const file = path.join(root, 'src/server.mjs');
  const source = await readFile(file, 'utf8');
  const original = "let settings = { theme: 'light' };";
  assert.ok(source.includes(original), 'The real service must contain the default being changed.');
  await writeFile(file, source.replace(original, "let settings = { theme: 'dark' };"));
}

test('the checked-out backend script resolves the SDK without requiring a self-install in its nested package', async t => {
  const root = await fixture(t);
  const output = path.join(root, 'source-run');
  const result = await invoke(example, ['--output', output]);
  assert.equal(result.code, 0, result.stderr || result.stdout);
  assert.equal((await record(root, 'source-run')).execution.status, 'completed');
});

test('white-box flow captures real HTTP states and replays without changing its reference', async t => {
  const root = await fixture(t);
  const original = await reference(root);
  const first = await record(root, 'runs/original');
  assert.equal(first.execution.status, 'completed');
  assert.equal(first.cleanup.status, 'completed');
  assert.equal(first.comparison.status, 'not-requested');
  assert.equal(first.reference.status, 'saved');
  assert.deepEqual(first.checkpoints.map(item => item.id), checkpointIds);
  assert.deepEqual(await capture(root, 'runs/original', 'initial'), { status: 200, body: { theme: 'light' } });
  for (const id of checkpointIds.slice(1)) {
    assert.deepEqual(await capture(root, 'runs/original', id), { status: 200, body: { theme: 'dark' } });
  }
  await assert.rejects(readFile(path.join(root, 'runs/original/capture/data/settings.json')), { code: 'ENOENT' });
  await rm(path.join(root, 'runs/original'), { recursive: true });
  const replay = await invoke(root, ['--output', 'runs/replay', '--reference', 'reference']);
  assert.equal(replay.code, 0, replay.stderr || replay.stdout);
  const second = await record(root, 'runs/replay');
  assert.equal(second.comparison.status, 'completed');
  assert.equal(second.comparison.changed, 0);
  assert.deepEqual(second.comparison.observations?.map(item => [item.id, item.status]), [
    ['after-restart', 'unchanged'], ['after-save', 'unchanged'], ['initial', 'unchanged'], ['save-response', 'unchanged'],
  ]);
  assert.deepEqual(await hashes(path.join(root, 'reference')), original);
});

test('a real source change produces a local difference without becoming a product failure', async t => {
  const root = await fixture(t);
  const original = await reference(root);
  await changeDefault(root);
  const result = await invoke(root, ['--output', 'runs/changed', '--reference', 'reference']);
  assert.equal(result.code, 0, result.stderr || result.stdout);
  const changed = await record(root, 'runs/changed');
  assert.equal(changed.execution.status, 'completed');
  assert.equal(changed.comparison.status, 'completed');
  assert.equal(changed.comparison.changed, 1);
  assert.deepEqual(changed.comparison.observations?.filter(item => item.status === 'different').map(item => item.id), ['initial']);
  assert.deepEqual(await capture(root, 'runs/changed', 'initial'), { status: 200, body: { theme: 'dark' } });
  const difference = JSON.parse(await readFile(path.join(root, 'runs/changed/comparison/artifacts/comparison.json'), 'utf8'));
  const initial = difference.observations.find((item: { id: string }) => item.id === 'initial');
  assert.deepEqual(initial.details.before, { status: 200, body: { theme: 'light' } });
  assert.deepEqual(initial.details.after, { status: 200, body: { theme: 'dark' } });
  assert.deepEqual(await hashes(path.join(root, 'reference')), original);
});

test('omitting the real persistence write remains visible in both later observations', async t => {
  const root = await fixture(t);
  await reference(root);
  const file = path.join(root, 'src/server.mjs');
  const source = await readFile(file, 'utf8');
  const write = 'await writeFile(file, JSON.stringify({ theme: settings.theme }));';
  assert.ok(source.includes(write), 'The real write must be present before the intervention.');
  await writeFile(file, source.replace(write, '/* Controlled intervention: omit persistence. */'));
  const result = await invoke(root, ['--output', 'runs/no-write', '--reference', 'reference']);
  assert.equal(result.code, 0, result.stderr || result.stdout);
  const run = await record(root, 'runs/no-write');
  assert.equal(run.comparison.changed, 2);
  assert.deepEqual(run.comparison.observations?.filter(item => item.status === 'different').map(item => item.id), ['after-restart', 'after-save']);
  assert.deepEqual(await capture(root, 'runs/no-write', 'save-response'), { status: 200, body: { theme: 'dark' } });
  assert.deepEqual(await capture(root, 'runs/no-write', 'after-restart'), { status: 200, body: { theme: 'light' } });
});

test('missing, incomplete and modified references report unavailable comparison and retain new captures', async t => {
  const root = await fixture(t);
  await reference(root);
  await t.test('missing reference', async () => {
    const result = await invoke(root, ['--output', 'runs/missing', '--reference', 'absent-reference']);
    assert.equal(result.code, 1, result.stderr || result.stdout);
    const run = await record(root, 'runs/missing');
    assert.equal(run.execution.status, 'completed');
    assert.equal(run.comparison.status, 'failed');
    assert.equal(run.comparison.changed, undefined);
    assert.equal(run.cleanup.status, 'completed');
    assert.deepEqual(await capture(root, 'runs/missing', 'after-restart'), { status: 200, body: { theme: 'dark' } });
  });
  await t.test('incomplete correspondence', async () => {
    await cp(path.join(root, 'reference'), path.join(root, 'incomplete'), { recursive: true });
    const file = path.join(root, 'incomplete/reference.json');
    const value = JSON.parse(await readFile(file, 'utf8'));
    value.artifacts.pop();
    await writeFile(file, JSON.stringify(value));
    const result = await invoke(root, ['--output', 'runs/incomplete', '--reference', 'incomplete']);
    assert.equal(result.code, 1, result.stderr || result.stdout);
    const run = await record(root, 'runs/incomplete');
    assert.equal(run.comparison.status, 'partial');
    assert.equal(run.comparison.changed, undefined);
  });
  await t.test('changed reference bytes', async () => {
    await writeFile(path.join(root, 'reference/artifacts/initial.json'), JSON.stringify({ status: 200, body: { theme: 'dark' } }));
    const result = await invoke(root, ['--output', 'runs/tampered', '--reference', 'reference']);
    assert.equal(result.code, 1, result.stderr || result.stdout);
    const run = await record(root, 'runs/tampered');
    assert.equal(run.comparison.status, 'failed');
    assert.equal(run.comparison.changed, undefined);
    assert.match(run.comparison.observations?.find(item => item.id === 'initial')?.error ?? '', /changed|digest/i);
  });
});

test('an interrupted restart keeps preceding observations and cleans owned resources', async t => {
  const root = await fixture(t);
  await reference(root);
  await writeFile(path.join(root, 'src/interrupted.mjs'), [
    "import { startService as start } from './server.mjs';",
    'let starts = 0;',
    'export async function startService(directory) {',
    "  if (++starts === 2) throw new Error('Controlled restart interruption');",
    '  return start(directory);',
    '}',
  ].join('\n'));
  const result = await invoke(root, ['--output', 'runs/interrupted', '--service', 'src/interrupted.mjs', '--reference', 'reference']);
  assert.equal(result.code, 1, result.stderr || result.stdout);
  const run = await record(root, 'runs/interrupted');
  assert.equal(run.execution.status, 'failed');
  assert.match(run.execution.error ?? '', /Controlled restart interruption/);
  assert.equal(run.cleanup.status, 'completed');
  assert.equal(run.comparison.status, 'partial');
  assert.deepEqual(run.checkpoints.map(item => item.id), checkpointIds.slice(0, 3));
  assert.equal(run.steps.find(item => item.id === 'restart')?.status, 'failed');
  assert.deepEqual(await capture(root, 'runs/interrupted', 'after-save'), { status: 200, body: { theme: 'dark' } });
  await assert.rejects(readFile(path.join(root, 'runs/interrupted/capture/data/settings.json')), { code: 'ENOENT' });
});

test('run and reference directories must have separate lifetimes', async t => {
  const root = await fixture(t);
  for (const args of [
    ['--output', 'runs/nested', '--save-reference', 'runs/nested/reference'],
    ['--output', 'references/inside/run', '--save-reference', 'references/inside'],
    ['--output', 'runs/same', '--reference', 'runs/same'],
  ]) {
    const result = await invoke(root, args);
    assert.equal(result.code, 1, result.stderr || result.stdout);
    assert.match(result.stdout, /separate|overlap/i);
    await assert.rejects(readdir(path.join(root, args[1]!)), { code: 'ENOENT' });
  }
});

test('existing outputs and references cannot be silently overwritten', async t => {
  const root = await fixture(t);
  const original = await reference(root);
  const firstRun = await hashes(path.join(root, 'runs/original'));
  const duplicateRun = await invoke(root, ['--output', 'runs/original']);
  assert.equal(duplicateRun.code, 1, duplicateRun.stderr || duplicateRun.stdout);
  assert.deepEqual(await hashes(path.join(root, 'runs/original')), firstRun);
  const duplicateReference = await invoke(root, ['--output', 'runs/duplicate-reference', '--save-reference', 'reference']);
  assert.equal(duplicateReference.code, 1, duplicateReference.stderr || duplicateReference.stdout);
  assert.equal((await record(root, 'runs/duplicate-reference')).reference.status, 'failed');
  assert.deepEqual(await hashes(path.join(root, 'reference')), original);
});
