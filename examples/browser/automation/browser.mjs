import { access } from 'node:fs/promises';
import { chromium } from 'playwright-core';

async function browserExecutable() {
  if (process.env.VERIPAKA_BROWSER_EXECUTABLE) return process.env.VERIPAKA_BROWSER_EXECUTABLE;
  const candidates = process.platform === 'win32' ? [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  ] : ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
  for (const candidate of candidates) {
    try { await access(candidate); return candidate; }
    catch { /* Try the next installed browser. */ }
  }
  throw new Error('Install Chrome/Chromium or set VERIPAKA_BROWSER_EXECUTABLE to its executable.');
}
export async function launchBrowser() {
  return chromium.launch({ executablePath: await browserExecutable(), headless: true, timeout: 15000 });
}
