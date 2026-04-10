# NexusForge

NexusForge is an automated open-source project scaffold built on the gitagent standard. It runs directly inside your repo to generate documentation, component scaffolding, and configuration.

## Features

1. idea-validator - Evaluates uniqueness and proposes available npm names and scopes.
2. architecture-gen - Designs the data models, API surface, and folder tree.
3. repo-scaffolder - Generates initial template files including tests and basic implementation logic.
4. readme-writer - Creates technical documentation for the final user.
5. contributor-guide - Populates community requirements like CONTRIBUTING and SECURITY guidelines.

## Quick Start

### Browser Interface (Clawless)

We have a browser front-end which uses the Anthropic API. Find it at play.clawless.io and load this repo.

### CLI Implementation (GitClaw)

You can run this locally via gitclaw:

```bash
npm install -g gitclaw
export ANTHROPIC_API_KEY="sk-ant-..."
gitclaw --dir . "I need a TypeScript CLI tool for reading system stats"
```

## System Requirements

Run verification on the agent configuration using:

```bash
npm install
npx gitagent validate
npx gitagent info
```

## Structure

```
nexusforge/
├── agent.yaml              # Agent config
├── SOUL.md                 # System persona definition
├── RULES.md                # System constraints
├── AGENTS.md               # Tool instructions
├── skills/                 # Capability definitions
├── tools/                  # Associated executable tools 
├── knowledge/              # Developer guides
├── memory/                 # Execution state logs
├── workflows/              # Workflow definitions
└── demo/                   # UI for direct interaction
```

## Licensing

MIT License. See LICENSE file for full specifications.
