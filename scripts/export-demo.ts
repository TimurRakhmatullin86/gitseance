import { indexRepository, createDb, getDepartedAuthors, getCursedFiles } from "@gitseance/core";
import { buildVoiceCard } from "../packages/core/src/seance.js";
import { writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const REPO_PATH = process.argv[2] || "/Users/tim/Documents/kteam";
const REPO_NAME = process.argv[3] || "kteam";
const OUTPUT_DIR = join(import.meta.dirname, "..", "apps", "web", "src", "data");

async function main() {
  if (!existsSync(OUTPUT_DIR)) mkdirSync(OUTPUT_DIR, { recursive: true });

  const dbDir = join(REPO_PATH, ".gitseance");
  if (!existsSync(dbDir)) mkdirSync(dbDir, { recursive: true });
  const dbPath = join(dbDir, "index.db");

  console.log(`Indexing ${REPO_PATH}...`);
  const result = await indexRepository(REPO_PATH, dbPath);
  console.log(`Indexed: ${result.commitsIndexed} commits, ${result.authorsFound} authors, ${result.departedAuthors} departed`);

  const db = await createDb(dbPath);
  const ghosts = getDepartedAuthors(db);
  const cursedFiles = getCursedFiles(db);

  const ghostsWithData = [];
  const commitsByGhost: Record<string, any[]> = {};

  for (const g of ghosts) {
    const voiceCard = buildVoiceCard(db, g.email);

    const stmt = db.prepare(
      "SELECT sha, message, date FROM commits WHERE author_email = ? ORDER BY date DESC LIMIT 20"
    );
    stmt.bind([g.email]);
    const commits: any[] = [];
    while (stmt.step()) commits.push(stmt.getAsObject());
    stmt.free();

    commitsByGhost[g.email] = commits;

    ghostsWithData.push({
      name: g.name,
      email: g.email,
      commitCount: g.commitCount,
      firstCommit: g.firstCommit,
      lastCommit: g.lastCommit,
      topFiles: JSON.parse(g.topFiles || "[]"),
      voiceCard,
    });
  }

  const data = {
    name: REPO_NAME,
    ghosts: ghostsWithData,
    cursedFiles: cursedFiles.slice(0, 50),
    totalCommits: result.commitsIndexed,
    totalAuthors: result.authorsFound,
    commits: commitsByGhost,
  };

  const outputPath = join(OUTPUT_DIR, `${REPO_NAME}.json`);
  writeFileSync(outputPath, JSON.stringify(data, null, 2));
  console.log(`Exported to ${outputPath}`);
  console.log(`  ${ghostsWithData.length} ghosts, ${cursedFiles.length} cursed files`);

  db.close();
}

main().catch((e) => {
  console.error("Export failed:", e);
  process.exit(1);
});
