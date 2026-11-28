# sloppy.ai

Remove AI slop, improve design and writing, and fix bugs and security issues in
websites and apps built with AI.

Work on the project you already have. Use your coding agent to make interfaces
easier to use, replace vague copy, and repair supported code issues while keeping
useful features and deliberate style choices.

- **[Getting started](blog/how-to-use-sloppyai.md):** installation, copyable prompts and a worked example.
- [AI use and the EU AI Act](skills/sloppyai/references/eu-ai-act.md)
- [Product and release review checklist](skills/sloppyai/references/release-review.md)
- [Taste, colour and visual quality](skills/sloppyai/references/visual-quality.md)
- [Research-informed design decisions](skills/sloppyai/references/design-decisions.md): refine type, controls and copy within the preferred direction, and reconsider rejected choices without style blacklists.
- [Real product studies and identity](skills/sloppyai/references/product-identity.md): build positive character from a product's own content and practice, beyond removing decoration.
- [Product landing pages](skills/sloppyai/references/landing-pages.md): build a visual system beyond a headline and product image, with familiar UI and useful content instead of default marketing filler.
- [Product-specific composition](skills/sloppyai/references/product-composition.md): turn product facts into content roles, reading order and useful states when a polished introduction still feels generic; keep accepted plain pages valid.
- [Learn from accepted refinements](skills/sloppyai/references/accepted-refinement.md): use SHORT STAY and WAYLINE to connect product evidence, visitor decisions and useful actions while keeping the next product's own identity.
- [Research and adapt a real website](skills/sloppyai/references/reference-reconstruction.md): dated major-brand studies and a concrete reconstruction workflow for explicitly requested style matches, with a separate quality-only path.
- [Repair a rejected visual system](skills/sloppyai/references/identity-reset.md): compare reading experiences, typography and controls when a redesign still feels like the same layout.
- **[About sloppy.ai](ABOUT.md):** what it helps with and why it exists.
- **[Blog](blog/README.md):** practical guides for improving your work.
- **[Marketing copy](marketing/README.md):** website copy, product facts and announcements.
- **[Operational UI before/after](docs/operational-ui-case-study.md):** remove duplicated chrome without losing useful information.

sloppy.ai includes a portable Agent Skill, a local CLI, a reference catalogue,
issue history and bounded check → repair → recheck loops.

## Start here

Requires Node.js 22.13 or later. Clone the source and build the portable helpers:

```sh
git clone https://github.com/JonathanStecher/sloppyai.git
cd sloppyai
npm ci --ignore-scripts
npm run check
node skills/sloppyai/scripts/sloppyai.mjs --help
```

Install the skill for your chosen host, or copy the complete
`skills/sloppyai` folder to a supported skill location:

```sh
node skills/sloppyai/scripts/sloppyai.mjs install --dest "$HOME/.agents/skills"
node skills/sloppyai/scripts/sloppyai.mjs install --host claude
node skills/sloppyai/scripts/sloppyai.mjs install --host cursor
```

Choose one host command. The installer changes only the sloppyai skill folder;
it does not edit project instructions, register hooks or change model settings.
Use `--scope project --project /path/to/project` for a project installation or
`--dest /path/to/skills` for an explicit skill-parent directory. The copied skill
includes its CLI, library, references, schemas, catalogue and bundled licences.

The Codex example uses its documented user skill directory. See
[compatibility](docs/compatibility.md) for the older host-default location and
[the usage article](blog/how-to-use-sloppyai.md) for the full workflow.

Then ask your agent:

> Use sloppyai to audit this artifact, fix concrete issues while preserving its useful features, and verify the result. Keep ratings and remaining concerns visible after each round.

Host syntax differs: Codex can use `$sloppyai`; Claude Code can use
`/sloppyai`. The core workflow also works through an agent that reads SKILL.md.

## Audit an artifact

Use the full review for product work. It inventories UTF-8 source, captures
desktop and mobile browser evidence for UI targets, runs authorized project
checks and summarizes browser, command and configured file logs.

```sh
node skills/sloppyai/scripts/sloppyai.mjs review /path/to/artifact --allow-exec
```

Add `--apply` to recheck after supported repairs. For framework applications,
start the preview and pass its origin with `--preview http://127.0.0.1:3000`.
Standalone HTML can be rendered locally. See the
[rendered review guide](docs/rendered-review.md) for routes, browser setup,
backend tests and reports.

Use a source audit for a read-only scan.

```sh
node skills/sloppyai/scripts/sloppyai.mjs audit /path/to/artifact
node skills/sloppyai/scripts/sloppyai.mjs plan /path/to/artifact --no-save
node skills/sloppyai/scripts/sloppyai.mjs catalog --domain accessibility
```

Reports are written locally to `.sloppyai` beneath the selected directory, or
beside a selected file. `--out` selects another directory; `--no-save` produces
stdout-only audit/plan/verify output. Formats include JSON, Markdown and HTML.

## Release checklist

Print all 196 review prompts: the 188 original design, usability, security and
public-release prompts plus eight visual-quality areas, with catalogue mappings
and verification steps:

