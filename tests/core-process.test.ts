import test, { type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
const modulePath = '../src/core/index.js';
async function fixture(t: TestContext) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'veripaka-command-'));
  t.after(() => rm(root, { recursive: true, force: true })); return root;
}

test('commands preserve stdout, stderr and nonzero exit without inventing a product verdict', async t => {
  const api = await import(modulePath); const root = await fixture(t);
  let command: any;
  const report = await api.withRun({ directory: root + '/run', scenario: 'command' }, async (run: any) => {
    command = await api.runCommand(run, { id: 'probe', executable: process.execPath,
      args: ['-e', 'process.stdout.write(process.argv[1]); process.stderr.write("diagnostic"); process.exitCode=7;', '$(literal); & value'] });
  });
  assert.equal(report.execution.status, 'completed');
  assert.equal(command.exitCode, 7); assert.equal(command.status, 'completed');
  assert.equal(command.stdout, '$(literal); & value'); assert.equal(command.stderr, 'diagnostic');
  const output = report.artifacts.find((a: any) => a.id === 'probe.stdout');
  assert.equal(await readFile(path.join(root, 'run', output.file), 'utf8'), '$(literal); & value');
});

for (const [label, script, options, want] of [
  ['timeout', 'setInterval(()=>{},1000)', { timeoutMs: 150 }, 'timed-out'],
  ['output limit', 'process.stdout.write("x".repeat(200000));setInterval(()=>{},1000)', { maxOutputBytes: 1024 }, 'output-limit'],
  ['spawn failure', '', { executable: 'missing-veripaka-command-8429' }, 'spawn-error'],
] as const) test(`commands record ${label} and retain bounded outputs`, async t => {
  const api = await import(modulePath); const root = await fixture(t); let result: any;
  const report = await api.withRun({ directory: root + '/run', scenario: 'command' }, async (run: any) => {
    result = await api.runCommand(run, { id: 'command', executable: process.execPath, args: ['-e', script], ...options });
  });
  assert.equal(result.status, want);
  assert.ok(Buffer.byteLength(result.stdout) <= 1024 || label !== 'output limit');
  assert.equal(report.cleanup.status, 'completed');
  assert.ok(report.artifacts.some((a: any) => a.id === 'command.process'));
});

test('cancelled external programs retain their output and close their owned process', async t => {
  const api = await import(modulePath); const root = await fixture(t); const cancel = new AbortController(); let result: any;
  const timer = setTimeout(() => cancel.abort(new Error('operator cancelled')), 250);
  try {
    const report = await api.withRun({ directory: root + '/run', scenario: 'command', signal: cancel.signal }, async (run: any) => {
      result = await api.runCommand(run, { id: 'wait', executable: process.execPath, args: ['-e', 'process.stdout.write("started");setInterval(()=>{},1000)'] });
    });
    assert.equal(report.execution.status, 'interrupted'); assert.equal(report.cleanup.status, 'completed');
    assert.equal(result.status, 'cancelled'); assert.equal(result.stdout, 'started');
    assert.throws(() => process.kill(result.pid, 0));
    assert.ok(report.artifacts.some((a: any) => a.id === 'wait.process'));
  } finally { clearTimeout(timer); }
});

test('a closed run refuses to spawn a command before any child side effects', async t => {
  const api = await import(modulePath); const root = await fixture(t); let saved: any;
  await api.withRun({ directory: root + '/run', scenario: 'ended' }, async (run: any) => { saved = run; });
  const marker = path.join(root, 'spawned.txt');
  await assert.rejects(api.runCommand(saved, { id: 'late', executable: process.execPath,
    args: ['-e', 'require("node:fs").writeFileSync(process.argv[1],"spawned")', marker] }), /clos|end|active/i);
  await new Promise(resolve => setTimeout(resolve, 300));
  await assert.rejects(readFile(marker));
});

test('a child which exits leaving inherited pipes cannot evade command timeout', { skip: process.platform === 'win32' ? 'Windows closes these inherited pipes when the parent exits.' : false }, async t => {
  const api = await import(modulePath); const root = await fixture(t); let result: any; let watchdog = false;
  const pidFile = path.join(root, 'descendant.pid');
  const release = async () => {
    const pid = Number(await readFile(pidFile, 'utf8').catch(() => '0'));
    if (pid) { try { process.kill(pid, 'SIGKILL'); } catch { /* Already closed by the process group. */ } }
  };
  const timer = setTimeout(() => { watchdog = true; void release(); }, 2000);
  try {
    await api.withRun({ directory: root + '/run', scenario: 'inherited-pipes' }, async (run: any) => {
      result = await api.runCommand(run, { id: 'parent', executable: process.execPath, timeoutMs: 350,
        args: ['-e', 'const {spawn}=require("node:child_process");const child=spawn(process.execPath,["-e","setInterval(()=>{},1000)"],{stdio:"inherit"});require("node:fs").writeFileSync(process.argv[1],String(child.pid));child.unref();', pidFile] });
    });
    assert.equal(watchdog, false);
    assert.equal(result.status, 'timed-out', JSON.stringify(result));
    assert.ok(['terminated', 'unknown'].includes(result.cleanup));
  } finally { clearTimeout(timer); await release(); }
});
