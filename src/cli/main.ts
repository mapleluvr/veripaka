#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { realpath } from 'node:fs/promises';
import { z } from 'zod';
import { VError } from '../core/files.js';
import { automationCommand, automationHelp } from './automation.js';

async function main(): Promise<void> {
  let command = 'unknown';
  try {
    const { values, positionals } = parseArgs({ allowPositionals: true, options: {
      project: { type: 'string' }, input: { type: 'string' }, json: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
      output: { type: 'string' }, reference: { type: 'string' }, method: { type: 'string' }, ids: { type: 'string' }, reason: { type: 'string' },
    } });
    const root = await realpath(values.project ?? process.cwd());
    const [verb] = positionals;
    command = verb ?? 'help';
    let data: unknown;
    let code = 0;
    if (values.help || !verb || verb === 'help') {
      data = { commands: [...automationHelp], supported: 'Node 24; ordinary ESM flows, recorded observations and independent comparisons', nextAction: 'Read the project context and flow instructions before executing software operations.' };
    } else if (['flow', 'activity', 'reference', 'compare'].includes(verb)) {
      const response = await automationCommand(root, positionals, values);
      data = response.data; code = response.code;
    } else throw new VError('UNSUPPORTED_COMMAND', `${positionals.join(' ')} is not supported`);
    process.stdout.write(`${JSON.stringify({ schema: 'veripaka.cli/v0', ok: code === 0, command, data })}\n`);
    process.exitCode = code;
  } catch (error) {
    const code = error instanceof VError ? error.code : error instanceof z.ZodError ? 'INVALID_SCHEMA' : (error as NodeJS.ErrnoException).code ?? 'INTERNAL_ERROR';
    const exitCode = error instanceof VError ? error.exitCode : error instanceof z.ZodError ? 2 : 3;
    process.stdout.write(`${JSON.stringify({ schema: 'veripaka.cli/v0', ok: false, command, error: { code, message: error instanceof Error ? error.message : String(error), nextAction: 'Resolve the reported prerequisite; do not invent a successful result.' } })}\n`);
    process.exitCode = exitCode;
  }
}
await main();
