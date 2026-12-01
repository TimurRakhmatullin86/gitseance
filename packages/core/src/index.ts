export { parseGitLog, getBlame } from "./git-parser.js";
export {
  createDb,
  saveDb,
  insertCommits,
  buildAuthorProfiles,
  getDepartedAuthors,
  getCursedFiles,
  searchCommits,
  getCommitsForFile,
} from "./db.js";
export type { Database, AuthorRow, CursedFile } from "./db.js";
export {
  buildVoiceCard,
  findGhostForFile,
  gatherEvidence,
  buildSeancePrompt,
  extractCitations,
} from "./seance.js";
export type { Citation, SeanceAnswer, VoiceCard, GatherResult } from "./seance.js";
export { indexRepository } from "./indexer.js";
export type { IndexResult } from "./indexer.js";
