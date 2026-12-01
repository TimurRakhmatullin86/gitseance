export interface Ghost {
  name: string;
  email: string;
  commitCount: number;
  firstCommit: string;
  lastCommit: string;
  topFiles: string[];
}

export interface CursedFile {
  path: string;
  ghostAuthors: string[];
  lastTouched: string;
}

export interface RepoData {
  repoPath: string;
  ghosts: Ghost[];
  cursedFiles: CursedFile[];
  totalCommits: number;
  totalAuthors: number;
}

export interface SeanceMessage {
  role: "user" | "ghost";
  text: string;
  citations?: { sha: string; message: string }[];
  confidence?: "high" | "medium" | "low" | "silent";
}
