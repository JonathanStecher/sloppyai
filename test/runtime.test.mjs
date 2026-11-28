import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { audit } from '../src/audit.mjs';
import { loadConfig } from '../src/config.mjs';
import { improveLoop } from '../src/loop.mjs';
import { runtimeRegressed } from '../src/runtime.mjs';
import { validate } from '../src/schema.mjs';
import { improvementGuidance } from '../src/guidance.mjs';
import { fixture } from './helpers.mjs';

test('inventories unfamiliar UTF-8 source, web and server languages without scanning raw log files', async t => {
  const f = await fixture(t, { 'components/Counter.vue': '<template>Count</template>', 'server/main.go': 'package main', 'custom.unknown': 'local source', 'server.log': 'ERROR: private local value' });
  const { report } = await audit(f.target);
  assert.deepEqual(report.inventory.languages.map(item => item.name), ['Go', 'Other UTF-8', 'Vue']);
  assert.equal(report.inventory.uiFiles, 1);
  assert.equal(report.inventory.backendFiles, 1);
  assert.equal(report.inventory.builtInFiles, 0);
  assert.ok(!JSON.stringify(report).includes('private local value'));
});

test('full review records missing browser scope and samples authorized commands and bounded logs', async t => {
  const f = await fixture(t, { 'components/Counter.vue': '<template>Count</template>', 'server.log': 'ERROR: client_secret=fixture-value\nWARN: sample warning\n' });
  const result = await improveLoop(f.target, {
    output: f.output, fullReview: true, allowExec: true,
    config: { logs: ['server.log'], checks: [{ name: 'Fixture backend', command: [process.execPath, '-e', "console.warn('WARN: fixture warning')"] }] }
  });
  assert.equal(result.report.runtime.visual.status, 'unassessed');
  assert.equal(result.report.runtime.logs[0].errors, 1);
  assert.equal(result.report.runtime.commands[0].samples[0].warnings, 1);
  assert.ok(!JSON.stringify(result.report).includes('fixture-value'));
  await assert.rejects(loadConfig(f.target, { config: { visual: { url: 'https://host.invalid/path' } } }), error => error.code === 'INVALID_PREVIEW');
});

test('rendered review captures actual mobile overflow in Chromium', async t => {
  const f = await fixture(t, { 'index.html': '<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><main><h1>Measured fixture</h1><button><span aria-hidden="true">→</span></button></main><script>setTimeout(() => { const main = document.querySelector("main"); main.style.width = "720px"; main.id = "ready"; }, 350)</script></body></html>' });
  const result = await improveLoop(f.target, { output: f.output, allowExec: true, fullReview: true, config: { visual: { themes: ['light'], readySelector: '#ready' } } });
  if (result.report.runtime.visual.status === 'unassessed' && !process.env.SLOPPYAI_REQUIRE_BROWSER) {
    t.skip(result.report.runtime.visual.reason);
    return;
  }
  assert.equal(result.report.runtime.visual.status, 'captured');
  assert.deepEqual(result.report.runtime.visual.captures.map(item => item.viewport), ['desktop', 'mobile']);
  const capture = result.report.runtime.visual.captures.find(item => item.viewport === 'mobile');
  assert.ok(capture.horizontalOverflow > 250);
  assert.equal(capture.unnamedButtons, 1);
  assert.equal((await readFile(path.join(f.output, capture.screenshot))).subarray(1, 4).toString(), 'PNG');
  assert.equal(runtimeRegressed(result.report.runtime, { visual: { captures: [] } }), true);
});

