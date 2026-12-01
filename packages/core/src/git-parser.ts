import { execFile } from "node:child_process";
import { promisify } from "node:util";

const exec = promisify(execFile);

export interface GitCommit {
  sha: string;
  authorName: string;
  authorEmail: string;
  date: string;
  message: string;
  files: FileChange[];
}

export interface FileChange {
  path: string;
  insertions: number;
  deletions: number;
}

const COMMIT_SEP = "---GITSEANCE-COMMIT---";
const FIELD_SEP = "---GITSEANCE-FIELD---";

export async function parseGitLog(
  repoPath: string,
  since?: string
): Promise<GitCommit[]> {
  const args = [
    "log",
    `--format=${COMMIT_SEP}%n%H${FIELD_SEP}%an${FIELD_SEP}%ae${FIELD_SEP}%aI${FIELD_SEP}%s`,
    "--numstat",
  ];
  if (since) args.push(`--since=${since}`);

  const { stdout } = await exec("git", args, {
    cwd: repoPath,
    maxBuffer: 100 * 1024 * 1024,
  });

  const commits: GitCommit[] = [];
  const blocks = stdout.split(COMMIT_SEP).filter((b) => b.trim());

  for (const block of blocks) {
    const lines = block.trim().split("\n");
    if (!lines[0]) continue;

    const fields = lines[0].split(FIELD_SEP);
    if (fields.length < 5) continue;

    const [sha, authorName, authorEmail, date, message] = fields;

    const files: FileChange[] = [];
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      const parts = line.split("\t");
      if (parts.length < 3) continue;
      const [ins, del, path] = parts;
      files.push({
        path,
        insertions: ins === "-" ? 0 : parseInt(ins, 10),
        deletions: del === "-" ? 0 : parseInt(del, 10),
      });
    }

    commits.push({ sha, authorName, authorEmail, date, message, files });
  }

  return commits;
}

export async function getBlame(
  repoPath: string,
  filePath: string,
  startLine?: number,
  endLine?: number
): Promise<
  { sha: string; authorEmail: string; lineNo: number; content: string }[]
> {
  const args = ["blame", "--line-porcelain"];
  if (startLine && endLine) args.push(`-L${startLine},${endLine}`);
  args.push("--", filePath);

  const { stdout } = await exec("git", args, {
    cwd: repoPath,
    maxBuffer: 50 * 1024 * 1024,
  });

  const results: {
    sha: string;
    authorEmail: string;
    lineNo: number;
    content: string;
  }[] = [];
  let currentSha = "";
  let currentEmail = "";
  let currentLine = 0;

  for (const line of stdout.split("\n")) {
    if (line.match(/^[0-9a-f]{40}/)) {
      const parts = line.split(" ");
      currentSha = parts[0];
      currentLine = parseInt(parts[2], 10);
    } else if (line.startsWith("author-mail ")) {
      currentEmail = line.slice(13).replace(/[<>]/g, "");
    } else if (line.startsWith("\t")) {
      results.push({
        sha: currentSha,
        authorEmail: currentEmail,
        lineNo: currentLine,
        content: line.slice(1),
      });
    }
  }

  return results;
}
