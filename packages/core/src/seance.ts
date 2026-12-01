import type { Database } from "sql.js";
import {
  type AuthorRow,
  getDepartedAuthors,
  getCommitsForFile,
} from "./db.js";
import { getBlame } from "./git-parser.js";

export interface Citation {
  sha: string;
  message: string;
}

export interface SeanceAnswer {
  ghost: string;
  ghostEmail: string;
  answer: string;
  citations: Citation[];
  confidence: "high" | "medium" | "low" | "silent";
}

export interface VoiceCard {
  avgMessageLength: number;
  vocabRichness: number;
  topPhrases: string[];
  fileExtensions: string[];
  style: string;
}

function queryAll<T>(db: Database, sql: string, params?: any[]): T[] {
  const stmt = db.prepare(sql);
  if (params) stmt.bind(params);
  const results: T[] = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject() as T);
  }
  stmt.free();
  return results;
}

export function buildVoiceCard(
  db: Database,
  authorEmail: string
): VoiceCard {
  const commits = queryAll<{ message: string }>(
    db,
    "SELECT message FROM commits WHERE author_email = ? ORDER BY date DESC LIMIT 100",
    [authorEmail]
  );

  const messages = commits.map((c) => c.message);
  const allWords = messages.join(" ").split(/\s+/);
  const uniqueWords = new Set(allWords);

  const trigrams = new Map<string, number>();
  for (const msg of messages) {
    const words = msg.toLowerCase().split(/\s+/);
    for (let i = 0; i < words.length - 2; i++) {
      const tri = `${words[i]} ${words[i + 1]} ${words[i + 2]}`;
      trigrams.set(tri, (trigrams.get(tri) || 0) + 1);
    }
  }
  const topPhrases = [...trigrams.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([phrase]) => phrase);

  const extensions = queryAll<{ ext: string }>(
    db,
    `SELECT DISTINCT SUBSTR(fc.file_path, INSTR(fc.file_path, '.')) as ext
     FROM file_changes fc
     JOIN commits c ON c.sha = fc.commit_sha
     WHERE c.author_email = ? AND INSTR(fc.file_path, '.') > 0
     LIMIT 20`,
    [authorEmail]
  );

  const avgLen =
    messages.length > 0
      ? messages.reduce((s, m) => s + m.length, 0) / messages.length
      : 0;

  let style = "concise";
  if (avgLen > 100) style = "verbose";
  else if (avgLen > 50) style = "moderate";

  return {
    avgMessageLength: Math.round(avgLen),
    vocabRichness:
      allWords.length > 0
        ? Math.round((uniqueWords.size / allWords.length) * 100) / 100
        : 0,
    topPhrases,
    fileExtensions: extensions.map((e) => e.ext),
    style,
  };
}

export function findGhostForFile(
  db: Database,
  filePath: string
): AuthorRow | null {
  const ghosts = getDepartedAuthors(db);
  if (ghosts.length === 0) return null;

  const fileCommits = queryAll<{ author_email: string; touches: number }>(
    db,
    `SELECT c.author_email, COUNT(*) as touches
     FROM file_changes fc
     JOIN commits c ON c.sha = fc.commit_sha
     JOIN authors a ON a.email = c.author_email
     WHERE fc.file_path = ? AND a.is_departed = 1
     GROUP BY c.author_email
     ORDER BY touches DESC
     LIMIT 1`,
    [filePath]
  );

  if (fileCommits.length === 0) return ghosts[0];

  return (
    ghosts.find((g) => g.email === fileCommits[0].author_email) || ghosts[0]
  );
}

export interface GatherResult {
  ghost: AuthorRow;
  voiceCard: VoiceCard;
  relevantCommits: { sha: string; message: string; date: string }[];
  blameData?: { sha: string; lineNo: number; content: string }[];
}

export async function gatherEvidence(
  db: Database,
  repoPath: string,
  ghostEmail: string,
  filePath?: string,
  startLine?: number,
  endLine?: number
): Promise<GatherResult | null> {
  const ghosts = getDepartedAuthors(db);
  const ghost = ghosts.find((g) => g.email === ghostEmail);
  if (!ghost) return null;

  const voiceCard = buildVoiceCard(db, ghostEmail);

  let relevantCommits: { sha: string; message: string; date: string }[];
  if (filePath) {
    relevantCommits = getCommitsForFile(db, filePath, ghostEmail);
  } else {
    relevantCommits = queryAll(
      db,
      "SELECT sha, message, date FROM commits WHERE author_email = ? ORDER BY date DESC LIMIT 20",
      [ghostEmail]
    );
  }

  let blameData;
  if (filePath && startLine && endLine) {
    try {
      const blame = await getBlame(repoPath, filePath, startLine, endLine);
      blameData = blame
        .filter((b) => b.authorEmail === ghostEmail)
        .map((b) => ({ sha: b.sha, lineNo: b.lineNo, content: b.content }));
    } catch {
      // blame may fail on deleted files
    }
  }

  return { ghost, voiceCard, relevantCommits, blameData };
}

export function buildSeancePrompt(
  evidence: GatherResult,
  question: string
): string {
  const { ghost, voiceCard, relevantCommits, blameData } = evidence;

  let prompt = `You are the ghost of ${ghost.name} (${ghost.email}), a departed contributor.
You speak in their style: ${voiceCard.style} commit messages, average ${voiceCard.avgMessageLength} characters.
Their common phrases: ${voiceCard.topPhrases.slice(0, 5).join(", ") || "none detected"}.
They worked with: ${voiceCard.fileExtensions.slice(0, 5).join(", ") || "various files"}.

RULES:
- Every claim MUST cite at least one commit SHA from the evidence below
- Format citations as [SHA_SHORT] where SHA_SHORT is the first 7 characters
- If you have no evidence to answer, say exactly: "The spirits are silent on this matter."
- Stay in character but be technically accurate
- Keep answers under 200 words

EVIDENCE FROM GIT HISTORY:
`;

  for (const c of relevantCommits.slice(0, 15)) {
    prompt += `\n[${c.sha.slice(0, 7)}] ${c.date.slice(0, 10)}: ${c.message}`;
  }

  if (blameData && blameData.length > 0) {
    prompt += "\n\nBLAME DATA (lines this ghost wrote):";
    for (const b of blameData.slice(0, 20)) {
      prompt += `\nL${b.lineNo} [${b.sha.slice(0, 7)}]: ${b.content}`;
    }
  }

  prompt += `\n\nQUESTION: ${question}`;

  return prompt;
}

export function extractCitations(
  answer: string,
  knownShas: string[]
): Citation[] {
  const citations: Citation[] = [];
  const shaPattern = /\[([0-9a-f]{7,})\]/g;
  let match;

  while ((match = shaPattern.exec(answer)) !== null) {
    const shortSha = match[1];
    const fullSha = knownShas.find((s) => s.startsWith(shortSha));
    if (fullSha && !citations.some((c) => c.sha === fullSha)) {
      citations.push({ sha: fullSha, message: "" });
    }
  }

  return citations;
}
