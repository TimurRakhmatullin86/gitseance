# GitSeance — Kiroween 2026 Submission (Frankenstein Category)

## Tagline
Summon the ghosts of departed contributors. Every answer backed by commit SHA.

## Inspiration

Six months into a new job, an auth check kept breaking in production. The person who wrote it left two years before I joined. No docs. Git blame gave me their name and a one-line commit message: "fix token refresh." I spent three days reading diffs trying to figure out what they actually intended.

Every team I've been on has code like this. Files where every contributor is gone. Someone says "just read the diffs," but diffs show what changed, not why. The intent left with the person.

GitSeance brings them back.

## What it does

GitSeance indexes a repository's full git history and identifies departed contributors (people whose last commit is older than a configurable threshold). It builds a statistical "voice card" for each ghost: commit message style, vocabulary, common phrases, file ownership.

When you summon a ghost and ask a question, GitSeance gathers relevant commits and blame data, constructs a prompt grounded in that evidence, and generates a response in that developer's voice. The hard rule: every claim must cite a real commit SHA. If the evidence doesn't support an answer, the ghost stays silent.

The web UI has two views:

- **Cemetery**: departed contributors as tombstones sized by code ownership, with cursed files (zero active maintainers) listed below
- **Seance Room**: chat interface with letter by letter typing, a candle that dims with confidence, and clickable SHA citations

## How I built it

TypeScript monorepo with three packages.

**Core** (`packages/core`): Git log and blame parsing into sql.js (SQLite compiled to WebAssembly). Author profiling builds voice cards from commit history. Search uses parameterized LIKE queries across the commit corpus.

**MCP Server** (`packages/mcp`): Five tools over stdio transport: `list_ghosts`, `haunted_files`, `ask_ghost`, `why_is_this_here`, `ghost_review`. Any MCP compatible agent (Kiro, Claude, Cursor) can talk to your ghosts.

**Web** (`apps/web`): Next.js 15, React 19, Tailwind CSS 4, Framer Motion. SVG tombstones in Cemetery view. Chat UI with typing animation and confidence indicators in Seance Room. Dual mode: local (indexes real repos) and demo (JSON export for Vercel).

**Kiro integration**: Four specs (ingestion, seance engine, MCP server, web UI), steering document enforcing "no claim without SHA," hooks acting as Ghost Possession Guards that block agents from modifying cursed files without consulting the ghost first.

## Challenges I ran into

sql.js doesn't support FTS5. The Emscripten build of SQLite strips extensions. I rewrote the search layer to use LIKE queries instead of full text search. Slower on large repos, but it works everywhere, including Vercel serverless.

Vercel can't access local git repos. Serverless functions have no filesystem persistence. I built two modes: local mode uses sql.js with real git parsing, demo mode serves JSON data bundled at build time. The demo data is a real repo export, not fake data.

Voice fidelity vs. hallucination was the design problem I kept coming back to. The ghost needs to sound like the departed developer, but it can't make things up. The constraint is structural: the LLM only sees real commits and blame data, the prompt forbids unsupported claims, and the UI validates citations against known SHAs before displaying them. I'm still not fully satisfied with this. On repos with fewer than 50 commits per author, the voice cards are thin and the answers feel generic.

## What I learned

Commit messages are more personal than I expected. After indexing several repos, the voice cards showed patterns I hadn't considered. Some developers write paragraphs, others write "fix." Some use imperative mood exclusively, others past tense. The profiles built from these patterns read like fingerprints.

MCP worked well for this. Five tools cover most of what an agent needs to know about departed contributors. The stdio transport means zero network overhead. The ghost runs on your machine, next to your code.

## What's next

- Embedding based search for semantic matching (transformers.js, once sql.js gets vector support)
- Voice synthesis to match commit style tone
- Multi repo haunting across org boundaries
- GitHub Action that flags PRs touching cursed files and summons the relevant ghost

The search is the big one. LIKE queries work but they're blunt. I want `ask_ghost` to find relevant commits by meaning, not just keyword overlap.

## Built with

TypeScript, sql.js, Next.js 15, React 19, Tailwind CSS 4, Framer Motion, Model Context Protocol, Claude API, Kiro IDE

## Try it

- Demo: https://gitseance.vercel.app
- Source: https://github.com/TimurRakhmatullin86/gitseance
- License: MIT
