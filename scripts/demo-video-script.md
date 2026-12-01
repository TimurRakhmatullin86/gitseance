# GitSeance Demo Video Script (< 3 min)

Target: YouTube, Kiroween 2026 submission
Format: Screen recording with voiceover
Tool: OBS + mic, or Loom

---

## SCENE 1: The Problem (0:00 - 0:25)

**[Screen: GitHub blame view of a complex file, red highlights on departed authors]**

VOICEOVER:
"Every codebase has ghost code. Files written by people who left years ago. No documentation, no context, no one to ask. When something breaks in that code, you're stuck reverse-engineering intent from diffs and blame output. GitSeance fixes that."

---

## SCENE 2: Cemetery View (0:25 - 0:55)

**[Screen: Open GitSeance web app → Click "KTeam" demo → Cemetery loads]**

VOICEOVER:
"Point GitSeance at any git repository. It indexes the full history, identifies who left, and shows you the cemetery. Each tombstone is a departed contributor, sized by how much code they own. Below — cursed files. Zero living maintainers. These are your highest-risk files."

**[Hover over tombstones to show ghost animations, scroll to cursed files list]**

---

## SCENE 3: Seance Room (0:55 - 1:50)

**[Screen: Click on a ghost → Seance Room opens]**

VOICEOVER:
"Click a ghost to summon them. Ask anything about the code they wrote."

**[Type: "Why did you structure the auth middleware this way?"]**

"The ghost answers in their commit style — their vocabulary, their sentence length — and every claim cites a real commit SHA. No hallucination. Click any citation to verify."

**[Show answer appearing with typing animation, candle indicator, SHA links]**

"The confidence candle shows how much evidence backs the answer. Bright flame — plenty of commits. Dim — the ghost is guessing. Dark — the spirits are silent."

**[Show spirit profile sidebar with voice card stats]**

---

## SCENE 4: Kiro Integration (1:50 - 2:25)

**[Screen: Show .kiro directory structure in IDE]**

VOICEOVER:
"GitSeance was built with Kiro from the ground up. Four specs drive the architecture: ingestion, seance engine, MCP server, and web UI. The steering file enforces the core rule — no claim without a SHA."

**[Show .kiro/steering.md briefly]**

"Pre-tool hooks act as Ghost Possession Guards. Before an AI agent deletes or rewrites code in a cursed file, the hook triggers GitSeance via MCP to ask the original author's ghost why that code exists."

**[Show .kiro/hooks/pre-tool-use.md]**

"Five MCP tools let any AI agent talk to your ghosts: list them, find haunted files, ask questions, understand blame, review diffs."

**[Show MCP tools list from README]**

---

## SCENE 5: Close (2:25 - 2:45)

**[Screen: Back to Cemetery view, slow zoom out]**

VOICEOVER:
"Your codebase remembers everything. The people who built it shouldn't be forgotten just because they moved on. GitSeance turns archaeological digs through git blame into conversations. Every answer grounded in evidence. Every claim backed by a SHA."

**[Show MIT license badge, GitHub link]**

"GitSeance. Open source. MIT licensed. Try the demo at gitseance.vercel.app."

---

## Production Notes

- Total runtime target: 2:40 - 2:50
- Background music: subtle dark ambient, low volume
- Transitions: fade between scenes, no flashy effects
- Resolution: 1920x1080
- Key moments to nail:
  - Cemetery tombstone hover animation (visual impact)
  - Ghost answer appearing letter by letter (design polish)
  - SHA citation click → real commit (technical credibility)
  - .kiro directory walk-through (judging criteria: Technical = Kiro depth)
