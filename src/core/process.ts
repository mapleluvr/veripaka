import { spawn, type ChildProcess, type ChildProcessByStdio } from 'node:child_process';
import type { Readable } from 'node:stream';
import type { RunContext } from './types.js';
import { errorMessage } from './values.js';

export interface CommandOptions {
  id: string;
  executable: string;
  args?: string[];
  cwd?: string;
  env?: NodeJS.ProcessEnv;
  timeoutMs?: number;
  maxOutputBytes?: number;
}
export interface CommandResult {
  status: 'completed' | 'spawn-error' | 'cancelled' | 'timed-out' | 'output-limit';
  executable: string;
  args: string[];
  cwd: string;
  pid?: number;
  exitCode: number | null;
  signal: string | null;
  stdout: string;
  stderr: string;
  cleanup: 'not-needed' | 'terminated' | 'unknown';
  error?: string;
}
async function terminate(child: ChildProcess): Promise<'terminated' | 'unknown'> {
  if (!child.pid) return 'terminated';
  if (process.platform !== 'win32') {
    try { process.kill(-child.pid, 'SIGKILL'); return 'terminated'; }
    catch (error) { return (error as NodeJS.ErrnoException).code === 'ESRCH' ? 'terminated' : 'unknown'; }
  }
  // A Windows parent that already exited cannot identify its remaining tree.
  if (child.exitCode !== null || child.signalCode !== null) return 'unknown';
  return new Promise(resolve => {
    const killer = spawn('taskkill.exe', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' });
    const timer = setTimeout(() => { killer.kill(); resolve('unknown'); }, 5000);
    killer.once('error', () => { clearTimeout(timer); resolve('unknown'); });
    killer.once('close', code => { clearTimeout(timer); resolve(code === 0 || child.exitCode !== null || child.signalCode !== null ? 'terminated' : 'unknown'); });
  });
}

/** Run an explicitly supplied executable once, retaining output even on cancellation. */
export async function runCommand(run: RunContext, options: CommandOptions): Promise<CommandResult> {
  const timeoutMs = options.timeoutMs ?? 30000;
  const limit = options.maxOutputBytes ?? 2 * 1024 * 1024;
  if (!options.executable || !Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || !Number.isSafeInteger(limit) || limit < 1) throw new Error('Provide an executable and positive timeout/output limits.');
  run.signal.throwIfAborted();
  const result: CommandResult = {
    status: 'completed', executable: options.executable, args: [...options.args ?? []], cwd: options.cwd ?? process.cwd(),
    exitCode: null, signal: null, stdout: '', stderr: '', cleanup: 'not-needed',
  };
  let child: ChildProcessByStdio<null, Readable, Readable>;
  const buffers: { stdout: Buffer[]; stderr: Buffer[] } = { stdout: [], stderr: [] };
  let total = 0; let closed = false; let stopping: Promise<void> | undefined;
  let finish: () => void = () => {};
  const done = new Promise<void>(resolve => { finish = resolve; });
  const stop = (reason: CommandResult['status']): void => {
    if (closed || stopping) return;
    result.status = reason;
    stopping = (async () => {
      result.cleanup = await terminate(child);
      if (result.cleanup === 'unknown') { child.unref(); child.stdout.destroy(); child.stderr.destroy(); finish(); }
    })();
    void stopping.catch(error => { result.cleanup = 'unknown'; result.error = errorMessage(error); finish(); });
  };
  run.onCleanup(`${options.id}.process`, async () => {
    if (!closed) { stop('cancelled'); await stopping; }
    if (result.cleanup === 'unknown') throw new Error(`Could not confirm termination of ${result.pid}`);
  });
  child = spawn(result.executable, result.args, {
    cwd: result.cwd, env: { ...process.env, ...options.env }, shell: false, windowsHide: true,
    detached: process.platform !== 'win32', stdio: ['ignore', 'pipe', 'pipe'],
  });
  if (child.pid) result.pid = child.pid;
  child.once('error', error => { result.status = 'spawn-error'; result.error = error.message; });
  child.once('close', (code, signal) => { closed = true; result.exitCode = code; result.signal = signal; finish(); });
  for (const stream of ['stdout', 'stderr'] as const) child[stream].on('data', (chunk: Buffer) => {
    const available = Math.max(0, limit - total);
    if (available) buffers[stream].push(chunk.subarray(0, available));
    total += chunk.length;
    if (total > limit) stop('output-limit');
  });
  const timer = setTimeout(() => stop('timed-out'), timeoutMs);
  const cancelled = () => stop('cancelled');
  run.signal.addEventListener('abort', cancelled, { once: true });
  if (run.signal.aborted) cancelled();
  try { await done; if (stopping) await stopping; }
  finally { clearTimeout(timer); run.signal.removeEventListener('abort', cancelled); }
  result.stdout = Buffer.concat(buffers.stdout).toString('utf8');
  result.stderr = Buffer.concat(buffers.stderr).toString('utf8');
  await run.file(`${options.id}.stdout`, Buffer.concat(buffers.stdout), { mediaType: 'text/plain', extension: 'log' });
  await run.file(`${options.id}.stderr`, Buffer.concat(buffers.stderr), { mediaType: 'text/plain', extension: 'log' });
  await run.json(`${options.id}.process`, { ...result, stdout: `${options.id}.stdout`, stderr: `${options.id}.stderr` });
  return result;
}
