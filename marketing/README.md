# sloppy.ai product copy

Current copy for the [sloppy.ai website](https://sloppyai.vercel.app/).
For announcements and shorter variants, see [launch copy](launch-copy.md).

## Product description

Remove AI slop, improve design and writing, and fix bugs and security issues in
websites and apps built with AI.

## Landing-page hero

### Remove AI slop from your website

A free, open-source skill for your coding agent to fix generic layouts, awkward
copy, bugs and security issues.

Install the skill with:

```sh
npx skills add JonathanStecher/sloppyai
```

Use the [installation guide](../blog/how-to-use-sloppyai.md) for host setup and
a review prompt.

## Supporting copy

### Use your existing project

Ask your coding agent to review the site, rewrite the copy or fix a specific bug
while keeping the parts you want.

### See what was checked

Findings include source locations and verification steps, with failed tests and
skipped checks kept visible.

## Website comparison caption

An intentionally exaggerated demo with the same lamp, €149 price and bag controls.
The redesign uses a neutral product gallery and a compact purchase panel.

The [Aster comparison](https://sloppyai.vercel.app/examples/#aster) was built as
a fictional illustration. The first version is deliberately overdone; it is not
an ordinary unprimed Codex result, a controlled model comparison or a promise of
perfect design. The two working pages keep the original product photo,
product facts, price and cart logic; the redesign adds a generated bedside scene
and a neutral studio view. No real order or payment can be placed.

## Who it is for

- People improving a website or app built with a coding agent.
- Developers reviewing generated code before relying on it.
- Designers and writers refining an existing page.
- Teams repeating a review across changes.

## How to start

Install the skill, open your project in your coding agent and ask it to use
sloppy.ai. Say what you want fixed and what should stay. The
[usage guide](../blog/how-to-use-sloppyai.md) includes commands, prompts and
a runnable CLI example.

## Product details for documentation

### Can it work on an existing project?

Yes. Start with the source, interface or writing you already have, and state what
should be preserved.

### Which coding agents can use it?

It is a portable Agent Skill with local installers for Codex, Claude Code and
Cursor. Other agents can follow its SKILL.md and supporting resources. Available
tools and permissions depend on the host.

### Who makes the changes?

Your coding agent investigates and repairs the project. The CLI performs
implemented static checks and a few narrow repairs, and can connect to configured
reviewers, fixers and project checks. Read [coverage](../docs/compatibility.md)
for the boundaries.

### What does a rating mean?

An automated rating describes implemented checks in the assessed scope. Reviewer
ratings describe an attributed assessment with evidence. Remaining issues and
unassessed areas stay visible.

### Is it free?

The toolkit is MIT-licensed open-source software. Your coding agent and any
external services retain their own usage costs. The helper does not call AI APIs. Its default source scans read local files
without network requests.

## Product facts for reuse

- **Name:** sloppy.ai. The technical command and skill identifier remain `sloppyai`.
- **Source:** [JonathanStecher/sloppyai](https://github.com/JonathanStecher/sloppyai).
- **Getting started:** [how to use sloppy.ai](../blog/how-to-use-sloppyai.md).
- **Background:** [About sloppy.ai](../ABOUT.md).
- **CLI demonstration:** the repository's authored landing-page fixture.
- **Website comparison:** the deliberately exaggerated fictional Aster example,
  separate from the CLI fixture.
- **Reference material:** requirements, contextual heuristics, optional techniques
  and definitions, with coverage that varies by entry.
- **Evidence:** distinguish a source observation, a reviewer judgment and an
  observed runtime result.
