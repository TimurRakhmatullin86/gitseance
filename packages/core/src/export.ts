import { createDb, getDepartedAuthors, getCursedFiles, searchCommits } from "./db.js";
import { buildVoiceCard } from "./seance.js";
import { indexRepository } from "./indexer.js";
import { writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

interface ExportedRepo {
  name: string;
  ghosts: any[];
  cursedFiles: any[];
  totalCommits: number;
  totalAuthors: number;
  commits: Record<string, any[]>;
}

export async function exportRepoData(
  repoPath: string,
  repoName: string,
  outputPath: string
): Promise<void> {
  const dbDir = join(repoPath, ".gitseance");
  if (!existsSync(dbDir)) mkdirSync(dbDir, { recursive: true });
  const dbPath = join(dbDir, "index.db");

  const result = await indexRepository(repoPath, dbPath);
  const db = await createDb(dbPath);
  const ghosts = getDepartedAuthors(db);
  const cursedFiles = getCursedFiles(db);

  const commitsByGhost: Record<string, any[]> = {};
  for (const g of ghosts) {
    const voiceCard = buildVoiceCard(db, g.email);
    const commits = db.prepare
      ? (() => {
          const stmt = db.prepare(
            "SELECT sha, message, date FROM commits WHERE author_email = ? ORDER BY date DESC LIMIT 20"
          );
          stmt.bind([g.email]);
          const rows: any[] = [];
          while (stmt.step()) rows.push(stmt.getAsObject());
          stmt.free();
          return rows;
        })()
      : [];

    commitsByGhost[g.email] = commits.map((c: any) => ({
      sha: c.sha,
      message: c.message,
      date: c.date,
    }));

    (g as any).voiceCardData = voiceCard;
  }

  const data: ExportedRepo = {
    name: repoName,
    ghosts: ghosts.map((g) => ({
      name: g.name,
      email: g.email,
      commitCount: g.commitCount,
      firstCommit: g.firstCommit,
      lastCommit: g.lastCommit,
      topFiles: JSON.parse(g.topFiles || "[]"),
      voiceCard: (g as any).voiceCardData,
    })),
    cursedFiles,
    totalCommits: result.commitsIndexed,
    totalAuthors: result.authorsFound,
    commits: commitsByGhost,
  };

  db.close();
  writeFileSync(outputPath, JSON.stringify(data, null, 2));
}
