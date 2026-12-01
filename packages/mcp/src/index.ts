#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import {
  createDb,
  saveDb,
  getDepartedAuthors,
  getCursedFiles,
  searchCommits,
  buildVoiceCard,
  findGhostForFile,
  gatherEvidence,
  buildSeancePrompt,
  extractCitations,
  indexRepository,
} from "@gitseance/core";
import type { Database } from "@gitseance/core";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";

const REPO_PATH = process.env.GITSEANCE_REPO || process.cwd();
const DB_PATH =
  process.env.GITSEANCE_DB || join(REPO_PATH, ".gitseance", "index.db");
const DEPARTED_MONTHS = parseInt(process.env.GITSEANCE_DEPARTED_MONTHS || "6");

let db: Database | null = null;

async function getDb(): Promise<Database> {
  if (db) return db;

  const dbDir = join(REPO_PATH, ".gitseance");
  if (!existsSync(dbDir)) {
    const { mkdirSync } = await import("node:fs");
    mkdirSync(dbDir, { recursive: true });
  }

  if (!existsSync(DB_PATH)) {
    await indexRepository(REPO_PATH, DB_PATH, DEPARTED_MONTHS);
  }

  db = await createDb(DB_PATH);
  return db;
}

const server = new McpServer({
  name: "gitseance",
  version: "0.1.0",
});

server.tool(
  "list_ghosts",
  "List all departed contributors (ghosts) who no longer commit to this repo",
  { min_commits: z.number().optional().describe("Minimum commit count filter") },
  async ({ min_commits }) => {
    const database = await getDb();
    let ghosts = getDepartedAuthors(database);

    if (min_commits) {
      ghosts = ghosts.filter((g) => g.commitCount >= min_commits);
    }

    return {
      content: [
        {
          type: "text" as const,
          text: JSON.stringify(
            {
              ghosts: ghosts.map((g) => ({
                name: g.name,
                email: g.email,
                commit_count: g.commitCount,
                last_active: g.lastCommit,
                top_files: JSON.parse(g.topFiles || "[]"),
              })),
            },
            null,
            2
          ),
        },
      ],
    };
  }
);

server.tool(
  "haunted_files",
  "List files where ALL authors have departed — zero active contributors remain (bus factor = 0)",
  {},
  async () => {
    const database = await getDb();
    const files = getCursedFiles(database);

    return {
      content: [
        {
          type: "text" as const,
          text: JSON.stringify(
            {
              files: files.map((f) => ({
                path: f.path,
                ghost_authors: f.ghostAuthors,
                last_touched: f.lastTouched,
              })),
            },
            null,
            2
          ),
        },
      ],
    };
  }
);

server.tool(
  "ask_ghost",
  "Summon a departed contributor's ghost and ask them a question. They answer using only evidence from their git history, citing specific commits.",
  {
    ghost_email: z.string().describe("Email of the ghost to summon"),
    question: z.string().describe("Question to ask the ghost"),
    file_path: z.string().optional().describe("Optional file for context"),
  },
  async ({ ghost_email, question, file_path }) => {
    const database = await getDb();
    const evidence = await gatherEvidence(
      database,
      REPO_PATH,
      ghost_email,
      file_path
    );

    if (!evidence) {
      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify({
              answer: "No ghost found with that email.",
              citations: [],
              confidence: "silent",
            }),
          },
        ],
      };
    }

    const prompt = buildSeancePrompt(evidence, question);
    const knownShas = evidence.relevantCommits.map((c) => c.sha);

    return {
      content: [
        {
          type: "text" as const,
          text: JSON.stringify(
            {
              ghost: evidence.ghost.name,
              seance_prompt: prompt,
              voice_card: evidence.voiceCard,
              evidence_commits: evidence.relevantCommits.length,
              known_shas: knownShas,
              instructions:
                "Use the seance_prompt as a system prompt for an LLM call. Then run extractCitations on the response with known_shas.",
            },
            null,
            2
          ),
        },
      ],
    };
  }
);

