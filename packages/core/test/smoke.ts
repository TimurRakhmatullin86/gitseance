import { indexRepository } from "../src/indexer.js";
import { createDb, getDepartedAuthors, getCursedFiles, searchCommits, saveDb } from "../src/db.js";
import { buildVoiceCard, findGhostForFile } from "../src/seance.js";
import { join } from "node:path";
import { unlinkSync, existsSync } from "node:fs";

const TEST_REPO = process.argv[2] || "/Users/tim/Documents/Вклад в Индустрию Тимур/gitseance";
const DB_PATH = join("/tmp", "gitseance-smoke-test.db");

async function main() {
  if (existsSync(DB_PATH)) unlinkSync(DB_PATH);

  console.log(`Indexing ${TEST_REPO}...`);
  const result = await indexRepository(TEST_REPO, DB_PATH, 1);
  console.log("Index result:", result);

  const db = await createDb(DB_PATH);

  const ghosts = getDepartedAuthors(db);
  console.log(`\nDeparted authors (${ghosts.length}):`);
  for (const g of ghosts.slice(0, 5)) {
    console.log(`  ${g.name} <${g.email}> — ${g.commitCount} commits, last: ${g.lastCommit}`);
  }

  const cursed = getCursedFiles(db);
  console.log(`\nCursed files (${cursed.length}):`);
  for (const f of cursed.slice(0, 5)) {
    console.log(`  ${f.path} — ghosts: ${f.ghostAuthors.join(", ")}`);
  }

  if (ghosts.length > 0) {
    const voice = buildVoiceCard(db, ghosts[0].email);
    console.log(`\nVoice card for ${ghosts[0].name}:`, voice);

    const ghostFile = findGhostForFile(db, "package.json");
    console.log(`\nGhost for package.json: ${ghostFile?.name || "none"}`);
  }

  const hits = searchCommits(db, "fix");
  console.log(`\nSearch "fix": ${hits.length} hits`);

  db.close();
  unlinkSync(DB_PATH);
  console.log("\nSmoke test passed!");
}

main().catch((e) => {
  console.error("FAILED:", e);
  process.exit(1);
});
