import { parseArgs } from 'node:util';
import path from 'node:path';
import { open } from 'node:fs/promises';
import { audit, assertStableInputs } from './audit.mjs';
import { releaseChecklist, checklistMarkdown } from './release-checklist.mjs';
import { improvementGuidance } from './guidance.mjs';
import { attachRuntime, collectRuntime } from './runtime.mjs';
import { targetInfo } from './files.mjs';
import { saveReport, prepareOutput } from './state.mjs';
import { improveLoop, watchTarget } from './loop.mjs';
import { loadCatalog, selectCatalog } from './catalog.mjs';
import { undoTransaction } from './repair.mjs';
import { installSkill, uninstallSkill } from './install.mjs';
import { readJson, withLock, short, sanitize } from './util.mjs';
import { runChecks, attachChecks } from './commands.mjs';
import { markdownReport, htmlReport } from './report.mjs';
import { compareReports } from './ratings.mjs';
import { VERSION, SEVERITIES } from './assets.mjs';
import { SloppyAIError, fail } from './errors.mjs';
import { validate } from './schema.mjs';

const HELP = `sloppyai ${VERSION}
Bring an existing artifact → understand the findings → choose a concrete improvement → make the change → verify the result.

Usage: sloppyai <command> [target] [options]

  audit TARGET       Read UTF-8 source; save an evidence-bound report and ratings.
  review TARGET      Review source, rendered pages, authorized checks and logs.
  plan TARGET        Audit and print a concrete, prioritized improvement plan.
  verify TARGET      Re-audit; optionally run authorized checks and compare a baseline.
  loop TARGET        Check → narrow fix → recheck with bounded attempts and history.
  watch TARGET       Recheck changed inputs, within cycle and duration limits.
  init TARGET        Create a safe .sloppyai.json without overwriting an existing one.
  checklist          Print the unassessed design, security and journey checklist.
  catalog            Browse the complete rule, technique and glossary catalogue.
  history            Show issue and rating history from --out.
  undo TARGET        Restore --transaction if repaired files have no later changes.
  install            Copy the self-contained skill into a selected host or --dest.
  uninstall          Remove only an unchanged sloppyai-managed installation.

Options:
  --out DIRECTORY           Local report/state directory (default: TARGET/.sloppyai).
  --format summary|json|markdown|html  Output format (default: summary).
  --json                    Alias for --format json.
  --no-save                 Audit without writing reports (audit/plan/verify).
  --domains LIST            Comma-separated review domains.
  --config FILE             Explicit JSON configuration.
  --language TAG            Actual document language; enables the missing-lang fix.
  --review FILE             Import a current-digest human/agent review.
  --preview URL             HTTPS or local HTTP origin for the browser review.
  --baseline FILE           Compare verify output with an earlier report.
  --apply                   Authorize writes to the selected artifact in loop/watch.
  --allow-exec              Authorize configured commands and repair hooks (no sandbox).
  --include-check-output    Include redacted, bounded failure output; off by default.
  --max-rounds N            Repair rounds, 1–20 (default: 3).
  --target-score N          Target for assessed automated checks, 0–100 (default: 100).
  --max-duration-ms N       Loop duration bound (default: 300000).
  --interval-ms N           Watch polling interval (default: 1000).
  --max-cycles N            Watch changed-input cycles (default: 30).
  --duration-ms N           Total watch duration bound (default: 300000).
  --events                  Emit loop progress as NDJSON.
  --fail-on LEVEL           Confirmed-issue exit threshold; default medium, or none.
  --domain NAME --kind TYPE --query TEXT   Catalogue filters.
  --transaction ID          Undo transaction from the report history.
  --host codex|claude|cursor --scope user|project --project DIR
  --dest DIRECTORY          Explicit parent directory for skill installation.
  --help --version

No network calls, paid API calls, project execution or source changes occur during audit.
Reports are private local artifacts. A check score is not whole-product verification.
`;

function number(value, name) {
  if (value === undefined) return undefined;
  if (!/^\d+(?:\.\d+)?$/.test(value)) fail('INVALID_ARGUMENT', `${name} must be a non-negative number.`, 'Use the documented numeric bounds.');
  return Number(value);
}

