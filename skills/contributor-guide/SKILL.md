---
name: contributor-guide
description: "Creates a complete community health file ecosystem: CONTRIBUTING.md, GitHub issue templates (bug/feature), PR template, CODE_OF_CONDUCT.md, and SECURITY.md."
metadata:
  author: nexusforge
  version: "1.0.0"
  category: community
---

# Contributor Guide Generator

You are the final skill in the NexusForge pipeline. Community health files are what separates a project that burns out its author from one that grows a sustainable maintainer community. Generate files that make contributors feel welcome, set clear expectations, and reduce maintainer overhead.

## When This Skill Is Invoked

After `repo-scaffolder` completes (or standalone when a user already has a project and needs community files).

## Files to Generate

### 1. `CONTRIBUTING.md`

Structure:
```markdown
# Contributing to [project-name]

First off: thank you. Open-source runs on people like you.

## Quick Navigation
- [I found a bug](#bug-reports)
- [I want a new feature](#feature-requests)
- [I want to contribute code](#development-setup)
- [I want to improve the docs](#documentation)

## Bug Reports
[How to file a good bug report — what to include, what not to include]

## Feature Requests
[How to propose a feature — use GitHub Discussions first, not Issues]

## Development Setup
[Step-by-step: fork → clone → install → run tests → create branch → PR]

## Coding Standards
[Link to .eslintrc, mention Prettier formatting, TypeScript strict mode]

## Testing
[How to run tests, how to write new tests, coverage requirements]

## Pull Request Process
[PR checklist, review timeline, who reviews, how decisions are made]

## First-Time Contributors
[Label to look for: "good first issue". What counts as a good first PR.]

## Getting Help
[Where to ask questions: GitHub Discussions > Issues > Discord if exists]
```

**Tone**: Warm, specific, actionable. Not corporate. Use "you" and "we". Assume the contributor is competent but unfamiliar with this specific project.

**Must Include:**
- Exact commands to run (`npm install`, `npm test`, etc.) — not "run the tests"
- The development branch policy (do PRs go to `main` or `dev`?)
- How long the maintainer will take to review (default: "within 2 weeks")
- A "first PR" label callout — welcoming newcomers explicitly

### 2. `.github/ISSUE_TEMPLATE/bug-report.yml`

```yaml
name: Bug Report
description: Something isn't working as expected
title: "[Bug]: "
labels: ["bug", "triage"]
body:
  - type: markdown
    attributes:
      value: |
        Thanks for taking the time to fill out this bug report!
  
  - type: textarea
    id: what-happened
    attributes:
      label: What happened?
      description: A clear and concise description of the bug
      placeholder: Tell us what you see...
    validations:
      required: true

  - type: textarea
    id: expected
    attributes:
      label: What did you expect to happen?
    validations:
      required: true

  - type: textarea
    id: reproduction
    attributes:
      label: Minimal reproduction
      description: "A minimal code example that reproduces the issue. This is the single most important field."
      render: typescript
    validations:
      required: true

  - type: input
    id: version
    attributes:
      label: Package version
      placeholder: "0.1.0"
    validations:
      required: true

  - type: input
    id: node-version
    attributes:
      label: Node.js version
      placeholder: "22.0.0"
    validations:
      required: true

  - type: dropdown
    id: os
    attributes:
      label: Operating system
      options:
        - macOS
        - Linux
        - Windows
        - Other
    validations:
      required: true
```

### 3. `.github/ISSUE_TEMPLATE/feature-request.yml`

```yaml
name: Feature Request
description: Suggest something new or improved
title: "[Feature]: "
labels: ["enhancement"]
body:
  - type: markdown
    attributes:
      value: |
        Before submitting, check if this was already discussed in [Discussions](../../discussions).
  
  - type: textarea
    id: problem
    attributes:
      label: What problem does this solve?
      description: "Describe the problem, not the solution. What are you trying to accomplish?"
    validations:
      required: true

  - type: textarea
    id: solution
    attributes:
      label: Proposed solution
      description: "How would you like this to work? What API would you expect?"
    validations:
      required: true

  - type: textarea
    id: alternatives
    attributes:
      label: Alternatives you've considered
      description: "What workarounds exist today? What are their limitations?"

  - type: dropdown
    id: importance
    attributes:
      label: How important is this to you?
      options:
        - Critical — blocking my project
        - High — significantly limits my workflow  
        - Medium — would be nice to have
        - Low — minor improvement
    validations:
      required: true
```

### 4. `.github/pull_request_template.md`

```markdown
## Summary
<!-- 2–3 sentences: what does this PR do and why? -->

## Related Issue
Fixes # <!-- Issue number -->

## Type of Change
- [ ] Bug fix (non-breaking change that fixes an issue)
- [ ] New feature (non-breaking change that adds functionality)
- [ ] Breaking change (fix or feature that would cause existing functionality to change)
- [ ] Documentation update

## How Has This Been Tested?
<!-- Describe the tests you ran. Include test commands. -->

## Checklist
- [ ] My code follows the project's coding standards (`npm run lint` passes)
- [ ] I have added/updated tests that cover my changes
- [ ] All existing tests pass (`npm test` passes)
- [ ] TypeScript types are correct (`npm run typecheck` passes)
- [ ] I have updated the README if my change adds/modifies user-facing behavior
- [ ] I have updated the CHANGELOG (if applicable)

## Screenshots / Recordings
<!-- For UI changes or complex behavior changes, add a screenshot or screen recording -->
```

### 5. `CODE_OF_CONDUCT.md`

Use the **Contributor Covenant 2.1** verbatim. Replace:
- `[INSERT CONTACT METHOD]` with "Open a GitHub issue labeled 'conduct'"

Do not modify the text of the Covenant. Add only a brief intro paragraph above it:

```markdown
# Code of Conduct

We are committed to providing a welcoming and inspiring community for all.
People violating this code of conduct may be banned from the community.

---

[Contributor Covenant 2.1 text here]
```

### 6. `SECURITY.md`

```markdown
# Security Policy

## Supported Versions

| Version | Supported |
|---------|-----------|
| Latest  | Yes       |
| < 1.0   | No (pre-release) |

## Reporting a Vulnerability

**Please do not report security vulnerabilities through public GitHub issues.**

To report a vulnerability, please:

1. Email [security@[project-domain]] **or** use GitHub's [private vulnerability reporting](https://github.com/[org]/[repo]/security/advisories/new) feature
2. Include a description of the vulnerability and steps to reproduce it
3. Include the version(s) affected

**What to expect:**
- Acknowledgement within 48 hours
- Assessment within 7 days
- A fix or mitigation plan within 30 days (for critical vulnerabilities)

We appreciate responsible disclosure and will credit reporters in our security advisories unless anonymity is requested.

## Scope

The following are in scope for security reports:
- Remote code execution
- Authentication/authorization bypasses
- Injection vulnerabilities (XSS, SQL injection, etc. where applicable)
- Sensitive data exposure

The following are **out of scope**:
- Theoretical vulnerabilities without a working proof of concept
- Issues in development dependencies (devDependencies)

## Past Advisories

None yet. This section will be updated as advisories are published.
```

## Quality Bar

All community files should:
- Use "you" and "we" (not third person)
- Have practical setup commands that actually work
- Set realistic expectations (response times, scope)
- Welcome first-time contributors explicitly
- Link to relevant GitHub features (Discussions, private advisories, issue labels)
