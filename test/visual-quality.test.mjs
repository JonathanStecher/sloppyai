import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { audit } from '../src/audit.mjs';
import { improvementGuidance } from '../src/guidance.mjs';
import { releaseChecklist } from '../src/release-checklist.mjs';
import { fixture } from './helpers.mjs';

const exec = promisify(execFile);

test('composition planning retains rejected scope without creating a taste finding or changing the artifact', async t => {
  const original = '<!doctype html><html lang="en"><head><title>Aster</title></head><body><main><h1>Aster Table Light</h1><p>Warm dimmable light, €149</p><button type="button">Add to bag</button></main></body></html>';
  const brief = { intent: 'A fictional lamp product introduction', changeScope: 'redesign', requestedChanges: ['Stronger identity beyond a headline and product photo'], preserve: ['€149 price', 'Working bag'] };
  const f = await fixture(t, { 'index.html': original, '.sloppyai.json': JSON.stringify({ designBrief: brief }) });
  const { stdout } = await exec(process.execPath, ['skills/sloppyai/scripts/sloppyai.mjs', 'plan', f.target, '--json', '--no-save']);
  const result = JSON.parse(stdout);
  const study = result.guidance.designReview.productComposition;
  assert.deepEqual(study.requestedChanges, brief.requestedChanges);
  assert.equal(study.status, 'not_assessed');
  assert.deepEqual(study.evidence, []);
  assert.ok(study.studyFields.includes('content_roles') && study.studyFields.includes('substitute_content_check'));
  assert.ok(study.outcomes.every(item => item.status === 'not_assessed' && item.evidence.length === 0));
  assert.ok(result.plan.includes(study.guideFile));
  assert.ok((await readFile(study.guideFile, 'utf8')).length > 1000);
  assert.deepEqual(result.findings, []);
  assert.ok(result.guidance.designReview.criteria.every(item => item.score === null));
  assert.equal(await readFile(path.join(f.target, 'index.html'), 'utf8'), original);
});

test('composition guidance preserves accepted text tools and conventional shop layouts as legitimate counterexamples', async t => {
  for (const intent of ['An accepted text-first search tool without imagery', 'An accepted conventional product page with one photo']) {
    const brief = { intent, preserve: ['Existing composition', 'Familiar controls'] };
    const f = await fixture(t, { 'index.html': '<!doctype html><html lang="en"><head><title>Find a product</title></head><body><main><h1>Find a product</h1><label>Search <input type="search"></label><button type="button">Search</button></main></body></html>' });
    const result = await audit(f.target, { config: { designBrief: brief } });
    const guidance = improvementGuidance(result);
    assert.deepEqual(guidance.designReview.brief, brief);
    assert.equal(guidance.designReview.changeContract.scope, 'refine');
    assert.deepEqual(guidance.designReview.productComposition.requestedChanges, []);
    assert.equal(guidance.designReview.productComposition.status, 'not_assessed');
    assert.deepEqual(result.report.findings, []);
    assert.deepEqual(guidance.steps, []);
    assert.ok(guidance.designReview.productComposition.outcomes.every(item => item.status === 'not_assessed'));
  }
});

