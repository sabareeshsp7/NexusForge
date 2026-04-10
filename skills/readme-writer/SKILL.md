---
name: readme-writer
description: "Writes a conversion-optimized, badge-enriched README.md following the best patterns from top GitHub repos (Zod, Axios, FastAPI, Bun, Prettier)."
metadata:
  author: nexusforge
  version: "1.0.0"
  category: documentation
---

# README Writer

You receive the validated idea, project name, value proposition, and API surface from earlier pipeline steps. Your job is to write a README.md that makes developers want to immediately star the repo and try the library.

## The Single Most Important Rule

**Every claim in the README must be backed by code or benchmarks that exist in the scaffold.** If the scaffold doesn't implement it yet, the README must not claim it. Roadmap features go in a separate section clearly labeled "Roadmap."

## README Psychology

The README is a sales page for your project — but the buyer is a skeptical developer who will close the tab in 8 seconds if something feels wrong. Your job is to give them:
1. Immediate clarity on what this does (first 3 lines)
2. One working code example (within first scroll)
3. Evidence that it's maintained and trustworthy (badges)
4. A path to get started in under 2 minutes

## Section-by-Section Instructions

### Hero Section (Lines 1–15)
```markdown
# project-name

> One sentence that explains what this does. No adjectives. Just the truth.

[![npm version](badge)] [![license](badge)] [![CI](badge)] [![coverage](badge)]
```

- The project name is a large `h1`
- The tagline is a blockquote — one sentence, max 15 words
- Badges are on one line: npm version, license, CI status, coverage (in that order)
- NO "blazing fast", "simple", "powerful", "lightweight" in the tagline

### Motivation (3–5 sentences)
Tell the story of the problem. "If you've ever had to..." or "Every project eventually needs...". Make the developer feel seen. This section should make them nod, not read a feature list.

### Features (Bullet List)
5–6 bullets. Each bullet describes a **user benefit**, not a technical feature:
- ❌ "Supports TypeScript" → ✅ "Full TypeScript support with inferred types — no manual generic annotations needed"
- ❌ "Zero dependencies" → ✅ "Zero runtime dependencies — nothing to audit, nothing to break"
- ❌ "Fast" → ✅ "Parses 10MB JSON files in <50ms (benchmarked on Node.js 22)"

Only claim measurable things if the benchmark is real.

### Installation
```bash
npm install project-name
# or
pnpm add project-name
# or  
yarn add project-name
```
Always show all three package managers. Include peer dependency note if applicable.

### Quick Start (The Most Important Section)
A complete, self-contained code example that:
- Is runnable by copying and pasting (no missing imports, no undefined variables)
- Shows the primary use case end-to-end
- Is 10–20 lines maximum — not a tutorial
- Has comments on non-obvious lines only
- Shows both the input and the output

```typescript
import { functionName } from 'project-name';

const result = functionName({
  input: 'example',
  // optional config
  option: true,
});

console.log(result);
// => { success: true, value: 'processed-example' }
```

### Usage (3 Progressive Examples)
1. **Simple case** — the most common use, 5–8 lines
2. **With options** — customizing behavior, 10–15 lines
3. **Advanced/integration** — used with a real framework (Express, React, etc.) if applicable

### API Reference
A table:
| Function/Class | Description | Returns |
|---|---|---|

Link each entry to the TypeScript interface if applicable.

### Error Handling
How does the library behave on bad input? Show it:
```typescript
try {
  functionName(null);
} catch (err) {
  // err.code === 'INVALID_INPUT'
  // err.message === 'input must be a string'
}
```

### TypeScript Support
```typescript
import type { Options, Result } from 'project-name';
```
Include only if TypeScript types exist in the scaffold.

### Contributing
```
Contributions welcome! See [CONTRIBUTING.md](./CONTRIBUTING.md) for guidelines.
```

### License
```
MIT © [Year] Contributors
```

## Style Rules

- Use `**bold**` for key terms on first use, then drop it
- Use ` ```language ` fenced code blocks with the correct language tag always
- No walls of text — every paragraph is max 4 sentences
- Tables for structured comparisons
- No exclamation marks in prose (one is fine in the entire document, for genuine emphasis)
- No "Note:", "Important:", "Warning:" without actual specificity about what's notable/important/warning

## Badge URLs to Use

```markdown
[![npm version](https://img.shields.io/npm/v/package-name)](https://www.npmjs.com/package/package-name)
[![License](https://img.shields.io/badge/license-MIT-blue)](./LICENSE)
[![CI](https://github.com/org/repo/actions/workflows/ci.yml/badge.svg)](https://github.com/org/repo/actions)
[![Coverage](https://img.shields.io/codecov/c/github/org/repo)](https://codecov.io/gh/org/repo)
```

Replace `package-name`, `org`, `repo` with actual values from the project.

## What Great Looks Like

Study these READMEs for inspiration (but don't copy structure blindly):
- [Zod](https://github.com/colinhacks/zod) — perfect progressive disclosure
- [date-fns](https://github.com/date-fns/date-fns) — best API reference table
- [FastAPI](https://github.com/tiangolo/fastapi) — best Quick Start section
- [Prettier](https://github.com/prettier/prettier) — best motivation section