function exitFor(report, threshold = 'medium') {
  if (report.loop?.stopReason === 'cancelled') return 130;
  if (report.loop?.stopReason === 'regression') return 1;
  if (report.checksExecution.some(item => ['failed', 'timed_out'].includes(item.status))) return 1;
  if (report.status === 'partial' || ['coverage_reduced', 'fixer_timeout', 'fixer_failed', 'operational_error', 'deadline'].includes(report.loop?.stopReason) || report.coverage.assessedFiles === 0 || report.coverage.capped || report.checksExecution.some(item => ['not_run', 'deadline', 'cancelled'].includes(item.status))) return 2;
  if (threshold === 'none') return 0;
  const limit = SEVERITIES.indexOf(threshold);
  if (limit < 0) fail('INVALID_THRESHOLD', 'Unknown issue threshold.', 'Use critical, high, medium, low, suggestion or none.');
  return report.findings.some(item => item.disposition === 'open' && item.kind === 'requirement' && item.confidence === 'supported' && item.origin !== 'review' && SEVERITIES.indexOf(item.severity) <= limit) ? 1 : 0;
}

function outputReport(report, values, output) {
  const format = values.json ? 'json' : values.format || 'summary';
  if (!['summary', 'json', 'markdown', 'html'].includes(format)) fail('INVALID_FORMAT', 'Unknown output format.', 'Use summary, json, markdown or html.');
  if (format === 'json') console.log(JSON.stringify(report, null, 2));
  else if (format === 'markdown') console.log(markdownReport(report, report.comparison));
  else if (format === 'html') console.log(htmlReport(report, report.comparison));
  else {
    console.log(`${short(report.target)}: ${report.status}; ${report.findings.length} finding(s), ${report.coverage.assessedFiles} file(s).`);
    for (const item of report.ratings.filter(item => item.score !== null)) console.log(`  ${item.domain}: ${item.score}/100 assessed-check score; ${item.confirmedIssues} confirmed, ${item.reviewPrompts} to review`);
    if (report.loop) console.log(`  Loop stopped: ${report.loop.stopReason}; ${report.loop.repairRounds} repair round(s).`);
    if (report.runtime) {
      console.log(`  Browser: ${report.runtime.visual.status}, ${report.runtime.visual.captures.filter(item => item.status === 'captured').length} capture(s). ${report.runtime.visual.reason}`);
      if (report.runtime.projectImages) console.log(`  Project UI captures: ${report.runtime.projectImages.filter(item => item.status === 'captured').length}/${report.runtime.projectImages.length}.`);
      console.log(`  Project checks: ${report.runtime.commands.filter(item => item.samples.length).length} executed. Logs: ${report.runtime.logs.filter(item => item.status === 'sampled').length} sampled.`);
    }
    if (output) console.log(`  Reports: ${output}`);
    console.log('  Partial static scope. Full behaviour, security and accessibility remain subject to applicable verification.');
  }
}