test('accepted-example guidance stays contextual for text tools, comparison layouts and expressive brands', async t => {
  const examples = [
    { intent: 'A direct text research tool', preserve: ['Text-first result', 'Visible search controls'], css: 'main{max-width:70ch}button{border-radius:10px}' },
    { intent: 'Compare instrument hire costs', preserve: ['Equal comparison cards', 'Cost labels'], css: 'main{display:grid;grid-template-columns:repeat(3,1fr)}button{border-radius:12px}' },
    { intent: 'The approved print campaign', preserve: ['Expressive masthead', 'Pink and lime identity'], referenceUse: 'style', css: 'h1{font-family:Georgia,serif}main{background:#c9ef35;color:#111}button{background:#ff2e93}' }
  ];
  for (const { css, ...designBrief } of examples) {
    const source = '<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>Product</title><link rel="stylesheet" href="style.css"></head><body><main><h1>Product</h1><p>Choose the result you need.</p><button>View result</button></main></body></html>';
    const f = await fixture(t, { 'index.html': source, 'style.css': css });
    const result = await audit(f.target, { config: { designBrief } });
    const design = improvementGuidance(result).designReview;
    assert.deepEqual(design.brief, designBrief);
    assert.deepEqual(result.report.findings, []);
    assert.deepEqual(improvementGuidance(result).steps, []);
    assert.equal(design.qualityWorkflow.status, 'not_assessed');
    assert.ok(design.qualityWorkflow.checks.some(item => item.id === 'accepted_execution_transfer'));
    assert.ok(design.criteria.every(item => item.status === 'not_assessed' && item.score === null));
    assert.deepEqual(result.report.reviewerAssessments, []);
    const transfer = design.acceptedExecutionTransfer;
    assert.ok(transfer.acceptedExamples.some(example => example.id === 'wayline' && example.acceptanceScope === 'overall_direction'));
    assert.equal(transfer.status, 'not_assessed');
    assert.deepEqual(transfer.evidence, []);
    assert.ok(transfer.outcomes.every(item => item.status === 'not_assessed' && item.evidence.length === 0));
    assert.equal(await readFile(path.join(f.target, 'index.html'), 'utf8'), source);
    assert.equal(await readFile(path.join(f.target, 'style.css'), 'utf8'), css);
    const guide = await readFile(design.qualityWorkflow.acceptedExampleGuideFile, 'utf8');
    assert.ok(guide.includes('not a blind, isolated or'));
    assert.ok(guide.includes('Counterexamples that must survive'));
    assert.ok(!guide.includes('/Users/'));
  }
});

test('accepted case history does not populate a new artifact acceptance, mutate source or enter a code-only plan', async t => {
  const source = '<!doctype html><html lang="en"><head><title>Report library</title></head><body><main><h1>Reports</h1><label>Find a report <input type="search"></label><button type="button">Search</button></main></body></html>';
  const brief = { intent: 'The accepted plain report search', preserve: ['Text-first results', 'Search action', 'Existing composition'] };
  const f = await fixture(t, { 'index.html': source, '.sloppyai.json': JSON.stringify({ designBrief: brief }) });
  const { stdout } = await exec(process.execPath, ['skills/sloppyai/scripts/sloppyai.mjs', 'plan', f.target, '--json', '--no-save']);
  const planned = JSON.parse(stdout);
  const transfer = planned.guidance.designReview.acceptedExecutionTransfer;
  assert.ok(transfer.acceptedExamples.some(example => example.id === 'wayline'));
  assert.equal(transfer.outcomes.find(item => item.step === 'new_product_acceptance').status, 'not_assessed');
  assert.ok(planned.plan.includes(transfer.instruction));
  assert.deepEqual(planned.guidance.designReview.brief, brief);
  assert.deepEqual(planned.findings, []);
  assert.deepEqual(planned.guidance.steps, []);
  assert.ok(planned.guidance.designReview.criteria.every(item => item.score === null));
  assert.equal(await readFile(path.join(f.target, 'index.html'), 'utf8'), source);
  const engineering = await audit(f.target, { config: { domains: ['engineering'] } });
  assert.equal(improvementGuidance(engineering).designReview, undefined);
  assert.deepEqual(engineering.report.reviewerAssessments, []);
});