server.tool(
  "why_is_this_here",
  "Summon the ghost who wrote specific lines of code and ask why they wrote it",
  {
    file_path: z.string().describe("Path to the file (repo-relative)"),
    start_line: z.number().describe("Starting line number"),
    end_line: z.number().describe("Ending line number"),
  },
  async ({ file_path, start_line, end_line }) => {
    const database = await getDb();
    const ghost = findGhostForFile(database, file_path);

    if (!ghost) {
      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify({
              answer: "No departed contributor found for this file.",
              citations: [],
              confidence: "silent",
            }),
          },
        ],
      };
    }

    const evidence = await gatherEvidence(
      database,
      REPO_PATH,
      ghost.email,
      file_path,
      start_line,
      end_line
    );

    if (!evidence) {
      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify({
              answer: "Could not gather evidence for this ghost.",
              citations: [],
              confidence: "silent",
            }),
          },
        ],
      };
    }

    const question = `Why do lines ${start_line}-${end_line} of ${file_path} exist? What was the intention behind this code?`;
    const prompt = buildSeancePrompt(evidence, question);
    const knownShas = evidence.relevantCommits.map((c) => c.sha);

    return {
      content: [
        {
          type: "text" as const,
          text: JSON.stringify(
            {
              ghost: evidence.ghost.name,
              ghost_email: evidence.ghost.email,
              seance_prompt: prompt,
              blame_lines: evidence.blameData?.length || 0,
              known_shas: knownShas,
              instructions:
                "Use the seance_prompt as a system prompt for an LLM call.",
            },
            null,
            2
          ),
        },
      ],
    };
  }
);

server.tool(
  "ghost_review",
  "Have the most relevant departed contributors review a code diff",
  {
    diff: z.string().describe("The git diff to review"),
  },
  async ({ diff }) => {
    const database = await getDb();
    const ghosts = getDepartedAuthors(database);

    if (ghosts.length === 0) {
      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify({
              reviews: [],
              message: "No departed contributors found in this repository.",
            }),
          },
        ],
      };
    }

    const filePattern = /^\+\+\+ b\/(.+)$/gm;
    const touchedFiles: string[] = [];
    let m;
    while ((m = filePattern.exec(diff)) !== null) {
      if (m[1] !== "/dev/null") touchedFiles.push(m[1]);
    }

    const reviewers = new Map<string, typeof ghosts[0]>();
    for (const file of touchedFiles) {
      const ghost = findGhostForFile(database, file);
      if (ghost && !reviewers.has(ghost.email)) {
        reviewers.set(ghost.email, ghost);
      }
    }

    const reviews = [];
    for (const [email, ghost] of reviewers) {
      const voiceCard = buildVoiceCard(database, email);
      const relevantCommits = searchCommits(database, touchedFiles[0] || "", email);

      reviews.push({
        ghost: ghost.name,
        ghost_email: email,
        voice_card: voiceCard,
        touched_their_files: touchedFiles,
        recent_commits: relevantCommits.slice(0, 10),
        review_prompt: `You are the ghost of ${ghost.name}, reviewing changes to files you once maintained.
Your style: ${voiceCard.style} messages, avg ${voiceCard.avgMessageLength} chars.
Your phrases: ${voiceCard.topPhrases.slice(0, 5).join(", ") || "none"}.

Review this diff and give your verdict (approve/request_changes/comment).
Cite commit SHAs when referencing past decisions.
If the change touches patterns you established, explain why they were that way.

DIFF:
${diff.slice(0, 3000)}`,
      });
    }

    return {
      content: [
        {
          type: "text" as const,
          text: JSON.stringify(
            {
              reviews,
              instructions:
                "Use each review_prompt as a system prompt for an LLM call to get the ghost's review.",
            },
            null,
            2
          ),
        },
      ],
    };
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((e) => {
  console.error("GitSeance MCP server failed:", e);
  process.exit(1);
});
