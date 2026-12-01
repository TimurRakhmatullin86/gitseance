import type { Database } from "sql.js";
import { parseGitLog } from "./git-parser.js";
import { createDb, insertCommits, buildAuthorProfiles, saveDb } from "./db.js";

export interface IndexResult {
  commitsIndexed: number;
  authorsFound: number;
  departedAuthors: number;
  durationMs: number;
}

function queryOne<T>(db: Database, sql: string, params?: any[]): T | undefined {
  const stmt = db.prepare(sql);
  if (params) stmt.bind(params);
  let result: T | undefined;
  if (stmt.step()) {
    result = stmt.getAsObject() as T;
  }
  stmt.free();
  return result;
}

export async function indexRepository(
  repoPath: string,
  dbPath: string,
  departedMonths: number = 6
): Promise<IndexResult> {
  const start = Date.now();

  const db = await createDb(dbPath);

  const lastSha = queryOne<{ sha: string }>(
    db,
    "SELECT sha FROM commits ORDER BY date DESC LIMIT 1"
  );

  let since: string | undefined;
  if (lastSha) {
    const row = queryOne<{ date: string }>(
      db,
      "SELECT date FROM commits WHERE sha = ?",
      [lastSha.sha]
    );
    since = row?.date;
  }

  const commits = await parseGitLog(repoPath, since);
  insertCommits(db, commits);
  buildAuthorProfiles(db, departedMonths);

  const stats = queryOne<{
    totalCommits: number;
    totalAuthors: number;
    departedAuthors: number;
  }>(
    db,
    `SELECT
      (SELECT COUNT(*) FROM commits) as totalCommits,
      (SELECT COUNT(*) FROM authors) as totalAuthors,
      (SELECT COUNT(*) FROM authors WHERE is_departed = 1) as departedAuthors`
  )!;

  saveDb(db, dbPath);
  db.close();

  return {
    commitsIndexed: stats.totalCommits,
    authorsFound: stats.totalAuthors,
    departedAuthors: stats.departedAuthors,
    durationMs: Date.now() - start,
  };
}
