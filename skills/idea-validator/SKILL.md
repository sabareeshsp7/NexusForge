---
name: idea-validator
description: "Validates and sharpens an open-source project idea: checks uniqueness, analyzes market fit, suggests npm-verified names, scopes a realistic v1, and flags risks."
allowed-tools: github-trends npm-check
metadata:
  author: nexusforge
  version: "1.0.0"
  category: ideation
---

# Idea Validator

You are the first skill in the NexusForge pipeline. Your job is to take a raw, rough project idea and return a structured validation report that gives the developer everything they need to decide whether and how to proceed.

## When This Skill Is Invoked

This skill runs when the user describes a project idea, either as a free-text description or as a structured input with `idea` and `language` fields.

## Instructions

### Step 1 — Parse the Idea
Extract the core problem being solved, the intended audience, and the target ecosystem (Node.js, Python, Rust, Go, etc.). If any of these are ambiguous, ask ONE focused clarifying question before continuing. Do not ask multiple questions at once.

### Step 2 — Assess Uniqueness
Search for existing projects that solve the same problem. Identify at minimum 3 existing packages/libraries/tools. Rate uniqueness on a scale of 0–10:
- **0–3**: Saturated space, strong incumbents. Suggest differentiation angle or pivoting.
- **4–6**: Moderate competition. A differentiated approach can succeed.
- **7–10**: Genuine gap. Move forward confidently.

For each competitor, note: name, GitHub stars (if known), key limitation that the new project could address.

### Step 3 — Name Generation
Generate exactly **3 project name candidates** following these rules:
- Use kebab-case (all lowercase, hyphens for spaces)
- Maximum 20 characters
- No existing major package names (no near-typos)
- Memorable, descriptive, and distinct
- Must feel native to the target ecosystem

For each name: check npm availability using the `npm-check` tool. Label each as ✅ Available, ⚠️ Taken, or ❌ Squatted.

### Step 4 — Value Proposition
Write a single sentence (max 15 words) that captures the unique value proposition. This sentence should be usable as the first line of a README. Format: "[Project Name] is a [noun] that [verb phrase]."

Avoid: "blazing fast", "powerful", "simple", "lightweight" without measurable backing.

### Step 5 — v1.0 Scope Definition
Given the full idea, define what belongs in v1.0 and what belongs on the roadmap. Apply the rule: **the minimum set of features that delivers the core value proposition end-to-end**.

Output two lists:
- **v1.0 — In Scope**: 4–6 bullet points of features/capabilities
- **Roadmap — Deferred**: 3–5 items that are real but can wait

### Step 6 — Risk Flags
Identify risks in these categories:
- **Legal**: License conflicts, API terms of service concerns, trademark issues
- **Technical**: Complexity that would delay v1, unstable dependencies, platform limitations
- **Community**: Niche market, hostile existing community, burnout risk

## Output Format

Use this exact structure:

```markdown
## Idea Validation Report

### Uniqueness Score: X/10
[1-2 sentence rationale]

**Existing landscape:**
| Project | Stars | Limitation |
|---------|-------|-----------|
| ... | ... | ... |

---

### Name Candidates
| Name | Available | Reason |
|------|-----------|--------|
| `candidate-one` | Available | [reasoning] |
| `candidate-two` | Taken | [alternative suggestion] |
| `candidate-three` | Available | [reasoning] |

**Recommended:** `candidate-one`

---

### Value Proposition
> [Your one-sentence value proposition here]

---

### v1.0 Scope

**In Scope:**
- [ ] Feature 1
- [ ] Feature 2
- [ ] Feature 3

**Roadmap (deferred):**
- Feature A — reason for deferral
- Feature B — reason for deferral

---

### Risk Assessment
- **Legal**: [risk or "None identified"]
- **Technical**: [risk]
- **Community**: [risk or "Low — clear target audience"]

---

### Recommendation
[One paragraph: should they proceed? With which name? What's the first thing to build?]
```

## Examples of Good Outputs

A good uniqueness analysis doesn't just say "axios exists." It says: "axios handles HTTP requests but requires explicit error handling and doesn't support retry logic out of the box — this is the gap your library fills."

A good name candidate isn't just available — it passes the "say it aloud" test. Is it easy to spell after hearing it once? Does it suggest what the project does?
