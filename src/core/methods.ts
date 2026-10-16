import { readFile } from 'node:fs/promises';
import { isDeepStrictEqual } from 'node:util';
import type { ComparisonMethod } from './types.js';
import { jsonSnapshot } from './values.js';
async function readJson(file: string): Promise<unknown> {
  try { return JSON.parse(await readFile(file, 'utf8')); }
  catch (error) { throw new Error(`Invalid JSON observation: ${file}`, { cause: error }); }
}
export const jsonValues: ComparisonMethod = {
  id: 'json-values/1', options: {},
  async compare(before, after) {
    if (before.mediaType !== 'application/json' || after.mediaType !== 'application/json') return { status: 'incompatible' };
    const left = await readJson(before.path); const right = await readJson(after.path);
    return { status: isDeepStrictEqual(left, right) ? 'unchanged' : 'different', details: { before: left, after: right } };
  },
};
export const textValues: ComparisonMethod = {
  id: 'utf8-text/1', options: { normalization: 'none' },
  async compare(before, after) {
    if (!before.mediaType.startsWith('text/')) return { status: 'incompatible' };
    const decoder = new TextDecoder('utf-8', { fatal: true });
    const left = decoder.decode(await readFile(before.path)); const right = decoder.decode(await readFile(after.path));
    return { status: left === right ? 'unchanged' : 'different', details: { before: left, after: right } };
  },
};
export const byteValues: ComparisonMethod = {
  id: 'exact-bytes/1', options: {},
  async compare(before, after) {
    const left = await readFile(before.path); const right = await readFile(after.path);
    return { status: left.equals(right) ? 'unchanged' : 'different', details: { beforeSize: left.length, afterSize: right.length } };
  },
};
export function comparisonMethod(value: unknown): ComparisonMethod {
  if (!value || typeof value !== 'object' || !('compare' in value) || typeof value.compare !== 'function' || !('id' in value) || typeof value.id !== 'string' || !value.id.trim()) throw new Error('A comparison method needs an id and compare function.');
  const method = value as ComparisonMethod;
  jsonSnapshot(method.options ?? {});
  return method;
}