test('configured delivery width captures a layout missed by the default desktop and phone pair', async t => {
  const f = await fixture(t, { 'index.html': '<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width, initial-scale=1"><title>Delivery width fixture</title><style>body{margin:0}main{width:100%}@media(min-width:700px) and (max-width:1000px){main{width:1200px}}</style></head><body><main><h1>Product details</h1></main></body></html>' });
  const viewports = [{ name: 'desktop', width: 1440, height: 900 }, { name: 'panel', width: 859, height: 828 }, { name: 'mobile', width: 390, height: 844 }];
  const result = await improveLoop(f.target, { output: f.output, allowExec: true, fullReview: true, config: { visual: { themes: ['light'], viewports } } });
  if (result.report.runtime.visual.status === 'unassessed' && !process.env.SLOPPYAI_REQUIRE_BROWSER) {
    t.skip(result.report.runtime.visual.reason);
    return;
  }
  const captures = result.report.runtime.visual.captures;
  assert.equal(result.report.runtime.visual.status, 'captured');
  assert.deepEqual(captures.map(({ viewport, width, height }) => ({ name: viewport, width, height })), viewports);
  assert.equal(captures.find(item => item.viewport === 'desktop').horizontalOverflow, 0);
  assert.equal(captures.find(item => item.viewport === 'mobile').horizontalOverflow, 0);
  const panel = captures.find(item => item.viewport === 'panel');
  assert.ok(panel.horizontalOverflow > 300);
  const unsafe = structuredClone(result.report);
  unsafe.runtime.visual.captures[1].screenshot = '../outside.png';
  await assert.rejects(validate('report', unsafe), error => error.code === 'INVALID_REPORT');
  assert.equal((await readFile(path.join(f.output, panel.screenshot))).subarray(1, 4).toString(), 'PNG');
  const guidance = improvementGuidance(await audit(f.target, { config: { visual: { themes: ['light'], viewports } } }));
  assert.deepEqual(guidance.designReview.productComposition.deliveryViewports, viewports);
  assert.ok(guidance.designReview.productComposition.outcomes.every(item => item.status === 'not_assessed'));
});

test('viewport configuration bounds dimensions, count, names and uniqueness', async t => {
  const f = await fixture(t, { 'index.html': '<h1>Product details</h1>' });
  const viewport = { name: 'panel', width: 859, height: 828 };
  const valid = await loadConfig(f.target, { config: { visual: { viewports: [viewport] } } });
  assert.deepEqual(valid.config.visual.viewports, [viewport]);
  for (const viewports of [[], [null], [{ ...viewport, width: 2561 }], [{ ...viewport, height: 2161 }], [{ ...viewport, width: 239 }], [{ ...viewport, height: 1 }], [{ ...viewport, width: 859.5 }], [{ ...viewport, name: '../escape' }], Array.from({ length: 5 }, (_, index) => ({ ...viewport, name: 'view-' + index }))]) {
    await assert.rejects(loadConfig(f.target, { config: { visual: { viewports } } }));
  }
  await assert.rejects(loadConfig(f.target, { config: { visual: { viewports: [viewport, { ...viewport, width: 900 }] } } }), error => error.code === 'DUPLICATE_VIEWPORT_NAME');
});

test('runtime comparison requires matching dimensions and preserves additional comparable views', () => {
  const capture = { route: '/', viewport: 'panel', theme: 'light', width: 859, height: 828, status: 'captured', horizontalOverflow: 0, pageErrors: 0, consoleErrors: 0, failedResponses: 0, unnamedButtons: 0 };
  const baseline = { visual: { captures: [capture] } };
  assert.equal(runtimeRegressed(baseline, structuredClone(baseline)), false);
  assert.equal(runtimeRegressed(baseline, { visual: { captures: [{ ...capture, width: 1440 }] } }), true);
  assert.equal(runtimeRegressed(baseline, { visual: { captures: [{ ...capture, height: 900 }] } }), true);
  assert.equal(runtimeRegressed(baseline, { visual: { captures: [capture, { ...capture, viewport: 'desktop', width: 1440 }] } }), false);
});

test('includes fresh renders from a project UI runner and rejects stale evidence', async t => {
  const f = await fixture(t, { 'App.swift': 'struct App {}' });
  const config = { visual: { artifacts: ['render.png'] } };
  const create = 'require("node:fs").writeFileSync("render.png", Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII=", "base64"))';
  const options = { output: f.output, fullReview: true, allowExec: true };
  const fresh = await improveLoop(f.target, { ...options, config: { ...config, checks: [{ name: 'Fixture UI', command: [process.execPath, '-e', create] }] } });
  const image = fresh.report.runtime.projectImages[0];
  assert.deepEqual([image.status, image.width, image.height], ['captured', 1, 1]);
  assert.ok((await readFile(path.join(f.output, 'report.html'), 'utf8')).includes(image.screenshot));
  const stale = await improveLoop(f.target, { ...options, config });
  assert.equal(stale.report.runtime.projectImages[0].status, 'stale');
  assert.equal(runtimeRegressed(fresh.report.runtime, stale.report.runtime), true);
});