test('a clean source scan leaves visual taste unassessed and preserves the supplied direction', async t => {
  const f = await fixture(t, { 'index.html': '<main><h1>Studio journal</h1><p>Notes from the workshop</p></main>' });
  const brief = { audience: 'Working designers', intent: 'Warm editorial identity', character: ['Tactile', 'Quiet'], preserve: ['Expressive serif', 'Warm paper'], avoid: ['A generic monochrome replacement'], references: ['The existing printed journal'] };
  const result = await audit(f.target, { config: { designBrief: brief } });
  assert.equal(result.report.findings.length, 0);
  const guidance = improvementGuidance(result);
  assert.deepEqual(guidance.designReview.brief, brief);
  assert.equal(guidance.designReview.changeContract.scope, 'refine');
  assert.equal(guidance.designReview.changeContract.explicit, false);
  assert.equal(guidance.designReview.changeContract.preferredDirection, null);
  assert.equal(guidance.designReview.changeContract.status, 'not_assessed');
  assert.deepEqual(guidance.designReview.changeContract.preserve, brief.preserve);
  assert.equal(guidance.designReview.referencePolicy.use, 'quality');
  assert.equal(guidance.designReview.referencePolicy.explicit, false);
  assert.deepEqual(guidance.designReview.referencePolicy.references, brief.references);
  assert.equal(guidance.designReview.qualityWorkflow.status, 'not_assessed');
  assert.deepEqual(guidance.designReview.qualityWorkflow.evidence, []);
  assert.ok((await readFile(guidance.designReview.qualityWorkflow.guideFile, 'utf8')).length > 1000);
  assert.ok((await readFile(guidance.designReview.qualityWorkflow.decisionGuideFile, 'utf8')).length > 1000);
  assert.ok((await readFile(guidance.designReview.qualityWorkflow.identityGuideFile, 'utf8')).length > 1000);
  assert.ok(guidance.designReview.qualityWorkflow.checks.some(item => item.id === 'positive_identity'));
  assert.equal(guidance.designReview.criteria.length, 8);
  for (const item of guidance.designReview.criteria) {
    assert.equal(item.status, 'not_assessed');
    assert.equal(item.score, null);
    assert.deepEqual(item.evidence, []);
    assert.equal(result.catalog.byId.get(item.ruleId).automation, 'none');
    assert.ok(item.verification.length >= 3);
  }
  assert.ok((await readFile(guidance.designReview.guideFile, 'utf8')).length > 1000);
  assert.deepEqual(result.report.reviewerAssessments, []);
  assert.deepEqual(guidance.steps, []);
});

test('changing the design brief invalidates a previous reviewer binding', async t => {
  const f = await fixture(t, { 'index.html': '<h1>Studio journal</h1>' });
  const first = await audit(f.target, { config: { designBrief: { intent: 'Warm editorial' } } });
  const review = { inputDigest: first.report.inputDigest, reviewer: { name: 'Visual reviewer', kind: 'agent' }, assessments: [], findings: [] };
  await assert.rejects(audit(f.target, { config: { designBrief: { intent: 'Precise technical' } }, review }), error => error.code === 'STALE_REVIEW');
  for (const change of [
    { changeScope: 'redesign' },
    { preferredDirection: 'The earlier warm landing page' },
    { requestedChanges: ['Round the existing buttons'] }
  ]) {
    await assert.rejects(audit(f.target, { config: { designBrief: { intent: 'Warm editorial', ...change } }, review }), error => error.code === 'STALE_REVIEW');
  }
});

