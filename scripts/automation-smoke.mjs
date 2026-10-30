import { spawnSync } from 'node:child_process';
import { readFile, writeFile, mkdir, rm, cp } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const root = fileURLToPath(new URL('../', import.meta.url));
const evidence = path.join(root, '.temp', 'automation-smoke', `${Date.now()}`);
const consumer = path.join(evidence, 'consumer');
const npm = process.env.npm_execpath;
if (!npm) throw new Error('Run through npm run smoke:automation so the active npm CLI is known.');
await mkdir(consumer, { recursive: true });
const calls = [];
function node(args, cwd = consumer, allowed = [0], env = {}) {
  const response = spawnSync(process.execPath, args, { cwd, encoding: 'utf8', env: { ...process.env, ...env }, timeout: 90000 });
  const item = { args, cwd, code: response.status, stdout: response.stdout, stderr: response.stderr, error: response.error?.message };
  calls.push(item);
  assert.ok(allowed.includes(response.status), JSON.stringify(item));
  return response.stdout;
}
try {
  const packed = JSON.parse(node([npm, 'pack', '--ignore-scripts', '--json', '--pack-destination', evidence], root))[0];
  const tarball = path.join(evidence, packed.filename);
  for (const required of [
    'dist/src/core/index.js', 'dist/src/core/index.d.ts',
    'skills/veripaka/references/automation.md', 'examples/README.md',
    'examples/backend/README.md', 'examples/browser/README.md',
    'scripts/README.md', 'assets/logo/veripaka-title.png',
  ]) assert.ok(packed.files.some(file => file.path === required), `Missing package entry: ${required}`);
  for (const file of packed.files) {
    assert.ok(!/(^|\/)(node_modules|\.temp|\.pi|\.veripaka|\.git)(\/|$)/.test(file.path), `Local state in package: ${file.path}`);
    assert.ok(!file.path.startsWith('docs/implementation/evidence/'), `Raw archive in package: ${file.path}`);
    assert.ok(!/\.tgz$|(^|\/)\.env($|\.)/.test(file.path), `Local archive or environment file in package: ${file.path}`);
    if (file.path.startsWith('assets/logo/')) assert.equal(file.path, 'assets/logo/veripaka-title.png');
  }
  await writeFile(path.join(consumer, 'package.json'), JSON.stringify({ name: 'veripaka-smoke-consumer', private: true, type: 'module' }));
  const manifest = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
  const dependencies = ['playwright-core', 'pngjs', 'pixelmatch'].map(name => `${name}@${manifest.devDependencies[name]}`);
  node([npm, 'install', ...(process.argv.includes('--offline') ? ['--offline'] : []), '--ignore-scripts', '--no-audit', '--no-fund', tarball, ...dependencies]);
  const installed = path.join(consumer, 'node_modules/veripaka');
  for (const file of ['skills/veripaka/SKILL.md', 'skills/veripaka/references/automation.md', 'docs/state/README.md']) {
    assert.deepEqual(await readFile(path.join(installed, file)), await readFile(path.join(root, file)));
  }
  const launcher = path.join(installed, 'skills/_shared/run-veripaka.mjs');
  function cli(args, allowed = [0], env, project = consumer) {
    return JSON.parse(node([launcher, '--project', project, ...args, '--json'], consumer, allowed, env));
  }
  cli(['flow', 'new', 'flows/example']);
  await writeFile(path.join(consumer, 'input.json'), '{"value":1}');
  cli(['flow', 'run', 'flows/example/flow.mjs', '--input', 'input.json', '--output', 'runs/first']);
  cli(['reference', 'create', 'runs/first', '--output', 'references/example', '--reason', 'Installed sample']);
  await writeFile(path.join(consumer, 'input.json'), '{"value":2}');
  cli(['flow', 'run', 'flows/example/flow.mjs', '--input', 'input.json', '--output', 'runs/second']);
  assert.equal(cli(['compare', 'runs/second', '--reference', 'references/example', '--output', 'runs/diff', '--method', 'json']).data.changed, 1);
  cli(['activity', 'export', 'runs/second', '--output', 'reports/selected', '--ids', 'response']);
  await rm(path.join(consumer, 'runs/second'), { recursive: true });
  assert.equal(cli(['activity', 'inspect', 'reports/selected']).data.integrity, 'verified');
  const http = 'node_modules/veripaka/examples/backend/automation/capture.mjs';
  cli(['flow', 'run', http, '--output', 'runs/http-first']);
  cli(['reference', 'create', 'runs/http-first', '--output', 'references/http']);
  cli(['flow', 'run', http, '--output', 'runs/http-second']);
  const httpComparison = cli(['compare', 'runs/http-second', '--reference', 'references/http', '--output', 'runs/http-diff', '--method', 'json']).data;
  assert.equal(httpComparison.changed, 0);
  const browser = 'node_modules/veripaka/examples/browser/automation/flow.mjs';
  const imageMethod = 'node_modules/veripaka/examples/browser/automation/images.mjs';
  cli(['flow', 'run', browser, '--output', 'runs/browser-first']);
  cli(['reference', 'create', 'runs/browser-first', '--output', 'references/browser']);
  cli(['flow', 'run', browser, '--output', 'runs/browser-second']);
  const browserSame = cli(['compare', 'runs/browser-second', '--reference', 'references/browser', '--output', 'runs/browser-same', '--method', imageMethod], [0], { VERIPAKA_BROWSER_EXECUTABLE: 'intentionally-not-an-executable' }).data;
  assert.equal(browserSame.changed, 0);
  await writeFile(path.join(consumer, 'browser-changed.json'), '{"accent":"#be123c"}');
  cli(['flow', 'run', browser, '--input', 'browser-changed.json', '--output', 'runs/browser-changed']);
  const browserChanged = cli(['compare', 'runs/browser-changed', '--reference', 'references/browser', '--output', 'runs/browser-diff', '--method', imageMethod], [0], { VERIPAKA_BROWSER_EXECUTABLE: 'intentionally-not-an-executable' }).data;
  assert.equal(browserChanged.changed, 2);
  await writeFile(path.join(consumer, 'consumer.ts'), `import {defineFlow,runFlow,withRun,runCommand,inspectCollection,jsonValues,compareCollections,type RunContext,type StepRecord,type Collection} from 'veripaka/core';
const flow=defineFlow({id:'consumer/1',title:'Consumer',parseInput(input:unknown){return String(input)},async run(run,input){await run.note(input);}});
void runFlow(flow,{directory:'unused',input:'value'});
const save=(run:RunContext)=>run.json('sample',{value:1});
void save; void withRun; void runCommand; void inspectCollection; void jsonValues; void compareCollections;
let step:StepRecord|undefined; let collection:Collection|undefined; void step; void collection;
`);
  node([path.join(root, 'node_modules/typescript/bin/tsc'), '--noEmit', '--strict', '--module', 'NodeNext', '--moduleResolution', 'NodeNext', '--target', 'ES2023', '--typeRoots', path.join(root, 'node_modules/@types'), 'consumer.ts']);
  const backend = path.join(consumer, 'backend');
  await cp(path.join(installed, 'examples/backend'), backend, { recursive: true });
  const applied = cli(['apply', 'backend', '--input', 'verification-input.json'], [0], {}, backend);
  const legacy = cli(['run', applied.data.runId], [0], {}, backend);
  assert.equal(legacy.data.verdict, 'scoped-pass');
  assert.equal(legacy.data.checks.length, 2);
  assert.ok(legacy.data.goals.some(goal => goal.id === 'sync' && goal.claims.length === 0));
  const summary = { consumer, tarball, packedBytes: packed.size, packedFiles: packed.files.length, http: httpComparison, browserSame, browserChanged, legacyVerdict: legacy.data.verdict, status: 'passed' };
  await writeFile(path.join(evidence, 'summary.json'), JSON.stringify(summary, null, 2));
  console.log(JSON.stringify({ evidence, ...summary }, null, 2));
} finally { await writeFile(path.join(evidence, 'calls.json'), JSON.stringify(calls, null, 2)); }
