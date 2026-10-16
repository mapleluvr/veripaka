import test, { type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, rm, readFile, writeFile, symlink, mkdir } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
const cli = fileURLToPath(new URL('../src/cli/main.js', import.meta.url));
const repository = fileURLToPath(new URL('../../', import.meta.url));
async function fixture(t: TestContext) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'veripaka-flows-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, 'node_modules'));
  await symlink(repository, path.join(root, 'node_modules/veripaka'), process.platform === 'win32' ? 'junction' : 'dir');
  return root;
}
async function invoke(root: string, args: string[]) {
  const child = spawn(process.execPath, [cli, '--project', root, ...args, '--json'], { stdio: ['ignore', 'pipe', 'pipe'] });
  let stdout = ''; let stderr = '';
  child.stdout.on('data', c => { stdout += c; }); child.stderr.on('data', c => { stderr += c; });
  const code = await new Promise<number | null>((resolve, reject) => { child.once('error', reject); child.once('close', resolve); });
  assert.equal(stderr, '', stderr); return { code, ...JSON.parse(stdout) };
}
const read = async (file: string) => JSON.parse(await readFile(file, 'utf8'));

test('CLI generated white-box flow runs, compares selected observations, exports and detects later file changes', async t => {
  const root = await fixture(t);
  const created = await invoke(root, ['flow', 'new', 'flows/first']);
  assert.equal(created.code, 0, JSON.stringify(created));
  await writeFile(path.join(root, 'input.json'), '{"message":"first"}');
  const first = await invoke(root, ['flow', 'run', 'flows/first/flow.mjs', '--input', 'input.json', '--output', 'runs/first']);
  assert.equal(first.code, 0, JSON.stringify(first));
  assert.equal(first.data.record.execution.status, 'completed');
  assert.ok(first.data.record.metadata.entry.sha256);
  const reference = await invoke(root, ['reference', 'create', 'runs/first', '--output', 'references/first', '--reason', 'Initial example']);
  assert.equal(reference.code, 0, JSON.stringify(reference));
  await writeFile(path.join(root, 'input.json'), '{"message":"second"}');
  assert.equal((await invoke(root, ['flow', 'run', 'flows/first/flow.mjs', '--input', 'input.json', '--output', 'runs/second'])).code, 0);
  const compared = await invoke(root, ['compare', 'runs/second', '--reference', 'references/first', '--output', 'runs/analysis', '--method', 'json']);
  assert.equal(compared.code, 0, JSON.stringify(compared));
  assert.equal(compared.data.changed, 1);
  assert.equal((await invoke(root, ['activity', 'export', 'runs/second', '--output', 'export', '--ids', 'response'])).code, 0);
  await rm(path.join(root, 'runs/second'), { recursive: true });
  const inspected = await invoke(root, ['activity', 'inspect', 'export']);
  assert.equal(inspected.code, 0, JSON.stringify(inspected));
  assert.equal(inspected.data.integrity, 'verified');
  const artifact = inspected.data.artifacts[0];
  assert.deepEqual(await read(path.join(root, 'export', artifact.file)), { message: 'second' });
  await writeFile(path.join(root, 'export', artifact.file), '{}');
  assert.equal((await invoke(root, ['activity', 'inspect', 'export'])).code, 3);
  const again = await invoke(root, ['flow', 'new', 'flows/first']);
  assert.notEqual(again.code, 0);
});

test('a throwing flow leaves its note and files while malformed input is rejected before flow side effects', async t => {
  const root = await fixture(t);
  await writeFile(path.join(root, 'flow.mjs'), `import {defineFlow} from 'veripaka/core';
export default defineFlow({id:'failure/1', title:'Failure', parseInput(value){if(typeof value.message!=='string')throw new Error('message required');return value;},
async run(run,input){await run.json('before',input);await run.note('Before interruption');throw new Error('interrupted example');}});`);
  await writeFile(path.join(root, 'invalid.json'), '{}');
  const invalid = await invoke(root, ['flow', 'run', 'flow.mjs', '--input', 'invalid.json', '--output', 'invalid']);
  assert.notEqual(invalid.code, 0);
  await assert.rejects(readFile(path.join(root, 'invalid/record.json')));
  await writeFile(path.join(root, 'valid.json'), '{"message":"hello"}');
  const result = await invoke(root, ['flow', 'run', 'flow.mjs', '--input', 'valid.json', '--output', 'failed']);
  assert.equal(result.code, 3, JSON.stringify(result));
  assert.equal(result.data.record.artifacts.length, 1);
  assert.equal(result.data.record.notes[0].message, 'Before interruption');
  assert.match(result.data.record.execution.error, /interrupted example/);
});
