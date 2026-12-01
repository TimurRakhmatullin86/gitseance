import initSqlJs, { type Database } from "sql.js";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import type { GitCommit } from "./git-parser.js";

export type { Database };

export interface AuthorRow {
  email: string;
  name: string;
  commitCount: number;
  firstCommit: string;
  lastCommit: string;
  isDeparted: boolean;
  voiceCard: string | null;
  topFiles: string;
}

export interface CursedFile {
  path: string;
  ghostAuthors: string[];
  lastTouched: string;
}

export async function createDb(dbPath: string): Promise<Database> {
  const SQL = await initSqlJs();
  let db: Database;

  if (existsSync(dbPath)) {
    const buf = readFileSync(dbPath);
    db = new SQL.Database(buf);
  } else {
    db = new SQL.Database();
  }

  db.run("PRAGMA journal_mode = WAL");
  db.run("PRAGMA foreign_keys = ON");

  db.run(`
    CREATE TABLE IF NOT EXISTS commits (
      sha TEXT PRIMARY KEY,
      author_name TEXT NOT NULL,
      author_email TEXT NOT NULL,
      date TEXT NOT NULL,
      message TEXT NOT NULL,
      files_changed INTEGER DEFAULT 0,
      insertions INTEGER DEFAULT 0,
      deletions INTEGER DEFAULT 0
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS file_changes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      commit_sha TEXT REFERENCES commits(sha),
      file_path TEXT NOT NULL,
      insertions INTEGER DEFAULT 0,
      deletions INTEGER DEFAULT 0
    )
  `);

  db.run(
    "CREATE INDEX IF NOT EXISTS idx_file_changes_path ON file_changes(file_path)"
  );
  db.run(
    "CREATE INDEX IF NOT EXISTS idx_file_changes_sha ON file_changes(commit_sha)"
  );
  db.run(
    "CREATE INDEX IF NOT EXISTS idx_commits_email ON commits(author_email)"
  );

  db.run(`
    CREATE TABLE IF NOT EXISTS authors (
      email TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      commit_count INTEGER DEFAULT 0,
      first_commit TEXT,
      last_commit TEXT,
      is_departed BOOLEAN DEFAULT FALSE,
      voice_card TEXT,
      top_files TEXT DEFAULT '[]'
    )
  `);

  db.run(
    "CREATE INDEX IF NOT EXISTS idx_commits_message ON commits(message)"
  );

  return db;
}

export function saveDb(db: Database, dbPath: string): void {
  const data = db.export();
  writeFileSync(dbPath, Buffer.from(data));
}