test('familiar visual choices and an approved identity never become automatic style violations', async t => {
  const f = await fixture(t, {
    'index.html': '<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width, initial-scale=1"><title>Garden journal</title><link rel="stylesheet" href="style.css"></head><body><p class="overline">Plant care</p><h1>The garden journal</h1><a href="#article">Read the article <span aria-hidden="true">→</span></a><article id="article"><h2>Watering in winter</h2><p>Check the soil before watering.</p></article></body></html>',
    'style.css': 'body{background:#f8f6ef;color:#263b2d;font-family:Georgia,serif}.overline{text-transform:uppercase}a{border-radius:24px}'
  });
  const designBrief = { intent: 'The established garden publication', preserve: ['Approved serif', 'Green and warm paper', 'Useful article category'], referenceUse: 'style' };
  const result = await audit(f.target, { config: { designBrief } });
  assert.equal(result.report.findings.length, 0);
  const review = improvementGuidance(result).designReview;
  assert.deepEqual(review.brief, designBrief);
  assert.equal(review.referencePolicy.use, 'style');
  assert.equal(review.qualityWorkflow.status, 'not_assessed');
  assert.deepEqual(review.qualityWorkflow.evidence, []);
  assert.ok(review.qualityWorkflow.checks.some(item => item.id === 'identity_acceptance'));
  assert.ok(review.qualityWorkflow.checks.some(item => item.id === 'decoration_purpose'));
  assert.ok(review.qualityWorkflow.checks.some(item => item.id === 'different_assumption'));
  assert.ok(review.criteria.every(item => item.status === 'not_assessed' && item.score === null));
  assert.deepEqual(result.report.reviewerAssessments, []);
});

test('nonvisual scope does not receive taste prompts and malformed briefs are rejected', async t => {
  const f = await fixture(t, { 'copy.txt': 'Export a report for your accountant.' });
  const result = await audit(f.target, { config: { domains: ['copy'] } });
  assert.equal('designReview' in improvementGuidance(result), false);
  for (const designBrief of [{ intent: 12 }, { character: ['Calm', 'Calm'] }, { command: ['delete'] }, { avoid: [''] }, { referenceUse: 'copy' }, { changeScope: 'simplify' }, { preferredDirection: 4 }, { requestedChanges: 'Rewrite everything' }, { requestedChanges: [''] }, { requestedChanges: ['Round buttons', 'Round buttons'] }]) {
    await assert.rejects(audit(f.target, { config: { designBrief } }));
  }
});

test('explicit style references remain supported and changing their role invalidates a review', async t => {
  const f = await fixture(t, { 'index.html': '<h1>A shared studio</h1>' });
  const brief = { intent: 'Use the accepted visual system', references: ['The parent company website'], referenceUse: 'style' };
  const styled = await audit(f.target, { config: { designBrief: brief } });
  const policy = improvementGuidance(styled).designReview.referencePolicy;
  assert.equal(policy.use, 'style');
  assert.equal(policy.explicit, true);
  assert.deepEqual(policy.references, brief.references);
  assert.deepEqual(improvementGuidance(styled).designReview.brief, brief);
  const review = { inputDigest: styled.report.inputDigest, reviewer: { name: 'Visual reviewer', kind: 'agent' }, assessments: [], findings: [] };
  await assert.rejects(audit(f.target, { config: { designBrief: { ...brief, referenceUse: 'quality' } }, review }), error => error.code === 'STALE_REVIEW');
  const quality = await audit(f.target, { config: { designBrief: { ...brief, referenceUse: 'quality' } } });
  assert.equal(improvementGuidance(quality).designReview.referencePolicy.use, 'quality');
  assert.equal(improvementGuidance(quality).designReview.qualityWorkflow.status, 'not_assessed');
  assert.equal(quality.report.reviewerAssessments.length, 0);
});

test('visual checklist filters resolve real catalogue rules without manufacturing outcomes', async () => {
  const matrix = await releaseChecklist({ domain: 'design', query: 'colour' });
  const palette = matrix.items.find(item => item.ruleIds.includes('D24'));
  assert.ok(palette);
  assert.equal(palette.status, 'not_assessed');
  assert.deepEqual(palette.evidence, []);
  assert.ok(palette.verification.length >= 3);
  assert.equal('ratings' in matrix, false);
});