export async function main(args = process.argv.slice(2)) {
  let parsed;
  try {
    parsed = parseArgs({ args, allowPositionals: true, strict: true, options: {
      help: { type: 'boolean' }, version: { type: 'boolean' }, json: { type: 'boolean' },
      out: { type: 'string' }, format: { type: 'string' }, 'no-save': { type: 'boolean' },
      domains: { type: 'string' }, config: { type: 'string' }, language: { type: 'string' },
      review: { type: 'string' }, preview: { type: 'string' }, baseline: { type: 'string' }, apply: { type: 'boolean' },
      'allow-exec': { type: 'boolean' }, 'include-check-output': { type: 'boolean' },
      'max-rounds': { type: 'string' }, 'target-score': { type: 'string' }, 'max-duration-ms': { type: 'string' },
      'interval-ms': { type: 'string' }, 'max-cycles': { type: 'string' }, 'duration-ms': { type: 'string' },
      events: { type: 'boolean' }, 'fail-on': { type: 'string' }, domain: { type: 'string' }, kind: { type: 'string' }, query: { type: 'string' },
      transaction: { type: 'string' }, host: { type: 'string' }, scope: { type: 'string' }, project: { type: 'string' }, dest: { type: 'string' }
    } });
  } catch (error) { fail('INVALID_ARGUMENT', short(error.message), 'Run sloppyai --help.'); }
  const { values, positionals } = parsed;
  if (values.help || !positionals.length && !values.version) { console.log(HELP); return 0; }
  if (values.version) { console.log(VERSION); return 0; }
  const [command, target, ...extra] = positionals;
  if (extra.length) fail('INVALID_ARGUMENT', 'Too many positional arguments.', 'Run sloppyai --help.');
  if (values.events && (values.json || values.format)) fail('INVALID_ARGUMENT', 'NDJSON events cannot be combined with another output format.', 'Use --events alone for streaming output.');
  if (values.format && !['summary', 'json', 'markdown', 'html'].includes(values.format)) fail('INVALID_FORMAT', 'Unknown output format.', 'Use summary, json, markdown or html.');
  if (values['fail-on'] && ![...SEVERITIES, 'none'].includes(values['fail-on'])) fail('INVALID_THRESHOLD', 'Unknown issue threshold.', 'Use critical, high, medium, low, suggestion or none.');
  const options = {
    output: values.out ? path.resolve(values.out) : undefined,
    configFile: values.config, language: values.language,
    preview: values.preview,
    fullReview: command === 'review',
    domains: values.domains?.split(',').map(value => value.trim()), reviewFile: values.review,
    apply: Boolean(values.apply), allowExec: Boolean(values['allow-exec']), includeOutput: Boolean(values['include-check-output']),
    maxRounds: number(values['max-rounds'], '--max-rounds'), targetScore: number(values['target-score'], '--target-score'),
    maxDurationMs: number(values['max-duration-ms'], '--max-duration-ms'),
    intervalMs: number(values['interval-ms'], '--interval-ms'), maxCycles: number(values['max-cycles'], '--max-cycles'), durationMs: number(values['duration-ms'], '--duration-ms')
  };
  await validate('config', { ...(options.language ? { language: options.language } : {}), ...(options.domains ? { domains: options.domains } : {}) });
  const controller = new AbortController();
  const cancel = () => controller.abort();
  process.once('SIGINT', cancel);
  process.once('SIGTERM', cancel);
  options.signal = controller.signal;
  try {
    if (command === 'checklist') {
      if (target) fail('INVALID_ARGUMENT', 'Checklist does not inspect a target.', 'Use audit or review for artifact evidence.');
      if (values.apply || values['allow-exec'] || values.out) fail('INVALID_ARGUMENT', 'Checklist prints a template only.', 'Redirect stdout deliberately if you want to save the unassessed template.');
      if (values.format === 'html') fail('INVALID_FORMAT', 'Checklist supports JSON or Markdown.', 'Use --json or --format markdown.');
      const checklist = await releaseChecklist({ domain: values.domain, query: values.query });
      console.log(values.json || values.format === 'json' ? JSON.stringify(checklist, null, 2) : checklistMarkdown(checklist));
      return 0;
    }
    if (command === 'catalog') {
      const catalog = await loadCatalog();
      const entries = selectCatalog(catalog, { domain: values.domain, kind: values.kind, query: values.query });
      if (values.json || values.format === 'json') console.log(JSON.stringify(entries, null, 2));
      else for (const entry of entries) console.log(`${entry.id} [${entry.kind}; ${entry.domain}] ${entry.title}\n  ${entry.description}\n  ${entry.guidance}`);
      return 0;
    }
    if (command === 'install' || command === 'uninstall') {
      const result = await (command === 'install' ? installSkill : uninstallSkill)({ host: values.host, scope: values.scope, project: values.project, destination: values.dest });
      console.log(JSON.stringify(result, null, 2)); return 0;
    }
    if (command === 'history') {
      if (!options.output) fail('OUTPUT_REQUIRED', 'History requires --out.', 'Select an existing report directory.');
      console.log(JSON.stringify(sanitize(await readJson(path.join(options.output, 'history.json'), 20_000_000)), null, 2)); return 0;
    }
    if (!['audit', 'review', 'plan', 'verify', 'loop', 'watch', 'init', 'undo'].includes(command)) fail('UNKNOWN_COMMAND', 'Unknown command: ' + short(command), 'Run sloppyai --help.');
    if (!target) fail('TARGET_REQUIRED', 'This command requires a target.', 'Select an existing artifact file or directory.');
    const info = await targetInfo(target);
    if (!options.output) options.output = path.join(info.root, '.sloppyai');
    if (command === 'init') {
      const destination = path.join(info.root, '.sloppyai.json');
      let handle;
      try { handle = await open(destination, 'wx', 0o600); }
      catch (error) { if (error.code === 'EEXIST') fail('CONFIG_EXISTS', 'Configuration already exists.', 'Edit the existing .sloppyai.json; it was not overwritten.'); throw error; }
      try { await handle.writeFile(JSON.stringify({ ...(values.language ? { language: values.language } : {}), preserve: [], checks: [], loop: { maxRounds: 3, targetScore: 100, stallRounds: 2, maxDurationMs: 300000 } }, null, 2) + '\n'); }
      finally { await handle.close(); }
      console.log('Created ' + destination); return 0;
    }
    if (command === 'undo') {
      if (!values.transaction) fail('TRANSACTION_REQUIRED', 'Undo requires --transaction.', 'Use an applied transaction identifier from the loop history.');
      const output = await prepareOutput(options.output);
      console.log(JSON.stringify(await withLock(output, () => undoTransaction(info, output, values.transaction)), null, 2)); return 0;
    }
    if (['review', 'loop', 'watch'].includes(command)) {
      if (values['no-save'] || values.review) fail('INVALID_ARGUMENT', 'Review, loop and watch require durable state and fresh evidence after edits.', 'Omit --no-save and --review. Import a source review separately with audit.');
      options.onProgress = event => {
        if (values.events) console.log(JSON.stringify(event));
        else if (!values.json && values.format !== 'json') console.error(event.type === 'assessment' ? `Round ${event.round}: ${event.report.findings.length} finding(s); ${event.report.status}` : event.type === 'repair' ? `Applied ${event.transaction.changes.length} narrow file repair(s).` : event.type === 'stopped' ? `Stopped: ${event.summary.stopReason}` : `Repair hook round ${event.round} completed.`);
      };
      const result = await (command === 'watch' ? watchTarget : improveLoop)(target, options);
      if (command === 'watch' && values.events) console.log(JSON.stringify({ type: 'watch_stopped', stopReason: result.stopReason, cycles: result.cycles, elapsedMs: result.elapsedMs }));
      if (result.report && !values.events) outputReport(result.report, values, result.output);
      if (command === 'watch' && !values.events && !values.json) console.error(`Watch stopped: ${result.stopReason}; ${result.cycles} changed-input cycle(s).`);
      return result.stopReason === 'cancelled' ? 130 : result.report ? exitFor(result.report, values['fail-on']) : 2;
    }
    const result = await audit(target, options);
    if (command === 'verify') {
      const startedAt = Date.now();
      const deadline = startedAt + result.config.loop.maxDurationMs;
      const executions = await runChecks(result.config.checks, { cwd: info.root, allowExec: options.allowExec, signal: options.signal, deadline, includeOutput: options.includeOutput });
      if (executions.some(item => item.attempts.length)) await assertStableInputs(result, { output: options.output, signal: options.signal });
      attachChecks(result.report, executions, result.config.domains);
      const runtime = await collectRuntime(result, executions, { ...options, deadline, startedAt, noSave: values['no-save'] });
      if (runtime?.visual.captures.length) await assertStableInputs(result, { output: options.output, signal: options.signal });
      attachRuntime(result.report, runtime);
    }
    const baseline = values.baseline ? await validate('report', await readJson(values.baseline, 20_000_000)) : null;
    if (baseline) result.report.comparison = compareReports(baseline, result.report);
    let saved;
    if (!values['no-save']) saved = await saveReport(options.output, result.report, { ...(baseline ? { baseline } : {}) });
    if (command === 'plan') {
      const actionable = result.report.findings.filter(item => item.disposition === 'open');
      const guidance = improvementGuidance(result);
      const byId = new Map(actionable.map(item => [item.id, item]));
      const plan = ['# Improvement plan', '', `Target: ${short(result.report.target)}. Input digest: ${result.report.inputDigest}.`, '', 'Preserve required features, useful statuses, actual costs, navigation, accessibility and accepted style.', '',
        ...guidance.steps.flatMap((step, i) => {
          const item = byId.get(step.findingId);
          return [`## ${i + 1}. ${short(item.title)} (${step.ruleId})`, '',
            `Source ${short(item.location.path)}:${item.location.line}. ${step.method === 'built_in' ? 'Available through loop --apply.' : 'Review the context before changing source.'}`, '',
            `Evidence (${item.confidence}): ${short(item.evidence, 1000)}`, '',
            `Change: ${short(item.recommendation, 1000)}`, '',
            ...step.verification.map(verification => short(verification, 1000)), ''];
        }),
        ...(actionable.length ? [] : ['Static source checks returned zero findings. Use the relevant checklist rows to assess other evidence.']), '',
        ...(guidance.designReview ? [
          '## Visual quality review', '',
          guidance.designReview.assurance, '',
          `Reference use: ${guidance.designReview.referencePolicy.use}${guidance.designReview.referencePolicy.explicit ? ' (configured)' : ' (default)'}.`,
          guidance.designReview.referencePolicy.instruction, '',
          `Reference translation: ${guidance.designReview.referenceTranslation.mode}.`,
          ...(guidance.designReview.referenceTranslation.primaryReference ? [`Primary reference: ${short(guidance.designReview.referenceTranslation.primaryReference, 1000)}`] : []),
          guidance.designReview.referenceTranslation.instruction,
          `Study fields: ${guidance.designReview.referenceTranslation.studyFields.join(', ')}.`,
          `Comparison views: ${guidance.designReview.referenceTranslation.comparisonViews.join(', ')}.`,
          guidance.designReview.referenceTranslation.assurance,
          `Reference reconstruction guide: ${guidance.designReview.referenceTranslation.guideFile}`, '',
          guidance.designReview.productComposition.instruction,
          `Composition study fields: ${guidance.designReview.productComposition.studyFields.join(', ')}.`,
          `Composition comparison views: ${guidance.designReview.productComposition.comparisonViews.join(', ')}.`,
          `Delivery viewports: ${guidance.designReview.productComposition.deliveryViewports.map(view => `${view.name} ${view.width}x${view.height}`).join(', ')}.`,
          guidance.designReview.productComposition.assurance,
          `Product composition guide: ${guidance.designReview.productComposition.guideFile}`, '',
          'Accepted-example transfer: Not assessed.',
          guidance.designReview.acceptedExecutionTransfer.instruction,
          `Transfer study fields: ${guidance.designReview.acceptedExecutionTransfer.studyFields.join(', ')}.`,
          guidance.designReview.acceptedExecutionTransfer.assurance, '',
          ...(guidance.designReview.brief.audience ? [`Audience: ${short(guidance.designReview.brief.audience, 1000)}`] : []),
          ...(guidance.designReview.brief.intent ? [`Product direction: ${short(guidance.designReview.brief.intent, 1000)}`] : []),
          `Change scope: ${guidance.designReview.changeContract.scope}${guidance.designReview.changeContract.explicit ? ' (configured)' : ' (starting default)'}.`,
          ...(guidance.designReview.changeContract.preferredDirection ? [`Preferred direction: ${short(guidance.designReview.changeContract.preferredDirection, 1000)}`] : []),
          ...guidance.designReview.changeContract.requestedChanges.map(change => `Requested change: ${short(change, 500)}`),
          guidance.designReview.changeContract.instruction,
          guidance.designReview.changeContract.assurance,
          ...guidance.designReview.changeContract.verification.map(check => `- ${check}`),
          '', 'Host visual review work (not assessed):',
          ...guidance.designReview.qualityWorkflow.checks.map(item => `- ${item.question}`), '',
          ...guidance.designReview.criteria.map(item => `- ${item.title} (${item.ruleId}): Not assessed.`), '',
          `Visual review guide: ${guidance.designReview.guideFile}`, '',
          `Quality benchmark guide: ${guidance.designReview.qualityWorkflow.guideFile}`, '',
          `Accepted refinement guide: ${guidance.designReview.qualityWorkflow.acceptedExampleGuideFile}`, ''
        ] : []),
        `Checklist: ${guidance.checklistFile}`, `Repair guide: ${guidance.repairGuideFile}`, ''].join('\n');
      console.log(values.json ? JSON.stringify({ inputDigest: result.report.inputDigest, findings: actionable, plan, guidance }, null, 2) : plan);
    } else outputReport(saved?.report || result.report, values, saved?.output);
    return exitFor(result.report, values['fail-on']);
  } finally {
    process.removeListener('SIGINT', cancel);
    process.removeListener('SIGTERM', cancel);
  }
}

main().then(code => { process.exitCode = code; }).catch(error => {
  const known = error instanceof SloppyAIError;
  const detail = known ? error.toJSON() : { code: 'OPERATION_FAILED', message: short(error.message), fix: 'Inspect file permissions and the selected inputs. Existing reports and backups are retained.' };
  console.error(JSON.stringify(sanitize(detail), null, 2));
  process.exitCode = error.code === 'CANCELLED' ? 130 : 2;
});
