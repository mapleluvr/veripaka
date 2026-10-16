import { defineFlow } from 'veripaka/core';
import { startApp } from '../app.mjs';
import { launchBrowser } from './browser.mjs';

export default defineFlow({
  id: 'browser-settings/1',
  title: 'Open settings, choose a theme and save screenshots',
  parseInput(input) {
    const width = input.width ?? 800;
    const accent = input.accent ?? '#2563eb';
    if (!Number.isInteger(width) || width < 480 || width > 1920) throw new Error('Viewport width must be an integer from 480 to 1920.');
    if (!/^#[a-f0-9]{6}$/i.test(accent)) throw new Error('Use a six-digit CSS accent color.');
    return { accent, viewport: { width, height: 600 }, scale: 1, locale: 'en-US', timezone: 'UTC' };
  },
  async run(run, input) {
    const app = await startApp({ accent: input.accent });
    run.onCleanup('example-server', () => app.close());
    const browser = await launchBrowser();
    run.onCleanup('owned-browser', () => browser.close());
    await run.note('Browser used for capture.', { version: browser.version() });
    const page = await browser.newPage({ viewport: input.viewport, deviceScaleFactor: input.scale, locale: input.locale, timezoneId: input.timezone, reducedMotion: 'reduce' });
    await run.step('open', () => page.goto(app.url, { waitUntil: 'networkidle', timeout: 15000 }));
    await run.step('initial', async () => {
      await run.file('initial', await page.screenshot({ animations: 'disabled' }), { mediaType: 'image/png', extension: 'png' });
    });
    await run.step('save', async () => {
      await page.getByLabel('Theme', { exact: true }).selectOption('dark');
      await page.getByRole('button', { name: 'Save settings' }).click();
      await page.getByRole('status').filter({ hasText: 'Saved: dark' }).waitFor({ timeout: 5000 });
    });
    await run.step('saved', async () => {
      await run.file('saved', await page.screenshot({ animations: 'disabled' }), { mediaType: 'image/png', extension: 'png' });
    });
  },
});
