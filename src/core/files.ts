import { createHash, randomUUID } from 'node:crypto';
import { lstat, mkdir, readFile, realpath, rename, writeFile, rm } from 'node:fs/promises';
import path from 'node:path';

export class VError extends Error {
  constructor(public code: string, message: string, public exitCode = 2, public details?: unknown) { super(message); }
}
export const digest = (data: string | Uint8Array): string => createHash('sha256').update(data).digest('hex');
export async function safePath(root: string, relative: string, requireExisting = true): Promise<string> {
  if (!relative || path.isAbsolute(relative) || /^[a-z]:/i.test(relative) || relative.split(/[\\/]/).some(p => !p || p === '.' || p === '..' || p.includes(':'))) {
    throw new VError('UNSAFE_PATH', `Unsafe relative path: ${relative}`);
  }
  const base = await realpath(root);
  let cursor = base;
  for (const part of relative.split(/[\\/]/)) {
    cursor = path.join(cursor, part);
    try {
      const stat = await lstat(cursor);
      if (stat.isSymbolicLink()) throw new VError('UNSAFE_PATH', `Symbolic links/reparse links are unsupported: ${relative}`);
      const actual = await realpath(cursor);
      const rel = path.relative(base, actual);
      if (rel.startsWith('..') || path.isAbsolute(rel)) throw new VError('UNSAFE_PATH', `Path escapes project: ${relative}`);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT' && !requireExisting) continue;
      throw error;
    }
  }
  return cursor;
}
export async function atomicJson(file: string, data: unknown): Promise<void> {
  await mkdir(path.dirname(file), { recursive: true });
  const temporary = `${file}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporary, `${JSON.stringify(data, null, 2)}\n`, { flag: 'wx' });
    await rename(temporary, file);
  } finally { await rm(temporary, { force: true }); }
}
export async function readJson(file: string): Promise<unknown> { return JSON.parse(await readFile(file, 'utf8')); }
export function requireUnique(values: string[], label: string): void {
  if (new Set(values).size !== values.length) throw new VError('DUPLICATE_ID', `Duplicate ${label}`);
}