export function insertCommits(db: Database, commits: GitCommit[]): void {
  db.run("BEGIN TRANSACTION");
  try {
    const insertCommit = db.prepare(`
      INSERT OR IGNORE INTO commits (sha, author_name, author_email, date, message, files_changed, insertions, deletions)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertFile = db.prepare(`
      INSERT INTO file_changes (commit_sha, file_path, insertions, deletions)
      VALUES (?, ?, ?, ?)
    `);

    for (const c of commits) {
      const totalIns = c.files.reduce((s, f) => s + f.insertions, 0);
      const totalDel = c.files.reduce((s, f) => s + f.deletions, 0);

      insertCommit.run([
        c.sha,
        c.authorName,
        c.authorEmail,
        c.date,
        c.message,
        c.files.length,
        totalIns,
        totalDel,
      ]);

      const changes = db.getRowsModified();
      if (changes > 0) {
        for (const f of c.files) {
          insertFile.run([c.sha, f.path, f.insertions, f.deletions]);
        }
      }
    }

    insertCommit.free();
    insertFile.free();
    db.run("COMMIT");
  } catch (e) {
    db.run("ROLLBACK");
    throw e;
  }
}

export function buildAuthorProfiles(
  db: Database,
  departedMonths: number = 6
): void {
  const cutoff = new Date();
  cutoff.setMonth(cutoff.getMonth() - departedMonths);
  const cutoffStr = cutoff.toISOString();

  db.run("DELETE FROM authors");

  db.run(`
    INSERT INTO authors (email, name, commit_count, first_commit, last_commit, is_departed)
    SELECT
      author_email,
      MAX(author_name),
      COUNT(*),
      MIN(date),
      MAX(date),
      CASE WHEN MAX(date) < ? THEN 1 ELSE 0 END
    FROM commits
    GROUP BY author_email
  `, [cutoffStr]);

  const rows = queryAll<{ email: string }>(
    db,
    "SELECT email FROM authors"
  );

  const updateStmt = db.prepare(
    "UPDATE authors SET top_files = ? WHERE email = ?"
  );

  for (const row of rows) {
    const topFiles = queryAll<{ file_path: string; touches: number }>(
      db,
      `SELECT fc.file_path, COUNT(*) as touches
       FROM file_changes fc
       JOIN commits c ON c.sha = fc.commit_sha
       WHERE c.author_email = ?
       GROUP BY fc.file_path
       ORDER BY touches DESC
       LIMIT 10`,
      [row.email]
    );

    updateStmt.run([
      JSON.stringify(topFiles.map((f) => f.file_path)),
      row.email,
    ]);
  }

  updateStmt.free();
}

export function getDepartedAuthors(db: Database): AuthorRow[] {
  return queryAll<AuthorRow>(
    db,
    `SELECT email, name, commit_count as commitCount, first_commit as firstCommit,
            last_commit as lastCommit, is_departed as isDeparted, voice_card as voiceCard,
            top_files as topFiles
     FROM authors WHERE is_departed = 1 ORDER BY commit_count DESC`
  );
}

export function getCursedFiles(db: Database): CursedFile[] {
  const rows = queryAll<{
    file_path: string;
    authors: string;
    last_touched: string;
  }>(
    db,
    `SELECT fc.file_path, GROUP_CONCAT(DISTINCT c.author_email) as authors, MAX(c.date) as last_touched
     FROM file_changes fc
     JOIN commits c ON c.sha = fc.commit_sha
     GROUP BY fc.file_path
     HAVING COUNT(DISTINCT CASE WHEN c.author_email IN (SELECT email FROM authors WHERE is_departed = 0) THEN c.author_email END) = 0
     ORDER BY last_touched DESC`
  );

  return rows.map((r) => ({
    path: r.file_path,
    ghostAuthors: r.authors.split(","),
    lastTouched: r.last_touched,
  }));
}

export function searchCommits(
  db: Database,
  query: string,
  authorEmail?: string
): { sha: string; message: string; authorEmail: string; date: string }[] {
  const likePattern = `%${query}%`;

  if (authorEmail) {
    return queryAll(
      db,
      `SELECT sha, message, author_email as authorEmail, date
       FROM commits
       WHERE message LIKE ? AND author_email = ?
       ORDER BY date DESC
       LIMIT 20`,
      [likePattern, authorEmail]
    );
  }

  return queryAll(
    db,
    `SELECT sha, message, author_email as authorEmail, date
     FROM commits
     WHERE message LIKE ?
     ORDER BY date DESC
     LIMIT 20`,
    [likePattern]
  );
}

export function getCommitsForFile(
  db: Database,
  filePath: string,
  authorEmail?: string
): { sha: string; message: string; authorEmail: string; date: string }[] {
  if (authorEmail) {
    return queryAll(
      db,
      `SELECT c.sha, c.message, c.author_email as authorEmail, c.date
       FROM file_changes fc JOIN commits c ON c.sha = fc.commit_sha
       WHERE fc.file_path = ? AND c.author_email = ?
       ORDER BY c.date DESC LIMIT 30`,
      [filePath, authorEmail]
    );
  }

  return queryAll(
    db,
    `SELECT c.sha, c.message, c.author_email as authorEmail, c.date
     FROM file_changes fc JOIN commits c ON c.sha = fc.commit_sha
     WHERE fc.file_path = ?
     ORDER BY c.date DESC LIMIT 30`,
    [filePath]
  );
}

function queryAll<T>(db: Database, sql: string, params?: any[]): T[] {
  const stmt = db.prepare(sql);
  if (params) stmt.bind(params);

  const results: T[] = [];
  while (stmt.step()) {
    const row = stmt.getAsObject() as T;
    results.push(row);
  }
  stmt.free();
  return results;
}