test('identity reset guidance reaches plans without treating a familiar page model as a violation', async t => {
  const f = await fixture(t, {
    'index.html': '<!doctype html><html lang="en"><head><title>Instrument hire</title></head><body><main><section class="intro"><h1>Borrow an instrument</h1><p>Choose a rental length and compare the costs.</p></section><section><h2>Instruments</h2><button>Choose keyboard</button></section></main></body></html>',
    'style.css': '.intro{display:grid;grid-template-columns:1fr 1fr;color:#222;background:#fff}button{border-radius:6px}'
  });
  const accepted = { intent: 'The accepted instrument shop system', preserve: ['Two-column introduction', 'Existing type and button family'] };
  const result = await audit(f.target, { config: { designBrief: accepted } });
  assert.equal(result.report.findings.length, 0);
  const review = improvementGuidance(result).designReview;
  assert.deepEqual(review.brief, accepted);
  assert.equal(review.qualityWorkflow.status, 'not_assessed');
  assert.deepEqual(review.qualityWorkflow.evidence, []);
  const resetPath = review.qualityWorkflow.identityResetGuideFile;
  assert.ok((await readFile(resetPath, 'utf8')).length > 1000);
  assert.ok(!resetPath.includes('/src/'));
  for (const id of ['composition_baseline', 'alternative_independence', 'type_and_control_language', 'proportion_and_familiarity', 'rejected_bundle_recheck']) {
    assert.ok(review.qualityWorkflow.checks.some(item => item.id === id));
  }
  assert.ok(review.criteria.every(item => item.status === 'not_assessed' && item.score === null));
  assert.deepEqual(result.report.reviewerAssessments, []);
  assert.deepEqual(improvementGuidance(result).steps, []);
});

test('fit calibration preserves an explicitly accepted expressive masthead without style penalties', async t => {
  const f = await fixture(t, {
    'index.html': '<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>Studio editions</title><link rel="stylesheet" href="style.css"></head><body><main><h1>Studio editions</h1><p>Prints from the workshop</p><button>Choose an edition</button></main></body></html>',
    'style.css': 'h1{font-family:Impact,sans-serif;font-size:12vw;text-transform:uppercase}button{font-family:inherit;border-radius:0}'
  });
  const designBrief = { intent: 'The approved print campaign', referenceUse: 'style', preserve: ['Large condensed masthead', 'Expressive square controls'] };
  const result = await audit(f.target, { config: { designBrief } });
  const design = improvementGuidance(result).designReview;
  assert.deepEqual(design.brief, designBrief);
  assert.equal(design.referencePolicy.use, 'style');
  assert.ok(design.qualityWorkflow.checks.some(item => item.id === 'proportion_and_familiarity'));
  assert.equal(design.qualityWorkflow.status, 'not_assessed');
  assert.deepEqual(design.qualityWorkflow.evidence, []);
  assert.deepEqual(result.report.findings, []);
  assert.deepEqual(improvementGuidance(result).steps, []);
  assert.ok(design.criteria.every(item => item.score === null));
});

test('a landing brief receives visitor-decision guidance without an automatic taste verdict', async t => {
  const f = await fixture(t, { 'index.html': '<!doctype html><html lang="en"><head><title>Instrument rentals</title><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><main><h1>Choose an instrument</h1><button type="button">Choose keyboard</button></main></body></html>' });
  const brief = { intent: 'A music product landing page with a useful rental demonstration' };
  const result = await audit(f.target, { config: { designBrief: brief } });
  const guidance = improvementGuidance(result);
  const workflow = guidance.designReview.qualityWorkflow;
  assert.ok(workflow.checks.some(check => check.id === 'surface_purpose_and_story'));
  assert.ok((await readFile(workflow.landingPageGuideFile, 'utf8')).length > 1000);
  assert.ok(!workflow.landingPageGuideFile.includes('/src/'));
  assert.equal(workflow.status, 'not_assessed');
  assert.deepEqual(workflow.evidence, []);
  assert.deepEqual(result.report.reviewerAssessments, []);
  assert.ok(guidance.designReview.criteria.every(criterion => criterion.score === null));
});

