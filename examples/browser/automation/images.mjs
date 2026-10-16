import { readFile } from 'node:fs/promises';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';

async function readPng(file) {
  try { return PNG.sync.read(await readFile(file)); }
  catch (error) { throw new Error(`Could not decode a PNG observation: ${file}`, { cause: error }); }
}
export const pngPixels = {
  id: 'png-pixelmatch/1',
  options: { threshold: 0.1, includeAA: false, alpha: 0.1 },
  async compare(before, after, { run, id }) {
    if (before.mediaType !== 'image/png' || after.mediaType !== 'image/png') return { status: 'incompatible' };
    const left = await readPng(before.path);
    const right = await readPng(after.path);
    if (left.width !== right.width || left.height !== right.height) {
      return { status: 'incompatible', details: { referenceSize: [left.width, left.height], currentSize: [right.width, right.height] } };
    }
    const diff = new PNG({ width: left.width, height: left.height });
    const changedPixels = pixelmatch(left.data, right.data, diff.data, left.width, left.height, pngPixels.options);
    const details = { changedPixels, totalPixels: left.width * left.height };
    if (changedPixels) {
      const artifact = await run.file(`${id}.diff`, PNG.sync.write(diff), { mediaType: 'image/png', extension: 'png' });
      details.diffArtifact = artifact.id;
    }
    return { status: changedPixels ? 'different' : 'unchanged', details };
  },
};

export default pngPixels;