```sh
node skills/sloppyai/scripts/sloppyai.mjs checklist --json
node skills/sloppyai/scripts/sloppyai.mjs checklist --domain security
node skills/sloppyai/scripts/sloppyai.mjs checklist --query "two devices"
```

This command prints an unassessed template. It does not inspect a target, execute
project commands or turn absent evidence into a passing result. The 19 adverse
journeys cover offline uploads, duplicate signup, password whitespace, RTL, text
zoom, permissions, checkout navigation, deletion and concurrent devices.

### Review taste and appearance

Use references as a quality bar by default. “As good as” calls for comparable care
in the product's own direction; an explicit `designBrief.referenceUse: "style"`
can record a requested visual match. The [quality-benchmark guide](skills/sloppyai/references/quality-benchmarks.md)
connects reference criteria to art direction, whole-page critique and rendered
verification. It does not generate an automatic taste verdict.

The agent reviews palette relationships, typography, composition, imagery,
surfaces, component coherence, visual states and product character against the
project's actual brief. These eight areas stay unassessed until rendered evidence
is reviewed. A clean source scan does not establish good taste.
Match the main demonstration to the promised benefit: website-design improvement
needs rendered output, while code, terminal and text examples remain useful for
their corresponding outcomes.

Use `visual.viewports` to include a known browser-panel or delivery size alongside
wide and phone views. See [rendered review](docs/rendered-review.md) for bounded
custom dimensions and the limits of that evidence.

An optional brief in `.sloppyai.json` preserves the intended direction:

```json
{
  "designBrief": {
    "audience": "Working designers",
    "intent": "A warm editorial journal",
    "changeScope": "refine",
    "preferredDirection": "The existing warm journal introduction",
    "requestedChanges": ["Improve long-title wrapping", "Clarify the export action"],
    "character": ["Tactile", "Quiet"],
    "preserve": ["Expressive serif", "Warm paper", "Visible action accent"],
    "avoid": ["Replacing the identity with a generic neutral interface"]
  }
}
```

`plan TARGET --json --no-save` includes the brief and eight unassessed criteria.
Reviewer and fixer hooks receive the same catalogue-backed guidance. Changing the
brief invalidates stale review bindings. See the [visual-quality guide](skills/sloppyai/references/visual-quality.md)
for the evidence and comparison method.

