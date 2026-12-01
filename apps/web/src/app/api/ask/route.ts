import { NextResponse } from "next/server";
import { join } from "node:path";

export async function POST(req: Request) {
  try {
    const { repoPath, ghostEmail, question } = await req.json();

    if (!ghostEmail || !question) {
      return NextResponse.json(
        { error: "ghostEmail and question are required" },
        { status: 400 }
      );
    }

    let evidence: any;
    let knownShas: string[];

    // Check if this is a demo repo (no / in path means demo name)
    if (repoPath && !repoPath.startsWith("/")) {
      evidence = await getDemoEvidence(repoPath, ghostEmail);
    } else if (repoPath) {
      evidence = await getLocalEvidence(repoPath, ghostEmail);
    }

    if (!evidence) {
      return NextResponse.json({
        answer: "No ghost found with that email.",
        citations: [],
        confidence: "silent",
      });
    }

    knownShas = evidence.relevantCommits.map((c: any) => c.sha);
    const prompt = buildPrompt(evidence, question);

    let answer: string;
    const apiKey = process.env.ANTHROPIC_API_KEY;

    if (apiKey) {
      answer = await callClaude(apiKey, prompt);
    } else {
      answer = generateFallbackResponse(evidence, question);
    }

    const citations = extractCitationsFromText(answer, knownShas);

    return NextResponse.json({
      answer,
      citations,
      confidence:
        evidence.relevantCommits.length > 5
          ? "high"
          : evidence.relevantCommits.length > 2
          ? "medium"
          : "low",
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

async function getDemoEvidence(demoName: string, ghostEmail: string) {
  try {
    const { default: data } = await import(`@/data/${demoName}.json`);
    const ghost = data.ghosts.find((g: any) => g.email === ghostEmail);
    if (!ghost) return null;

    return {
      ghost,
      voiceCard: ghost.voiceCard || { style: "concise", avgMessageLength: 30, topPhrases: [], fileExtensions: [] },
      relevantCommits: data.commits[ghostEmail] || [],
      blameData: null,
    };
  } catch {
    return null;
  }
}

async function getLocalEvidence(repoPath: string, ghostEmail: string) {
  const { createDb, gatherEvidence } = await import("@gitseance/core");
  const dbPath = join(repoPath, ".gitseance", "index.db");
  const db = await createDb(dbPath);
  const evidence = await gatherEvidence(db, repoPath, ghostEmail);
  db.close();
  return evidence;
}

function buildPrompt(evidence: any, question: string): string {
  const { ghost, voiceCard, relevantCommits, blameData } = evidence;

  let prompt = `You are the ghost of ${ghost.name} (${ghost.email}), a departed contributor.
You speak in their style: ${voiceCard.style} commit messages, average ${voiceCard.avgMessageLength} characters.
Their common phrases: ${(voiceCard.topPhrases || []).slice(0, 5).join(", ") || "none detected"}.
They worked with: ${(voiceCard.fileExtensions || []).slice(0, 5).join(", ") || "various files"}.

RULES:
- Every claim MUST cite at least one commit SHA from the evidence below
- Format citations as [SHA_SHORT] where SHA_SHORT is the first 7 characters
- If you have no evidence to answer, say exactly: "The spirits are silent on this matter."
- Stay in character but be technically accurate
- Keep answers under 200 words

EVIDENCE FROM GIT HISTORY:
`;

  for (const c of (relevantCommits || []).slice(0, 15)) {
    prompt += `\n[${c.sha.slice(0, 7)}] ${(c.date || "").slice(0, 10)}: ${c.message}`;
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

async function callClaude(apiKey: string, prompt: string): Promise<string> {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 500,
      messages: [{ role: "user", content: prompt }],
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Claude API error: ${res.status} ${err}`);
  }

  const data = await res.json();
  return data.content[0]?.text || "The spirits are silent on this matter.";
}

function generateFallbackResponse(evidence: any, question: string): string {
  const { ghost, voiceCard, relevantCommits, blameData } = evidence;
  const name = ghost.name;

  if (!relevantCommits || relevantCommits.length === 0) {
    return "The spirits are silent on this matter.";
  }

  const topCommits = relevantCommits.slice(0, 5);
  const shaRefs = topCommits.map((c: any) => `[${c.sha.slice(0, 7)}]`).join(", ");

  let response = `*${name} stirs from beyond the commit log*\n\n`;

  if (question.toLowerCase().includes("why") || question.toLowerCase().includes("how")) {
    response += `I remember working on this. Check my commits: ${shaRefs}.\n\n`;
    response += `My most relevant work:\n`;
    for (const c of topCommits) {
      response += `- ${c.sha.slice(0, 7)}: "${c.message}" (${new Date(c.date).toLocaleDateString()})\n`;
    }
  } else if (question.toLowerCase().includes("file") || question.toLowerCase().includes("code")) {
    response += `That territory... I know it well. ${shaRefs} tell the story.\n\n`;
    if (blameData && blameData.length > 0) {
      response += `I wrote ${blameData.length} of those lines myself. `;
    }
    response += `Look at my commits for the full picture.`;
  } else {
    response += `From beyond the merge conflicts, I can tell you this: ${shaRefs}.\n\n`;
    response += `My ${voiceCard?.style || "concise"} style says it all. `;
    response += `I left ${relevantCommits.length} commits touching this area.`;
  }

  return response;
}

function extractCitationsFromText(answer: string, knownShas: string[]) {
  const citations: { sha: string; message: string }[] = [];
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
