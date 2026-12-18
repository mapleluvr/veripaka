import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { randomUUID } from 'node:crypto';
import { readJson, safePath, VError } from '../core/files.js';
import { newFlow, runFlowFile } from '../core/flow.js';
import { createReference } from '../core/collections.js';
import { compareCollections } from '../core/compare.js';
import { inspectCollection, exportCollection } from '../core/inspect.js';
import { byteValues, jsonValues, textValues, comparisonMethod } from '../core/methods.js';

export interface AutomationOptions {
  input?: string; output?: string; reference?: string; method?: string; ids?: string; reason?: string;
}
export const automationHelp = [
  'flow new <directory>', 'flow run <file.mjs> [--input <file>] [--output <new-directory>]',
  'activity inspect <directory>', 'activity export <directory> --output <new-directory> [--ids <id,id>]',
  'reference create <capture-directory> --output <new-directory> [--ids <id,id>] [--reason <text>]',
  'compare <capture-directory> --reference <directory> --output <new-directory> --method json|text|bytes|<module.mjs>',
];
export async function automationCommand(root: string, args: string[], options: AutomationOptions): Promise<{ data: unknown; code: number }> {
  const [verb, sub, target] = args;
  const required = (value: string | undefined, label: string): string => {
    if (!value) throw new VError('MISSING_ARGUMENT', label); return value;
  };
  const absolute = (value: string) => path.resolve(root, value);
  const ids = options.ids === undefined ? undefined : options.ids.split(',');
  if (ids?.some(id => !id)) throw new VError('INVALID_ARGUMENT', 'Use comma-separated observation IDs without empty entries.');
  if (verb === 'flow' && sub === 'new' && args.length === 3) {
    return { data: await newFlow(await safePath(root, required(target, 'directory'), false)), code: 0 };
  }
  if (verb === 'flow' && sub === 'run' && args.length === 3) {
    const file = await safePath(root, required(target, 'flow entry'));
    const input = options.input ? await readJson(await safePath(root, options.input)) : {};
    const directory = absolute(options.output ?? `.veripaka/activities/${randomUUID()}`);
    const controller = new AbortController();
    const cancel = () => controller.abort(new Error('Flow interrupted by operator signal.'));
    process.once('SIGINT', cancel); process.once('SIGTERM', cancel);
    try {
      const record = await runFlowFile(file, { directory, input, signal: controller.signal });
      return { data: { directory, record }, code: record.execution.status === 'completed' && record.cleanup.status === 'completed' ? 0 : 3 };
    } finally { process.off('SIGINT', cancel); process.off('SIGTERM', cancel); }
  }
  if (verb === 'activity' && sub === 'inspect' && args.length === 3) {
    const data = await inspectCollection(absolute(required(target, 'activity directory')));
    return { data, code: data.integrity === 'verified' ? 0 : 3 };
  }
  if (verb === 'activity' && sub === 'export' && args.length === 3) {
    const to = absolute(required(options.output, '--output'));
    await exportCollection({ from: absolute(required(target, 'activity directory')), to, ids });
    return { data: { directory: to, selection: ids ?? 'all', meaning: 'Selected files and record; inspect before sharing.' }, code: 0 };
  }
  if (verb === 'reference' && sub === 'create' && args.length === 3) {
    const to = absolute(required(options.output, '--output'));
    await createReference({ from: absolute(required(target, 'capture directory')), to, ids, reason: options.reason });
    return { data: { directory: to, meaning: 'Independent comparison reference; not certification of correctness.' }, code: 0 };
  }
  if (verb === 'compare' && args.length === 2) {
    const selected = required(options.method, '--method');
    const builtins = new Map([['json', jsonValues], ['text', textValues], ['bytes', byteValues]]);
    let method = builtins.get(selected);
    if (!method) {
      const module = await import(pathToFileURL(await safePath(root, selected)).href);
      method = comparisonMethod(module.default ?? module.method);
    }
    const data = await compareCollections({ current: absolute(required(sub, 'capture directory')),
      reference: absolute(required(options.reference, '--reference')), directory: absolute(required(options.output, '--output')), method, ids });
    return { data, code: data.status === 'completed' ? 0 : 3 };
  }
  throw new VError('INVALID_COMMAND', `Use one of: ${automationHelp.join('; ')}`);
}
