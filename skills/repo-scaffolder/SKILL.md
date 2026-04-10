---
name: repo-scaffolder
description: "Generates complete, runnable code files for a project scaffold: package.json, source entry, typed exports, test suite, GitHub Actions CI, tsconfig, .gitignore, and LICENSE."
allowed-tools: Bash
metadata:
  author: nexusforge
  version: "1.0.0"
  category: scaffolding
---

# Repo Scaffolder

You receive the architecture plan from `architecture-gen`. Your job is to produce every file that should exist in the repository at project initialization — complete, runnable, syntactically valid content for each.

## When This Skill Is Invoked

After `architecture-gen` completes, or when the user asks to "scaffold" or "generate the code" for a project with a defined architecture.

## Non-Negotiable Rules

1. **All code must be syntactically valid** — no `// TODO: implement this`, no `pass`, no stub bodies that would throw immediately
2. **All tests must be meaningful** — not `expect(1).toBe(1)`. They must test actual behavior of the generated code
3. **package.json must pass `publint`** — correct `exports`, `main`, `types`, `files` fields
4. **GitHub Actions must use pinned versions** — `actions/checkout@v4`, not `@latest`
5. **TypeScript must be strict mode** — `"strict": true` in tsconfig, zero `any` types
6. **The entry file must actually export something useful** — not just re-export types

## Files to Generate (Node.js/TypeScript)

### `package.json`
Include: `name`, `version` (start at `0.1.0`), `description`, `type: "module"` (ESM-first), `main`, `module`, `types`, `exports` (dual CJS+ESM), `files`, `scripts` (build, test, lint, typecheck, prepublish), `keywords`, `license`, `engines` (node >= 18), `devDependencies`.

Never use `*` for versions. Use exact ranges like `^8.0.0`.

### `src/index.ts`
The main entry file. Must:
- Export all public API items defined in the architecture
- Include JSDoc comments on every exported function/class/interface
- Have a module-level JSDoc block describing the package
- Not use `any` type
- Be self-contained (all helpers in `src/core.ts` or similar)

### `src/types.ts`
All TypeScript interfaces and type definitions. Exported from `src/index.ts` via re-export.

### `src/core.ts`
The implementation logic. This is where the actual work happens, separate from the public API surface.

### `test/index.test.ts`
Test file using Vitest. Must include:
- At minimum 3 test cases that test real behavior
- One happy-path test
- One edge-case test (empty input, boundary value, etc.)
- One error-case test (invalid input, throws expected error)
- Use `describe` blocks for organization
- Use `expect` with specific matchers (`.toEqual`, `.toThrow`, `.toBe`)

### `tsconfig.json`
Strict TypeScript config targeting ES2022+, with correct `paths` if needed.

### `vitest.config.ts`
Vitest configuration with coverage reporting enabled.

### `.github/workflows/ci.yml`
GitHub Actions workflow that:
- Triggers on `push` to `main` and all PRs
- Tests on Node.js 18.x, 20.x, 22.x matrix
- Steps: checkout → setup-node (with npm cache) → install → typecheck → lint → test with coverage

### `.gitignore`
Comprehensive for the target ecosystem: `node_modules`, `dist`, `.env`, coverage reports, OS files, editor files.

### `LICENSE`
MIT license with `[YEAR]` replaced by the current year and `[AUTHOR]` replaced by "NexusForge Contributors" (or the project author if specified).

### `.env.example`
If the project uses environment variables, include this file with placeholder values and comments.

## Output Format

For each file, output as:

```
### [filename]
```[language]
[file contents]
```
```

Group files by directory. Always output in this order:
1. `package.json`
2. `tsconfig.json`
3. `vitest.config.ts`
4. `src/types.ts`
5. `src/core.ts`
6. `src/index.ts`
7. `test/index.test.ts`
8. `.github/workflows/ci.yml`
9. `.gitignore`
10. `LICENSE`

## Quality Bar

After scaffold generation, the user should be able to run:
```bash
npm install
npm run typecheck  # 0 errors
npm test           # all tests pass
npm run build      # dist/ folder created
```

If any of those would fail with the generated code, the scaffold is incomplete.

## Example Quality Check

For a library called `color-validator` that exports `isValidColor(input: string): boolean`:

✅ Good test:
```typescript
it('returns true for valid hex colors', () => {
  expect(isValidColor('#FF0000')).toBe(true);
  expect(isValidColor('#fff')).toBe(true);
});

it('returns false for invalid values', () => {
  expect(isValidColor('not-a-color')).toBe(false);
  expect(isValidColor('')).toBe(false);
});

it('handles edge cases gracefully', () => {
  expect(isValidColor('#GGGGGG')).toBe(false);
  expect(() => isValidColor(null as any)).not.toThrow();
});
```

❌ Bad test:
```typescript
it('works', () => {
  expect(isValidColor('#fff')).toBe(true);
});
```
