import { readFile } from 'node:fs/promises';

// The standalone backend package hides the checkout's package self-reference.
// Installed consumers use the public import; the checkout reads the same ESM
// export from its repository manifest instead of requiring a self-install.
let entry;
try { entry = import.meta.resolve('veripaka/core'); }
catch (error) {
  if (error.code !== 'ERR_MODULE_NOT_FOUND') throw error;
  const root = new URL('../../../', import.meta.url);
  const manifest = JSON.parse(await readFile(new URL('package.json', root), 'utf8'));
  if (manifest.name !== 'veripaka') throw error;
  entry = new URL(manifest.exports['./core'].import, root).href;
}
export const { defineFlow, runFlow, assertSeparateDirectories, compareCollections, createReference, jsonValues } = await import(entry);
