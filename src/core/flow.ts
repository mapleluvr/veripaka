import { mkdir, readFile, realpath, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { randomUUID } from 'node:crypto';
import { digest } from '../files.js';
import { withRun } from './run.js';
import { jsonSnapshot } from './values.js';
import type { RunContext, RunRecord } from './types.js';

export interface Flow<Input = unknown> {
  id: string;
  title: string;
  description?: string;
  parseInput?: (value: unknown) => Input;
  run: (run: RunContext, input: Input) => Promise<void>;
}
export function defineFlow<Input = unknown>(flow: Flow<Input>): Flow<Input> {
  if (!flow.id?.trim() || !flow.title?.trim() || typeof flow.run !== 'function') throw new Error('A flow needs an id, title and run function.');
  return flow;
}
export interface FlowOptions {
  directory: string;
  input?: unknown;
  signal?: AbortSignal;
}
export async function runFlow<Input>(flow: Flow<Input>, options: FlowOptions): Promise<RunRecord> {
  defineFlow(flow);
  const original = jsonSnapshot(options.input ?? {});
  const input = flow.parseInput ? flow.parseInput(original) : original as Input;
  jsonSnapshot(input);
  return withRun({ directory: options.directory, scenario: flow.id, inputs: input, signal: options.signal,
    metadata: { title: flow.title, description: flow.description ?? '' },
  }, run => flow.run(run, input));
}
export async function runFlowFile(file: string, options: FlowOptions): Promise<RunRecord> {
  const source = await realpath(file);
  const sha256 = digest(await readFile(source));
  const module = await import(`${pathToFileURL(source).href}?veripaka=${sha256}`);
  const flow = defineFlow(module.default ?? module.flow);
  const original = jsonSnapshot(options.input ?? {});
  const input = flow.parseInput ? flow.parseInput(original) : original;
  jsonSnapshot(input);
  return withRun({ directory: options.directory, scenario: flow.id, inputs: input, signal: options.signal,
    metadata: { title: flow.title, description: flow.description ?? '', entry: { file: source, sha256 } },
  }, run => flow.run(run, input));
}
export async function newFlow(directory: string): Promise<{ directory: string; entry: string }> {
  const target = path.resolve(directory);
  await mkdir(path.dirname(target), { recursive: true });
  await mkdir(target);
  const id = `flow-${randomUUID().slice(0, 8)}/1`;
  await writeFile(path.join(target, 'flow.mjs'), `import { defineFlow } from 'veripaka/core';

export default defineFlow({
  id: '${id}',
  title: 'A repeatable software experience',
  // Describe starting conditions and side effects in README.md.
  async run(run, input) {
    await run.step('observe', async () => {
      // Replace with actual tool calls and the response you want to retain.
      await run.json('response', input);
    });
  },
});
`, { flag: 'wx' });
  await writeFile(path.join(target, 'README.md'), `# A repeatable software experience

Describe the software task, starting conditions, dependencies, permitted effects and cleanup.
Edit flow.mjs to perform actual operations. Its initial response only saves the supplied input.

Run with: veripaka flow run <path-to-flow.mjs> --input <input.json> --output <new-directory>

Choose stable observation IDs. Select a reference explicitly after inspecting the capture.
`, { flag: 'wx' });
  return { directory: target, entry: path.join(target, 'flow.mjs') };
}
