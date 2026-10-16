import test, { type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repository = fileURLToPath(new URL('../../', import.meta.url));
async function fixture(t: TestContext) {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'veripaka-browser-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  return directory;
}
async function invoke(script: string, args: string[], extraEnv: NodeJS.ProcessEnv = {}) {
  const child = spawn(process.execPath, [path.join(repository, script), ...args], {
    cwd: repository, env: { ...process.env, ...extraEnv }, stdio: ['ignore', 'pipe', 'pipe'], timeout: 45000,
  });
  let stdout = ''; let stderr = '';
  child.stdout.on('data', chunk => { stdout += chunk; });
  child.stderr.on('data', chunk => { stderr += chunk; });
  const code = await new Promise<number | null>((resolve, reject) => {
    child.once('error', reject); child.once('close', resolve);
  });
  return { code, stdout, stderr };
}
const captureScript = 'examples/browser/automation/capture.mjs';
const compareScript = 'examples/browser/automation/compare.mjs';
const summary = async (directory: string) => JSON.parse(await readFile(path.join(directory, 'artifacts/comparison.json'), 'utf8'));

test('real browser screenshots can be compared in a later process without a browser executable', { timeout: 90000 }, async t => {
  const root = await fixture(t);
  const first = path.join(root, 'first');
  const reference = path.join(root, 'reference');
  const original = await invoke(captureScript, ['--output', first, '--save-reference', reference]);
  assert.equal(original.code, 0, original.stderr || original.stdout);
  const record = JSON.parse(await readFile(path.join(first, 'record.json'), 'utf8'));
  assert.equal(record.execution.status, 'completed');
  assert.equal(record.cleanup.status, 'completed');
  assert.deepEqual(record.artifacts.map((item: { id: string }) => item.id), ['initial', 'saved']);
  for (const artifact of record.artifacts) {
    const bytes = await readFile(path.join(first, artifact.file));
    assert.deepEqual([...bytes.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
    assert.equal(artifact.mediaType, 'image/png');
  }
  await rm(first, { recursive: true });
  const second = path.join(root, 'second');
  const replay = await invoke(captureScript, ['--output', second]);
  assert.equal(replay.code, 0, replay.stderr || replay.stdout);
  const analysis = path.join(root, 'analysis');
  const result = await invoke(compareScript, ['--current', second, '--reference', reference, '--output', analysis], {
    VERIPAKA_BROWSER_EXECUTABLE: path.join(root, 'no-browser.exe'),
  });
  assert.equal(result.code, 0, result.stderr || result.stdout);
  const compared = await summary(analysis);
  assert.equal(compared.status, 'completed');
  assert.equal(compared.changed, 0);
  assert.deepEqual(compared.observations.map((item: { id: string; status: string }) => [item.id, item.status]), [['initial', 'unchanged'], ['saved', 'unchanged']]);
});

test('a controlled CSS change produces inspectable PNG differences at corresponding observations', { timeout: 90000 }, async t => {
  const root = await fixture(t);
  const reference = path.join(root, 'reference');
  const first = await invoke(captureScript, ['--output', path.join(root, 'first'), '--save-reference', reference]);
  assert.equal(first.code, 0, first.stderr || first.stdout);
  const current = path.join(root, 'changed');
  const capture = await invoke(captureScript, ['--output', current, '--accent', '#be123c']);
  assert.equal(capture.code, 0, capture.stderr || capture.stdout);
  const analysis = path.join(root, 'analysis');
  const compared = await invoke('dist/src/cli/main.js', ['compare', current, '--reference', reference, '--output', analysis, '--method', 'examples/browser/automation/images.mjs', '--json']);
  assert.equal(compared.code, 0, compared.stderr || compared.stdout);
  const result = await summary(analysis);
  assert.equal(result.status, 'completed');
  assert.equal(result.changed, 2);
  const record = JSON.parse(await readFile(path.join(analysis, 'record.json'), 'utf8'));
  for (const item of result.observations) {
    assert.equal(item.status, 'different');
    assert.ok(item.details.changedPixels > 0);
    assert.ok(item.details.changedPixels < item.details.totalPixels);
    const diff = record.artifacts.find((artifact: { id: string }) => artifact.id === item.details.diffArtifact);
    assert.ok(diff);
    const bytes = await readFile(path.join(analysis, diff.file));
    assert.deepEqual([...bytes.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  }
});

test('different viewport dimensions are reported as incompatible instead of unchanged', { timeout: 90000 }, async t => {
  const root = await fixture(t);
  const reference = path.join(root, 'reference');
  const first = await invoke(captureScript, ['--output', path.join(root, 'first'), '--save-reference', reference]);
  assert.equal(first.code, 0, first.stderr || first.stdout);
  const current = path.join(root, 'wide');
  const captured = await invoke(captureScript, ['--output', current, '--width', '900']);
  assert.equal(captured.code, 0, captured.stderr || captured.stdout);
  const analysis = path.join(root, 'analysis');
  const compared = await invoke(compareScript, ['--current', current, '--reference', reference, '--output', analysis]);
  assert.equal(compared.code, 1, compared.stderr || compared.stdout);
  const result = await summary(analysis);
  assert.equal(result.status, 'partial');
  assert.equal(result.changed, undefined);
  assert.deepEqual(result.observations.map((item: { status: string }) => item.status), ['incompatible', 'incompatible']);
});
