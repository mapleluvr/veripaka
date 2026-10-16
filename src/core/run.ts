import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { atomicJson, digest, safePath } from '../files.js';
import { errorMessage, jsonBytes, jsonSnapshot, requireFilename } from './values.js';
import type { Artifact, FileOptions, RunContext, RunOptions, RunRecord, StepRecord } from './types.js';
export { errorMessage, jsonBytes } from './values.js';

function identity(id: string): void {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._:-]*$/.test(id)) throw new Error(`Invalid observation or step identity: ${id}`);
}
function filenameFor(id: string, options: FileOptions): string {
  const extension = options.extension ?? 'bin';
  if (!/^[a-zA-Z0-9]+$/.test(extension)) throw new Error('Use a simple filename extension.');
  const filename = options.filename ?? `${id.replaceAll(':', '-')}.${extension}`;
  requireFilename(filename);
  return filename;
}

/** Execute script code once, keeping observations and cleanup separate from product judgments. */
export async function withRun(options: RunOptions, workflow: (run: RunContext) => Promise<void>): Promise<RunRecord> {
  if (!options.scenario.trim()) throw new Error('A scenario identity is required.');
  const inputs = jsonSnapshot(options.inputs ?? {});
  const metadata = options.metadata === undefined ? undefined : jsonSnapshot(options.metadata);
  const directory = path.resolve(options.directory);
  const record: RunRecord = {
    schema: 'veripaka.activity/v0', runId: randomUUID(), scenario: options.scenario, inputs,
    startedAt: new Date().toISOString(), execution: { status: 'running' }, cleanup: { status: 'pending', errors: [] },
    steps: [], notes: [], recording: { errors: [] }, artifacts: [],
    environment: { node: process.version, platform: process.platform, arch: process.arch },
  };
  if (metadata !== undefined) record.metadata = metadata;
  await mkdir(path.dirname(directory), { recursive: true });
  await mkdir(directory);
  await mkdir(path.join(directory, 'artifacts'));
  const signal = options.signal ?? new AbortController().signal;
  const stepScope = new AsyncLocalStorage<string>();
  const reserved = new Set<string>();
  const cleanups: { id: string; operation: () => Promise<void> }[] = [];
  const operations = new Set<Promise<unknown>>();
  let phase: 'active' | 'closing' | 'closed' = 'active';
  let pending = Promise.resolve();
  const requireOpen = (): void => {
    if (phase !== 'active') throw new Error('This run has ended; its context is closed.');
  };
  const requireActive = (): void => { requireOpen(); signal.throwIfAborted(); };
  const track = <T>(operation: Promise<T>): Promise<T> => {
    operations.add(operation);
    void operation.then(() => operations.delete(operation), () => operations.delete(operation));
    return operation;
  };
  const persist = (): Promise<void> => {
    const snapshot = structuredClone(record);
    const next = pending.then(() => atomicJson(path.join(directory, 'record.json'), snapshot));
    pending = next.catch(error => { record.recording.errors.push(errorMessage(error)); });
    return next;
  };
  const save: RunContext['file'] = async (id, content, fileOptions = {}) => {
    requireOpen(); identity(id);    if (reserved.has(id)) throw new Error(`Observation identity already used: ${id}`);
    const relative = `artifacts/${filenameFor(id, fileOptions)}`;
    reserved.add(id);
    const destination = await safePath(directory, relative, false);
    const bytes = Buffer.from(content);
    await writeFile(destination, bytes, { flag: 'wx' });
    const artifact: Artifact = { id, file: relative, mediaType: fileOptions.mediaType ?? 'application/octet-stream', size: bytes.length, sha256: digest(bytes) };
    const step = stepScope.getStore();
    if (step) artifact.step = step;
    record.artifacts.push(artifact);
    await persist();
    return { ...artifact, path: destination };
  };
  const context: RunContext = {
    directory, signal,
    file: (id, bytes, fileOptions) => track(save(id, bytes, fileOptions)),
    json: async (id, value, fileOptions = {}) => track(save(id, jsonBytes(value), { mediaType: 'application/json', extension: 'json', ...fileOptions })),
    importFile: (id, source, fileOptions = {}) => track((async () => {
      requireOpen();
      const bytes = await readFile(source);
      return save(id, bytes, { extension: path.extname(source).slice(1) || 'bin', ...fileOptions });
    })()),
    note: (message, data) => track((async () => {
      requireOpen();
      if (!message.trim()) throw new Error('A note needs a message.');
      const note: RunRecord['notes'][number] = { message, at: new Date().toISOString() };
      if (data !== undefined) note.data = jsonSnapshot(data);
      const step = stepScope.getStore();
      if (step) note.step = step;
      record.notes.push(note);
      await persist();
    })()),
    onCleanup(id, operation) { requireActive(); cleanups.push({ id, operation }); },
    step: (id, operation) => track((async () => {
      requireActive(); identity(id);
      const step: StepRecord = { id, instance: `${record.steps.length + 1}`, status: 'running', startedAt: new Date().toISOString() };
      record.steps.push(step);
      try {
        await persist();
        return await stepScope.run(step.instance, async () => {
          const result = await operation();
          signal.throwIfAborted(); step.status = 'completed'; return result;
        });
      } catch (error) {
        step.status = 'failed'; step.error = errorMessage(error); throw error;
      } finally { step.finishedAt = new Date().toISOString(); await persist(); }
    })()),
  };
  try {
    await persist(); signal.throwIfAborted();
    await workflow(context);
    if (operations.size) {
      await Promise.allSettled(operations);
      throw new Error('Unawaited operations were still active when the flow returned.');
    }
    signal.throwIfAborted();
    if (record.recording.errors.length) throw new Error('One or more run record writes failed.');
    record.execution.status = 'completed';
  } catch (error) {
    record.execution = { status: signal.aborted ? 'interrupted' : 'failed', error: errorMessage(error) };
    await Promise.allSettled(operations);
  } finally {
    phase = 'closing';
    for (const cleanup of cleanups.toReversed()) {
      try { await cleanup.operation(); }
      catch (error) { record.cleanup.errors.push({ id: cleanup.id, error: errorMessage(error) }); }
    }
    record.cleanup.status = record.cleanup.errors.length ? 'failed' : 'completed';
    record.finishedAt = new Date().toISOString();
    try { await persist(); }
    finally { phase = 'closed'; stepScope.disable(); }
  }
  return structuredClone(record);
}