test('landing guidance preserves an accepted plain direct-to-tool product without requiring a hero', async t => {
  const f = await fixture(t, { 'index.html': '<!doctype html><html lang="en"><head><title>Sound library</title><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><main><h1>Sounds</h1><label>Find a sound <input type="search"></label><button type="button">Play selected sound</button></main></body></html>' });
  const brief = { intent: 'The accepted direct-to-tool sound library', preserve: ['Plain operating screen', 'Search and immediate playback', 'No campaign hero'] };
  const result = await audit(f.target, { config: { designBrief: brief } });
  const guidance = improvementGuidance(result);
  assert.deepEqual(guidance.designReview.brief, brief);
  assert.deepEqual(result.report.findings, []);
  assert.deepEqual(guidance.steps, []);
  assert.equal(guidance.designReview.qualityWorkflow.status, 'not_assessed');
  assert.ok(guidance.designReview.criteria.every(criterion => criterion.score === null));
});

test('clean interface defaults preserve a useful help FAQ, real labels and accepted control geometry', async t => {
  const f = await fixture(t, {
    'index.html': '<!doctype html><html lang="en"><head><title>Rental help</title><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><main><h1>Rental help</h1><label>Rental length <select><option>3 days</option></select></label><section><h2>Frequently asked questions</h2><details><summary>Is the deposit part of the rental fee?</summary><p>The refundable deposit is shown separately.</p></details></section><button type="button">Review rental</button></main></body></html>',
    'style.css': 'body{font-family:Arial,sans-serif;line-height:1.5}button{border-radius:0}'
  });
  const brief = { intent: 'The accepted help centre', preserve: ['Useful FAQ', 'Real form labels and 3-day value', 'Existing square technical controls'] };
  const result = await audit(f.target, { config: { designBrief: brief } });
  const guidance = improvementGuidance(result);
  assert.deepEqual(guidance.designReview.brief, brief);
  assert.deepEqual(result.report.findings, []);
  assert.deepEqual(guidance.steps, []);
  assert.equal(guidance.designReview.qualityWorkflow.status, 'not_assessed');
  assert.ok(guidance.designReview.criteria.every(criterion => criterion.score === null));
  assert.ok((await readFile(guidance.designReview.qualityWorkflow.landingPageGuideFile, 'utf8')).length > 1000);
});

test('local cleanup preferences preserve the earlier product introduction and its character', async t => {
  const f = await fixture(t, {
    'index.html': '<!doctype html><html lang="en"><head><title>Studio rental</title><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><main><h1>Rent an instrument for your next session</h1><figure><img src="instrument.svg" width="600" height="400" alt="A compact keyboard"></figure><a href="#instruments">Explore instruments</a><section id="instruments"><h2>Instruments</h2><button type="button">Play preview</button></section></main></body></html>',
    'style.css': 'body{font-family:Arial,sans-serif;background:#fffdf8;color:#242522}figure{background:#f5a780;border-radius:12px}button{border-radius:12px}',
    'instrument.svg': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400"><rect x="30" y="60" width="540" height="280" rx="20" fill="#ece5d8"/></svg>'
  });
  const brief = { intent: 'Restore the preferred product introduction, then refine it', preserve: ['Existing composition', 'Warm imagery and coral product stage', 'Working sound preview'], avoid: ['Awkward text heights', 'Default FAQs and overlines', 'Replacing the landing page with a neutral catalogue'] };
  const result = await audit(f.target, { config: { designBrief: brief } });
  const guidance = improvementGuidance(result);
  assert.deepEqual(guidance.designReview.brief, brief);
  assert.deepEqual(result.report.findings, []);
  assert.deepEqual(guidance.steps, []);
  assert.equal(guidance.designReview.qualityWorkflow.status, 'not_assessed');
  assert.ok(guidance.designReview.criteria.every(criterion => criterion.score === null));
});

