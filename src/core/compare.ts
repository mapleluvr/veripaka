import path from 'node:path';
import { checkedArtifact, loadCollection, requireSeparate } from './collections.js';
import { errorMessage, withRun } from './run.js';
import { requireUnique } from '../files.js';
import { comparisonMethod } from './methods.js';
import { jsonSnapshot } from './values.js';
import type { ComparisonMethod, ComparisonObservation, ComparisonResult } from './types.js';

/** Compare saved observations in a new run; the capture process and its tools need not be alive. */
export async function compareCollections(options: {
  current: string;
  reference: string;
  directory: string;
  method: ComparisonMethod;
  ids?: string[];
  signal?: AbortSignal;
}): Promise<ComparisonResult> {
  const method = comparisonMethod(options.method);
  await requireSeparate(options.directory, options.current);
  await requireSeparate(options.directory, options.reference);
  const result: ComparisonResult = {
    schema: 'veripaka.comparison/v0', status: 'failed',
    method: { id: method.id, options: jsonSnapshot(method.options ?? {}) },
    current: path.resolve(options.current), reference: path.resolve(options.reference), observations: [],
  };
  if (options.ids) { requireUnique(options.ids, 'comparison identities'); result.selection = [...options.ids]; }
  const report = await withRun({ directory: options.directory, scenario: 'collection-comparison', signal: options.signal, inputs: {
    current: result.current, reference: result.reference, method: result.method,
  } }, async run => {
    try {
      const current = await loadCollection(options.current, 'run');
      const reference = await loadCollection(options.reference, 'reference');
      result.currentManifestSha256 = current.manifestSha256;
      result.referenceManifestSha256 = reference.manifestSha256;
      result.currentExecution = current.execution;
      result.currentInputs = current.inputs;
      result.referenceInputs = reference.inputs;
      if (current.scenario !== reference.scenario) throw new Error('Reference and current observations belong to different scenarios.');
      const ids = options.ids ?? [...new Set([...reference.artifacts, ...current.artifacts].map(item => item.id))].sort();
      if (!ids.length) throw new Error('There are no observations to compare.');
      for (const id of ids) {
        const before = reference.artifacts.find(item => item.id === id);
        const after = current.artifacts.find(item => item.id === id);
        const observation: ComparisonObservation = { id, status: 'failed' };
        result.observations.push(observation);
        if (before) observation.reference = before.file;
        if (after) observation.current = after.file;
        if (!before && !after) { observation.status = 'failed'; observation.error = 'Selected observation absent from both collections.'; continue; }
        if (!before || !after) {
          try {
            if (before) await checkedArtifact(reference, before);
            if (after) await checkedArtifact(current, after);
            observation.status = before ? 'missing-current' : 'missing-reference';
          } catch (error) { observation.status = 'failed'; observation.error = errorMessage(error); }
          continue;
        }
        try {
          await run.step(`compare:${id}`, async () => {
            const left = await checkedArtifact(reference, before);
            const right = await checkedArtifact(current, after);
            if (left.mediaType !== right.mediaType) {
              observation.status = 'incompatible';
              observation.details = { referenceMediaType: left.mediaType, currentMediaType: right.mediaType };
              return;
            }
            const outcome = await method.compare(left, right, { run, id });
            jsonSnapshot(outcome);
            if (!['unchanged', 'different', 'incompatible'].includes(outcome.status)) throw new Error(`Invalid comparison outcome at ${id}`);
            observation.status = outcome.status;
            if (outcome.details !== undefined) observation.details = outcome.details;
          });
        } catch (error) {
          observation.status = 'failed';
          observation.error = errorMessage(error);
        }
      }
      if (result.observations.some(item => item.status === 'failed')) result.status = 'failed';
      else if (result.observations.some(item => ['incompatible', 'missing-current', 'missing-reference'].includes(item.status))) result.status = 'partial';
      else {
        result.status = 'completed';
        result.changed = result.observations.filter(item => item.status === 'different').length;
      }
    } catch (error) {
      result.status = 'failed';
      result.error = errorMessage(error);
    }
    await run.json('comparison', result, { filename: 'comparison.json' });
  });
  if (report.execution.status !== 'completed') throw new Error(report.execution.error ?? 'Could not save the comparison result.');
  return result;
}
