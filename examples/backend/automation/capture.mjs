import { readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { defineFlow, runFlow } from './sdk.mjs';

const settingsFlow = defineFlow({
  id: 'settings-restart/2',
  title: 'Save settings and read them after creating a new service instance',
  parseInput(input) {
    const theme = input.theme ?? 'dark';
    if (!['light', 'dark'].includes(theme)) throw new Error('Theme must be light or dark.');
    return { theme, serviceFile: input.serviceFile ?? fileURLToPath(new URL('../src/server.mjs', import.meta.url)) };
  },
  async run(run, { theme, serviceFile }) {
    const sourceDigest = createHash('sha256').update(await readFile(serviceFile)).digest('hex');
    await run.note('Service module used for this capture.', { file: serviceFile, sha256: sourceDigest });
    const dataDirectory = path.join(run.directory, 'data');
    let app;
    run.onCleanup('private-data', () => rm(dataDirectory, { recursive: true, force: true }));
    run.onCleanup('service', async () => { if (app) await app.close(); });
    const { startService } = await import(pathToFileURL(serviceFile).href);
    const observe = (id, method = 'GET', body) => run.step(id, async () => {
      const response = await fetch(`${app.url}/settings`, {
        method, headers: body === undefined ? {} : { 'content-type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.any([run.signal, AbortSignal.timeout(5000)]),
      });
      await run.json(id, { status: response.status, body: await response.json() });
    });
    await run.step('start', async () => { app = await startService(dataDirectory); });
    await observe('initial');
    await observe('save-response', 'PUT', { theme });
    await observe('after-save');
    await run.step('restart', async () => {
      await app.close();
      app = undefined;
      app = await startService(dataDirectory);
    });
    await observe('after-restart');
  },
});

export default settingsFlow;

export async function captureSettings({ directory, serviceFile, theme, signal }) {
  return runFlow(settingsFlow, { directory, input: { serviceFile, theme }, signal });
}
