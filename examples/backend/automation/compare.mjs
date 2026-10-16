import { parseArgs } from 'node:util';
import { compareCollections } from './sdk.mjs';
import { jsonValues } from './materials.mjs';

try {
  const { values } = parseArgs({ options: { current: { type: 'string' }, reference: { type: 'string' }, output: { type: 'string' } } });
  if (!values.current || !values.reference || !values.output) throw new Error('Provide --current, --reference and a new --output directory.');
  const result = await compareCollections({ current: values.current, reference: values.reference, directory: values.output, method: jsonValues });
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  if (result.status !== 'completed') process.exitCode = 1;
} catch (error) { process.stderr.write(`${error.message}\n`); process.exitCode = 1; }