Plans and both hooks also receive a visual change contract. Its starting scope is
`refine`; an explicit `redesign` or `restore` records broader work. The preferred
direction and requested changes keep local cleanup tied to the intended page.
Functional checks and attributed visual judgments remain separate. See
[change scope](skills/sloppyai/references/design-decisions.md#scope-the-next-visual-change)
and the [hook contract](docs/hooks.md) for the behavior and limits.

## Continuous improvement

```sh
node skills/sloppyai/scripts/sloppyai.mjs init /path/to/artifact --language en
node skills/sloppyai/scripts/sloppyai.mjs loop /path/to/artifact --apply
node skills/sloppyai/scripts/sloppyai.mjs watch /path/to/artifact --max-cycles 10 --duration-ms 300000
```

Configure the artifact's actual language. Each loop records a baseline, makes an
authorized repair, runs another assessment, compares ratings and keeps the issue
history. It stops when the assessed targets are met, a regression appears, progress
stalls, a bound is exhausted, or the user cancels. Watch rechecks changed inputs
and has separate total-duration and changed-input-cycle limits. It installs no daemon.

Default loop bounds are three repair rounds, two stalled rounds and five minutes.
The default automated target is 100 within assessed checks. If a reviewer hook is
configured, it also needs fresh evidence and a reviewer score of at least 4/5.
These thresholds describe scoped checks; reaching them is not full-product approval.

The built-in fixer can add configured document language, restore viewport zoom,
isolate ordinary new-tab links in HTML and native JSX, remove adjacent identical
CSS declarations, and suppress the framework identification header in supported
Next.js configs. `plan TARGET --json --no-save` shows which edits are available
and how to verify each finding. The coding agent or an authorized fixer handles
contextual changes using the [repair instructions](skills/sloppyai/references/repairs.md).

### Integrate tests, reviewers and repair tools

Project commands are inert until `--allow-exec` is supplied. Configure command
arrays in `.sloppyai.json` after inspecting them:

```json
{
  "language": "en",
  "preserve": [{ "path": "index.html", "contains": ["Save", "Cancel"] }],
  "checks": [{ "name": "project tests", "command": ["npm", "test"], "attempts": 2, "timeoutMs": 30000 }],
  "reviewer": { "name": "my reviewer", "command": ["node", "tools/review-artifact.mjs"], "timeoutMs": 60000 },
  "fixer": { "name": "my repair tool", "command": ["node", "tools/improve-artifact.mjs"], "timeoutMs": 60000 },
  "loop": { "maxRounds": 3, "targetScore": 100, "reviewTarget": 4, "stallRounds": 2, "maxDurationMs": 300000 }
}
```

The hook filenames above are your tools, not bundled model services. Their
[protocol](docs/hooks.md) is provider-neutral. A reviewer receives the current
observation and writes schema-validated review JSON bound to its input digest.
It runs again after changes so ratings are fresh. A fixer receives findings and
the preservation contract. Both get the shared checklist, repair instructions
and rule-specific verification steps. The controller reruns its own checks.

```sh
node skills/sloppyai/scripts/sloppyai.mjs loop /path/to/artifact --apply --allow-exec
node skills/sloppyai/scripts/sloppyai.mjs verify /path/to/artifact --allow-exec --baseline /path/to/baseline.json
```

Commands run with your user permissions, not in a security sandbox. They may use
network or paid services if your command does; authorize those costs separately.
An authorized external agent may send selected source or rendered evidence to
its provider. Use `loop --apply` for built-in repairs with a configuration that
has no external reviewer, fixer or executable checks.
The helper itself contains no network calls, AI API client, telemetry or updater.
It pins the initial configuration during a loop/watch so a repair cannot add new
executable hooks mid-run. Check retries preserve every attempt; a later pass is
labelled `passed_after_retry`.

## Ratings and history

- **Automated check scores, 0–100:** only supported requirement findings in the
  assessed implemented scope reduce the score. Unassessed domains are null.
- **Reviewer scores, 0–5:** attributed human/agent judgments with rationale and
  current evidence. They are separate from automated scores.
- **Issue history:** first/last observation, severity, confidence, accepted
  heuristic exceptions, regressions and checks where an issue is no longer observed.
- **Coverage:** skipped inputs, limits, manual work and unavailable evidence remain
  visible. A static warning disappearing does not establish runtime closure.

The score formulas and rubric are in [methodology](docs/methodology.md).
No score estimates AI authorship or certifies security, accessibility or legal compliance.
Styles such as gradients, serif type, dense tools, cards and monochrome layouts
can all be appropriate.

Each output directory contains:

```text
report.json       Latest machine-readable assessment
report.md         Human-readable findings and comparisons
report.html       Self-contained, script-free HTML report
history.json      Issue observations and rating changes
snapshots/        Earlier assessment records
loops/            Stop reasons and repair-round metadata
backups/          Private source backups for built-in repairs
checkpoint.json   Latest persisted input/report identity
```

Backups may contain sensitive source. Keep `.sloppyai/` out of version control.
Undo refuses to overwrite later edits:

```sh
node skills/sloppyai/scripts/sloppyai.mjs history --out /path/to/.sloppyai
node skills/sloppyai/scripts/sloppyai.mjs undo /path/to/artifact --out /path/to/.sloppyai --transaction TRANSACTION_ID
```

## What is implemented

- A self-contained skill with plan, audit, improve and verify workflows.
- 218 canonical entries, retaining all 102 original research labels: requirements,
  contextual heuristics, optional visual techniques and definitions.
- Static HTML naming, language, zoom, duplicate-ID and link checks. Native JSX
  checks cover image alternatives, link destinations and relations, and literal
  copy and persistent-field-label prompts. Contextual source prompts cover action gradients,
  hover opacity, hero blur and disabled JWT signature verification. Contextual review includes repeated heading labels, contrast, image
  sizing, CSS, copy and likely privileged Next.js client substitutions.
- Bounded loops, change-triggered watch, optional command checks and review/fix hooks.
- Fresh-review binding, separate ratings, issue comparisons, backups and undo.
- JSON schemas, generated catalogue documentation, examples and behavioural tests.
- Local installation/removal and portable bundled helpers.

For project directory audits, test and fixture files remain in the input manifest but are excluded from product checks and listed as skipped. Audit a test or fixture file directly to include it. They are not silently marked as verified.

The catalogue is broader than the automated scanner. The CLI does not run browser
journeys, inspect binary media, prove authorization, check asset rights or establish
factual claims. The agent workflows explain how to assess these with suitable
available tools. Input digests bind the listed static manifest, not excluded media
or remote resources. See [compatibility](docs/compatibility.md) and
[evaluation](docs/evaluation.md) for exact assurance boundaries.

## Try a reversible demonstration

```sh
npm run demo
```

The demo copies an authored fixture into `.sloppyai/demo` before improving it.
It retains baseline scores, fixes, subsequent scores and undo metadata. The source
fixture is preserved. Examples are synthetic and contain no customer data.

## Develop and contribute

```sh
npm run check
npm audit
npm pack
npm run package:smoke
```

Edit `src/` and canonical catalogue JSON. The build generates the portable helpers,
bundled licence notices and [catalogue](docs/catalog.md). See
[CONTRIBUTING.md](CONTRIBUTING.md), [architecture](docs/architecture.md) and
[SECURITY.md](SECURITY.md).

sloppy.ai is an independent project. Workflow inspiration includes
[gstack](https://github.com/garrytan/gstack); it is not required at runtime.
Our original code and writing are MIT licensed. Bundled libraries retain their
own [licence notices](skills/sloppyai/scripts/THIRD_PARTY_LICENSES.md).
Source images and third-party article text are not distributed. See [NOTICE.md](NOTICE.md).
