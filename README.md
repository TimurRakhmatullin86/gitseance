# GitSeance 🪦👻

**Summon the ghosts of departed contributors. Every answer backed by commit SHA.**

[![MIT License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue.svg)](https://www.typescriptlang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-15-black.svg)](https://nextjs.org/)
[![MCP](https://img.shields.io/badge/MCP-Compatible-purple.svg)](https://modelcontextprotocol.io/)

---

GitSeance indexes your repository's git history, identifies contributors who have left the project, and lets you "summon" them through a seance-style interface. Ghosts answer questions about the code they wrote, citing specific commits as evidence. No hallucination — only verifiable SHA-backed claims.

## The Problem

Every codebase has ghost code — files written by people who left years ago, with no living maintainer who understands them. When something breaks in that code, the team is stuck reverse-engineering intent from diffs and blame output.

GitSeance turns that archaeological process into a conversation.

## How It Works

1. **Index** — Parses `git log` and `git blame` into a SQLite database. Identifies departed authors (no commits in the last N months).
2. **Profile** — Builds a "voice card" for each ghost: their commit style, vocabulary, file ownership, activity period.
3. **Summon** — Constructs an evidence-grounded prompt from the ghost's actual commits and blame data. An LLM generates the response in-character, constrained to only cite real SHAs.
4. **Verify** — Every citation links back to a real commit. No claim without a SHA.

## Architecture

```
gitseance/
├── packages/
│   ├── core/          # Git parser, SQLite indexer, seance engine
│   └── mcp/           # MCP server (5 tools, stdio transport)
├── apps/
│   └── web/           # Next.js 15 UI (Cemetery + Seance Room)
├── .kiro/             # Kiro IDE specs, steering, hooks
│   ├── steering.md
│   ├── specs/         # ingestion, seance-engine, mcp-server, web-ui
│   └── hooks/         # pre-tool-use, post-tool-use
└── scripts/           # Data export utilities
```

## Quick Start

### Web UI

```bash
git clone https://github.com/timurrakhmatullin86/gitseance.git
cd gitseance
npm install
cd apps/web
cp .env.local.example .env.local  # Add your ANTHROPIC_API_KEY
npm run dev
```

Open http://localhost:3000 and enter a path to any git repository on your machine.

### MCP Server

Add to your Kiro/Claude MCP config:

```json
{
  "mcpServers": {
    "gitseance": {
      "command": "node",
      "args": ["path/to/gitseance/packages/mcp/dist/index.js"],
      "env": {
        "GITSEANCE_REPO": "/path/to/your/repo"
      }
    }
  }
}
```

**Available tools:**

| Tool | Description |
|------|-------------|
| `list_ghosts` | List all departed contributors with stats |
| `haunted_files` | Find files with zero living maintainers |
| `ask_ghost` | Ask a ghost a question (SHA-cited answers) |
| `why_is_this_here` | Ask why specific lines of code exist |
| `ghost_review` | Have ghosts review a diff |

## Core Concepts

- **Ghost**: A contributor whose last commit is older than the departed threshold (default: 6 months)
- **Cursed File**: A file where every contributor is a ghost — zero active maintainers
- **Voice Card**: A statistical profile of a ghost's commit style (message length, vocabulary, phrases)
- **Seance Prompt**: An evidence-grounded prompt that constrains the LLM to only cite real commits
- **The Rule**: No claim without a SHA. If the evidence doesn't support an answer, the ghost stays silent.

## Tech Stack

- **Core**: TypeScript, sql.js (Emscripten SQLite), git CLI parsing
- **MCP**: @modelcontextprotocol/sdk, stdio transport, Zod validation
- **Web**: Next.js 15, React 19, Tailwind CSS 4, Framer Motion
- **LLM**: Claude API (optional — works without it using template responses)
- **Monorepo**: npm workspaces, Turborepo

## Screenshots

### Cemetery View
Departed contributors displayed as tombstones, sized by code ownership. Cursed files highlighted below.

### Seance Room
Chat with a ghost. Typing animation, candle confidence indicator, SHA citations, spirit profile sidebar.

## License

MIT — Timur Rakhmatullin, 2026
