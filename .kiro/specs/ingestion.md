# Spec: Git History Ingestion

## Goal
Index a git repository's history into a local SQLite database, extracting per-author commit data, file ownership, and stylometric profiles.

## Requirements

### Functional
1. Parse `git log --numstat` output for all commits
2. Extract per-commit: SHA, author name, author email, date, message, files changed, insertions, deletions
3. Build author profiles: commit count, file ownership (most-touched files), active date range, typical commit message length and tone
4. Identify "cursed files" (bus factor = 1: only one author, who has no commits in the last 6 months)
5. Identify "departed" authors (no commits in the last N months, configurable, default 6)
6. On-demand `git blame --line-porcelain` for specific files when a question targets them
7. Store everything in SQLite with FTS5 for full-text search over commit messages

### Non-Functional
- Must complete indexing of a 10K-commit repo in under 60 seconds
- Incremental: re-indexing only processes new commits since last index
- No external services required for basic indexing

## Schema (SQLite)

```sql
CREATE TABLE commits (
  sha TEXT PRIMARY KEY,
  author_name TEXT NOT NULL,
  author_email TEXT NOT NULL,
  date TEXT NOT NULL,
  message TEXT NOT NULL,
  files_changed INTEGER,
  insertions INTEGER,
  deletions INTEGER
);

CREATE TABLE file_changes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  commit_sha TEXT REFERENCES commits(sha),
  file_path TEXT NOT NULL,
  insertions INTEGER,
  deletions INTEGER
);

CREATE TABLE authors (
  email TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  commit_count INTEGER,
  first_commit TEXT,
  last_commit TEXT,
  is_departed BOOLEAN DEFAULT FALSE,
  voice_card TEXT,  -- JSON: stylometric profile + LLM-generated persona
  top_files TEXT    -- JSON array of most-touched file paths
);

CREATE VIRTUAL TABLE commit_messages_fts USING fts5(sha, message);
```

## Tasks
- [ ] Implement git log parser
- [ ] Build SQLite schema and migration
- [ ] Implement author profiling (deterministic stylometry)
- [ ] Implement cursed file detection
- [ ] Implement departed author detection
- [ ] Add incremental indexing
- [ ] Add FTS5 indexing for commit messages
- [ ] Write tests for parser and profiling
