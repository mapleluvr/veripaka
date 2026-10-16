import { access, mkdir, rm, writeFile, readFile } from 'node:fs/promises';
import path from 'node:path';
import { digest, requireUnique, safePath } from '../files.js';
import { checkedArtifact, loadCollection, requireSeparate, type Collection } from './collections.js';
import { errorMessage, jsonBytes } from './values.js';

async function collectionAt(directory: string, options: { allowActive?: boolean } = {}): Promise<Collection> {
  try { await access(path.join(directory, 'record.json')); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    return loadCollection(directory, 'reference');
  }
  return loadCollection(directory, 'run', options);
}
export async function inspectCollection(directory: string) {
  const collection = await collectionAt(directory, { allowActive: true });
  const artifacts = await Promise.all(collection.artifacts.map(async artifact => {
    try { await checkedArtifact(collection, artifact); return { ...artifact, integrity: 'verified' as const }; }
    catch (error) { return { ...artifact, integrity: 'mismatch' as const, error: errorMessage(error) }; }
  }));
  return {
    directory: collection.directory, kind: collection.kind, scenario: collection.scenario,
    manifestSha256: collection.manifestSha256, integrity: artifacts.every(a => a.integrity === 'verified') ? 'verified' : 'mismatch',
    record: collection.record, artifacts,
  };
}

/** Export selected files and their record; selection is not automatic redaction. */
export async function exportCollection(options: { from: string; to: string; ids?: string[] }): Promise<void> {
  await requireSeparate(options.from, options.to);
  const collection = await collectionAt(options.from);
  const ids = options.ids ?? collection.artifacts.map(a => a.id);
  requireUnique(ids, 'export observation identities');
  const selected = ids.map(id => {
    const artifact = collection.artifacts.find(a => a.id === id);
    if (!artifact) throw new Error(`Observation absent: ${id}`);
    return artifact;
  });
  // Validate before allocation, including files deliberately not selected for export.
  for (const artifact of collection.artifacts) await checkedArtifact(collection, artifact);
  const destination = path.resolve(options.to);
  await mkdir(path.dirname(destination), { recursive: true });
  await mkdir(destination);
  try {
    await mkdir(path.join(destination, 'artifacts'));
    for (const artifact of selected) {
      const input = await checkedArtifact(collection, artifact);
      const bytes = await readFile(input.path);
      if (digest(bytes) !== artifact.sha256) throw new Error(`File changed while exporting: ${artifact.id}`);
      await writeFile(await safePath(destination, artifact.file, false), bytes, { flag: 'wx' });
    }
    const filename = collection.kind === 'run' ? 'record.json' : 'reference.json';
    await writeFile(path.join(destination, filename), jsonBytes({ ...collection.record, artifacts: selected,
      exported: { at: new Date().toISOString(), sourceManifestSha256: collection.manifestSha256, selection: ids },
    }), { flag: 'wx' });
  } catch (error) { await rm(destination, { recursive: true, force: true }); throw error; }
}
