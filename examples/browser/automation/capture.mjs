import path from 'node:path';
import { parseArgs } from 'node:util';
import { assertSeparateDirectories, createReference, runFlow } from 'veripaka/core';
import flow from './flow.mjs';

async function main() {
  const { values } = parseArgs({ options: {
    output: { type: 'string' }, 'save-reference': { type: 'string' },
    accent: { type: 'string', default: '#2563eb' }, width: { type: 'string', default: '800' },
  } });
  if (!values.output) throw new Error('Provide --output <new-directory>.');
  if (values['save-reference']) await assertSeparateDirectories(values.output, values['save-reference']);
  const controller = new AbortController();
  const cancel = () => controller.abort(new Error('Browser capture interrupted.'));
  process.once('SIGINT', cancel);
  process.once('SIGTERM', cancel);
  let report;
  try {
    report = await runFlow(flow, { directory: values.output, input: { accent: values.accent, width: Number(values.width) }, signal: controller.signal });
    if (values['save-reference'] && report.execution.status === 'completed' && report.cleanup.status === 'completed') {
      await createReference({ from: values.output, to: values['save-reference'], reason: 'Selected example screenshots.' });
    }
  } finally {
    process.off('SIGINT', cancel);
    process.off('SIGTERM', cancel);
  }
  process.stdout.write(`${JSON.stringify({ directory: path.resolve(values.output), execution: report.execution, cleanup: report.cleanup }, null, 2)}\n`);
  if (report.execution.status !== 'completed' || report.cleanup.status !== 'completed') process.exitCode = 1;
}
try { await main(); }
catch (error) { process.stderr.write(`${error.message}\n`); process.exitCode = 1; }
