# GitSeance - Product Steering

## Vision
GitSeance summons the "ghosts" of departed contributors from git history. When an AI agent or developer touches orphaned code, GitSeance reconstructs the original author's perspective and answers with SHA-backed citations.

## Core Principles

### No Claim Without SHA
Every assertion the ghost makes must cite at least one commit SHA. If the ghost has no evidence, it says "the spirits are silent" rather than fabricating an answer.

### Ghost Voice Fidelity
The ghost speaks in the author's style: their commit message patterns, their typical word choices, their level of technical depth. The reconstruction is deterministic where possible (styelometry) and probabilistic where necessary (LLM-generated voice card).

### Real Impact Over Novelty
The "possession" hook that stops Kiro from deleting code without asking the ghost first is the differentiating feature. Without it, this is a novelty chat. With it, this prevents real bugs from AI-driven refactoring.

## Technical Guidelines
- TypeScript throughout, strict mode
- SQLite for local storage (no external services required)
- transformers.js for local embeddings (no API keys needed to try)
- Claude via Amazon Bedrock for LLM calls
- All MCP tools follow the Model Context Protocol spec
- Kiro hooks use PreToolUse for the possession mechanic

## Architecture
- packages/core: git indexing, search, author profiling
- packages/mcp: MCP server exposing ghost tools
- apps/web: Next.js visualization (cemetery, seance room)
- CLI entrypoint via npx

## Quality Bar
- Every feature has at least one test
- TypeScript strict mode, no any
- Lint with ESLint + Prettier
- CI with GitHub Actions
