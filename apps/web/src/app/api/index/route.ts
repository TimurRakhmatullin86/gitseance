import { NextResponse } from "next/server";
import { join } from "node:path";

export async function POST(req: Request) {
  try {
    const { repoPath, demo } = await req.json();

    if (demo) {
      const { default: data } = await import(`@/data/${demo}.json`);
      return NextResponse.json({
        repoPath: demo,
        ghosts: data.ghosts,
        cursedFiles: data.cursedFiles,
        totalCommits: data.totalCommits,
        totalAuthors: data.totalAuthors,
      });
    }

    if (!repoPath || typeof repoPath !== "string") {
      return NextResponse.json({ error: "repoPath is required" }, { status: 400 });
    }

    const { existsSync, mkdirSync } = await import("node:fs");

    if (!existsSync(join(repoPath, ".git"))) {
      return NextResponse.json({ error: "Not a git repository" }, { status: 400 });
    }

    const { indexRepository, createDb, getDepartedAuthors, getCursedFiles } = await import("@gitseance/core");

    const dbDir = join(repoPath, ".gitseance");
    if (!existsSync(dbDir)) mkdirSync(dbDir, { recursive: true });
    const dbPath = join(dbDir, "index.db");

    const result = await indexRepository(repoPath, dbPath);
    const db = await createDb(dbPath);
    const ghosts = getDepartedAuthors(db);
    const cursedFiles = getCursedFiles(db);

    db.close();

    return NextResponse.json({
      repoPath,
      ghosts: ghosts.map((g) => ({
        name: g.name,
        email: g.email,
        commitCount: g.commitCount,
        firstCommit: g.firstCommit,
        lastCommit: g.lastCommit,
        topFiles: JSON.parse(g.topFiles || "[]"),
      })),
      cursedFiles,
      totalCommits: result.commitsIndexed,
      totalAuthors: result.authorsFound,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
