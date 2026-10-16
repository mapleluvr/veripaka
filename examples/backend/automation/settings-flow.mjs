import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { randomUUID } from 'node:crypto';
import { assertSeparateDirectories, compareCollections, createReference } from './sdk.mjs';
import { captureSettings } from './capture.mjs';
import { jsonValues } from './materials.mjs';

const exampleRoot = fileURLToPath(new URL('../', import.meta.url));
const print = value => process.stdout.write(`${JSON.stringify(value, null, 2)}\n`);
async function main() {
  const { values } = parseArgs({ options: {
    output: { type: 'string' }, reference: { type: 'string' }, 'save-reference': { type: 'string' },
    theme: { type: 'string', default: 'dark' }, service: { type: 'string' }, help: { type: 'boolean' },
  } });
  if (values.help) { print({ usage: 'node automation/settings-flow.mjs --output <new-directory> [--reference <directory> | --save-reference <new-directory>] [--theme light|dark] [--service <module-file>]' }); return; }
  if (values.reference && values['save-reference']) throw new Error('Choose comparison or creation of a reference.');
  if (!['light', 'dark'].includes(values.theme)) throw new Error('Theme must be light or dark.');
  const output = path.resolve(values.output ?? `.veripaka/activities/settings-${randomUUID()}`);
  for (const reference of [values.reference, values['save-reference']].filter(Boolean)) await assertSeparateDirectories(output, reference);
  await mkdir(path.dirname(output), { recursive: true });
  await mkdir(output);
  const controller = new AbortController();
  const cancel = () => controller.abort(new Error('Run interrupted by a signal.'));
  process.once('SIGINT', cancel);
  process.once('SIGTERM', cancel);
  try {
    const capture = path.join(output, 'capture');
    const report = await captureSettings({
      directory: capture, theme: values.theme, signal: controller.signal,
      serviceFile: values.service ? path.resolve(values.service) : path.join(exampleRoot, 'src/server.mjs'),
    });
    const summary = { output, capture, execution: report.execution, cleanup: report.cleanup, comparison: { status: 'not-requested' }, reference: { status: 'not-requested' } };
    if (values.reference) summary.comparison = await compareCollections({ current: capture, reference: values.reference, directory: path.join(output, 'comparison'), method: jsonValues });
    if (values['save-reference']) {
      if (report.execution.status === 'completed' && report.cleanup.status === 'completed') {
        try {
          await createReference({ from: capture, to: values['save-reference'] });
          summary.reference = { status: 'saved', directory: path.resolve(values['save-reference']) };
        } catch (error) { summary.reference = { status: 'failed', error: error.message }; }
      } else summary.reference = { status: 'not-run', reason: 'Capture or cleanup did not complete.' };
    }
    await writeFile(path.join(output, 'summary.json'), `${JSON.stringify(summary, null, 2)}\n`, { flag: 'wx' });
    print(summary);
    if (report.execution.status !== 'completed' || report.cleanup.status !== 'completed' || ['failed', 'partial'].includes(summary.comparison.status) || summary.reference.status === 'failed') process.exitCode = 1;
  } finally {
    process.off('SIGINT', cancel);
    process.off('SIGTERM', cancel);
  }
}
try { await main(); }
catch (error) { print({ error: error.message }); process.exitCode = 1; }