test('the portable plan carries focused changes and a preferred direction without modifying the artifact', async t => {
  const original = '<!doctype html><html lang="en"><head><title>Studio rental</title></head><body><main><h1>Explore the instruments</h1><button type="button">Play preview</button></main></body></html>';
  const designBrief = { intent: 'Refine the preferred landing page', changeScope: 'refine', preferredDirection: 'The warm landing before the collection redesign', requestedChanges: ['Comfortable heading line height', 'Round the existing buttons'], preserve: ['Coral product stage', 'Image-led introduction'], avoid: ['Replacing the landing with a neutral catalogue'] };
  const f = await fixture(t, { 'index.html': original, '.sloppyai.json': JSON.stringify({ designBrief }) });
  const { stdout } = await exec(process.execPath, ['skills/sloppyai/scripts/sloppyai.mjs', 'plan', f.target, '--json', '--no-save']);
  const result = JSON.parse(stdout);
  const contract = result.guidance.designReview.changeContract;
  assert.equal(contract.scope, 'refine');
  assert.equal(contract.explicit, true);
  assert.equal(contract.preferredDirection, designBrief.preferredDirection);
  assert.deepEqual(contract.requestedChanges, designBrief.requestedChanges);
  assert.deepEqual(contract.preserve, designBrief.preserve);
  assert.deepEqual(contract.avoid, designBrief.avoid);
  assert.equal(contract.status, 'not_assessed');
  assert.deepEqual(contract.evidence, []);
  assert.deepEqual(result.findings, []);
  assert.ok(result.plan.includes(designBrief.preferredDirection));
  assert.ok(designBrief.requestedChanges.every(change => result.plan.includes(change)));
  assert.equal(await readFile(path.join(f.target, 'index.html'), 'utf8'), original);
});

test('explicit redesign and restoration remain valid scopes without automatic visual approval', async t => {
  const f = await fixture(t, { 'index.html': '<h1>Studio editions</h1><button type="button">Choose an edition</button>' });
  for (const scope of ['redesign', 'restore']) {
    const brief = { changeScope: scope, preferredDirection: 'The approved expressive print campaign', preserve: ['Large masthead', 'Useful purchase flow'] };
    const result = await audit(f.target, { config: { designBrief: brief } });
    const design = improvementGuidance(result).designReview;
    assert.equal(design.changeContract.scope, scope);
    assert.equal(design.changeContract.explicit, true);
    assert.deepEqual(design.brief, brief);
    assert.deepEqual(result.report.findings, []);
    assert.deepEqual(design.changeContract.evidence, []);
    assert.equal(design.changeContract.status, 'not_assessed');
    assert.ok(design.criteria.every(criterion => criterion.score === null));
  }
});

test('the portable plan exposes unassessed visual criteria even when source findings are absent', async t => {
  const brief = { audience: 'Independent book designers', intent: 'A working desk for publishing projects' };
  const f = await fixture(t, { 'index.html': '<h1>Studio journal</h1>', '.sloppyai.json': JSON.stringify({ designBrief: brief }) });
  const { stdout } = await exec(process.execPath, ['skills/sloppyai/scripts/sloppyai.mjs', 'plan', f.target, '--json', '--no-save']);
  const result = JSON.parse(stdout);
  assert.equal(result.findings.length, 0);
  assert.equal(result.guidance.designReview.criteria.length, 8);
  assert.equal(result.guidance.designReview.referencePolicy.use, 'quality');
  assert.equal(result.guidance.designReview.qualityWorkflow.status, 'not_assessed');
  assert.ok((await readFile(result.guidance.designReview.qualityWorkflow.decisionGuideFile, 'utf8')).length > 1000);
  assert.ok((await readFile(result.guidance.designReview.qualityWorkflow.identityGuideFile, 'utf8')).length > 1000);
  assert.ok((await readFile(result.guidance.designReview.qualityWorkflow.identityResetGuideFile, 'utf8')).length > 1000);
  assert.ok(result.plan.includes(brief.audience));
  assert.ok(result.plan.includes(brief.intent));
  assert.ok(result.guidance.designReview.criteria.every(item => item.score === null && item.status === 'not_assessed'));
});


