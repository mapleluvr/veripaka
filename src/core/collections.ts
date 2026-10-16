import { mkdir, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import { digest, requireUnique, safePath } from '../files.js';
import { jsonBytes, requireFilename } from './values.js';
import type { Artifact, ArtifactHandle } from './types.js';

const artifactSchema = z.object({
  id: z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9._:-]*$/), file: z.string().min(1),
  mediaType: z.string().min(1), size: z.number().int().nonnegative(), sha256: z.string().regex(/^[a-f0-9]{64}$/),
  step: z.string().optional(),
});
const collectionSchema = z.looseObject({
  schema: z.enum(['veripaka.activity/v0', 'veripaka.reference/v0']),
  scenario: z.string().min(1), inputs: z.unknown().optional(), artifacts: z.array(artifactSchema),
  execution: z.looseObject({ status: z.enum(['running', 'completed', 'failed', 'interrupted']), error: z.string().optional() }).optional(),
});
export interface Collection {
  directory: string;
  manifestSha256: string;
  scenario: string;
  inputs: unknown;
  artifacts: Artifact[];
  execution?: string;
  kind: 'run' | 'reference';
  record: Record<string, unknown>;
}
async function canonicalTarget(target: string): Promise<string> {
  const absolute = path.resolve(target);
  try { return await realpath(absolute); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    return path.join(await canonicalTarget(path.dirname(absolute)), path.basename(absolute));
  }
}
function contains(parent: string, child: string): boolean {
  const relative = path.relative(parent, child);
  return relative === '' || (relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative));
}
export async function requireSeparate(first: string, second: string): Promise<void> {
  const a = await canonicalTarget(first);
  const b = await canonicalTarget(second);
  if (contains(a, b) || contains(b, a)) throw new Error('Run and reference/output directories must be separate and cannot overlap.');
}
export async function loadCollection(directory: string, kind: 'run' | 'reference', options: { allowActive?: boolean } = {}): Promise<Collection> {
  const root = path.resolve(directory);
  const file = await safePath(root, kind === 'run' ? 'record.json' : 'reference.json');
  const bytes = await readFile(file);
  let parsed: z.infer<typeof collectionSchema>;
  try { parsed = collectionSchema.parse(JSON.parse(bytes.toString('utf8'))); }
  catch (error) { throw new Error(`Invalid ${kind} manifest.`, { cause: error }); }
  const expected = kind === 'run' ? 'veripaka.activity/v0' : 'veripaka.reference/v0';
  if (parsed.schema !== expected) throw new Error(`This is not a ${kind} collection.`);
  if (kind === 'run' && !options.allowActive && (!parsed.execution || parsed.execution.status === 'running')) throw new Error('Finish the capture before reading its collection.');
  requireUnique(parsed.artifacts.map(item => item.id), 'observation identities');
  requireUnique(parsed.artifacts.map(item => item.file.toLowerCase()), 'observation filenames');
  if (kind === 'run' && !options.allowActive) {
    const states = z.object({
      finishedAt: z.string().min(1),
      cleanup: z.object({ status: z.enum(['completed', 'failed']) }),
      steps: z.array(z.object({ status: z.enum(['completed', 'failed']) })),
    }).safeParse(parsed);
    if (!states.success) throw new Error('Unfinished capture: running steps or cleanup cannot be reused.');
  }
  for (const artifact of parsed.artifacts) {
    if (!artifact.file.startsWith('artifacts/')) throw new Error(`Invalid artifact file: ${artifact.file}`);
    requireFilename(artifact.file.slice('artifacts/'.length));
  }
  return {
    kind, record: parsed,
    directory: root, manifestSha256: digest(bytes), scenario: parsed.scenario, inputs: parsed.inputs ?? {},
    artifacts: parsed.artifacts, execution: parsed.execution?.status,
  };
}
export async function checkedArtifact(collection: Collection, artifact: Artifact): Promise<ArtifactHandle> {
  const file = await safePath(collection.directory, artifact.file);
  const bytes = await readFile(file);
  if (bytes.length !== artifact.size || digest(bytes) !== artifact.sha256) throw new Error(`Capture changed or has a different digest: ${artifact.id}`);
  return { ...artifact, path: file };
}

/** Copy selected observations into a new reference with an independent lifetime. */
export async function createReference(options: { from: string; to: string; ids?: string[]; reason?: string }): Promise<void> {
  await requireSeparate(options.from, options.to);
  const source = await loadCollection(options.from, 'run');
  const selected = options.ids ?? source.artifacts.map(item => item.id);
  requireUnique(selected, 'selected observation identities');
  const artifacts = selected.map(id => {
    const artifact = source.artifacts.find(item => item.id === id);
    if (!artifact) throw new Error(`Observation is absent: ${id}`);
    return artifact;
  });
  if (!artifacts.length) throw new Error('Select at least one observation for a reference.');
  const destination = path.resolve(options.to);
  await mkdir(path.dirname(destination), { recursive: true });
  await mkdir(destination);
  try {
    await mkdir(path.join(destination, 'artifacts'));
    for (const artifact of artifacts) {
      const input = await checkedArtifact(source, artifact);
      const bytes = await readFile(input.path);
      if (digest(bytes) !== artifact.sha256) throw new Error(`Capture changed while copying: ${artifact.id}`);
      const output = await safePath(destination, artifact.file, false);
      await mkdir(path.dirname(output), { recursive: true });
      await writeFile(output, bytes, { flag: 'wx' });
    }
    await writeFile(path.join(destination, 'reference.json'), jsonBytes({
      schema: 'veripaka.reference/v0', scenario: source.scenario, createdAt: new Date().toISOString(),
      inputs: source.inputs, sourceManifestSha256: source.manifestSha256, sourceExecution: source.execution,
      reason: options.reason ?? '', environment: source.record.environment ?? {}, metadata: source.record.metadata ?? {}, artifacts,
    }), { flag: 'wx' });
  } catch (error) {
    await rm(destination, { recursive: true, force: true });
    throw error;
  }
}