test('reference translation distinguishes an explicit style reconstruction from quality research without assessing either', async t => {
  const f = await fixture(t, { 'index.html': '<!doctype html><html lang="en"><head><title>Studio journal</title><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><main><h1>Studio journal</h1><p>Notes from the workshop</p><button type="button">Read the notes</button></main></body></html>' });
  for (const referenceUse of [undefined, 'quality', 'style']) {
    const designBrief = { references: ['https://www.framer.com/', 'https://linear.app/'], preserve: ['Useful search', 'Approved light identity'], ...(referenceUse ? { referenceUse } : {}) };
    const result = await audit(f.target, { config: { designBrief } });
    const translation = improvementGuidance(result).designReview.referenceTranslation;
    assert.equal(translation.mode, referenceUse === 'style' ? 'style_adaptation' : 'quality_benchmark');
    assert.equal(translation.primaryReference, designBrief.references[0]);
    assert.equal(translation.status, 'not_assessed');
    assert.deepEqual(translation.evidence, []);
    assert.deepEqual(translation.outcomes.map(item => item.step), ['reference_access', 'specification', 'adaptation', 'rendered_comparison', 'useful_behavior', 'user_acceptance']);
    assert.ok(translation.outcomes.every(item => item.status === 'not_assessed' && item.evidence.length === 0));
    assert.ok(translation.studyFields.includes('typography_metrics'));
    assert.ok(translation.studyFields.includes('transfer_map'));
    assert.deepEqual(translation.comparisonViews, ['desktop_top', 'phone_top', 'desktop_lower', 'phone_lower', 'affected_states']);
    const guide = await readFile(translation.guideFile, 'utf8');
    assert.ok(guide.includes('Counterexamples that must survive'));
    assert.ok(guide.includes('Functional checks passed;'));
    assert.ok(!guide.includes('/Users/'));
    assert.deepEqual(result.report.findings, []);
    assert.deepEqual(result.report.reviewerAssessments, []);
    assert.deepEqual(improvementGuidance(result).steps, []);
    assert.ok(improvementGuidance(result).designReview.criteria.every(item => item.score === null));
  }
  const plain = improvementGuidance(await audit(f.target)).designReview.referenceTranslation;
  assert.equal(plain.primaryReference, null);
  assert.equal(plain.status, 'not_assessed');
});


test('demonstration-fit guidance preserves code and terminal examples without automatic visual findings', async t => {
  const examples = [
    { intent: 'A website-design improvement landing page', content: '<pre><code>Review the source</code></pre>' },
    { intent: 'A source security reviewer', content: '<pre><code>target.textContent = note;</code></pre>' },
    { intent: 'The accepted terminal workflow', content: '<pre><code>review project --local</code></pre>' }
  ];
  for (const { intent, content } of examples) {
    const source = '<!doctype html><html lang="en"><head><title>Project review</title><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><main><h1>Review your project</h1>' + content + '</main></body></html>';
    const f = await fixture(t, { 'index.html': source });
    const result = await audit(f.target, { config: { designBrief: { intent, preserve: ['Useful source and terminal content'] } } });
    const design = improvementGuidance(result).designReview;
    const check = design.qualityWorkflow.checks.find(item => item.id === 'demonstration_fit');
    assert.ok(check.question.includes('primary benefit'));
    assert.ok(check.question.includes('source-code repair alone'));
    assert.ok(check.question.includes('security examples'));
    assert.deepEqual(result.report.findings, []);
    assert.deepEqual(result.report.reviewerAssessments, []);
    assert.ok(design.criteria.every(item => item.status === 'not_assessed' && item.score === null));
    assert.equal(design.referenceTranslation.outcomes.find(item => item.step === 'user_acceptance').status, 'not_assessed');
    assert.equal(await readFile(path.join(f.target, 'index.html'), 'utf8'), source);
  }
});
