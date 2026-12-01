# Spec: Seance Engine

## Goal
Given a question about code, find the relevant departed author, reconstruct their perspective from git history, and answer in their voice with SHA citations.

## Requirements

### Functional
1. Accept a question + optional file path and line range
2. Identify the most relevant ghost (author) based on file ownership and commit history
3. Gather evidence: commits touching the file, blame data, related commit messages
4. Construct a prompt that includes the author's voice card and all gathered evidence
5. Generate an answer in the author's style with mandatory SHA citations
6. Return structured output: `{ answer: string, citations: { sha: string, message: string }[], confidence: "high" | "medium" | "low" | "silent" }`
7. If no evidence exists, return confidence "silent" with message "the spirits are silent on this matter"

### Non-Functional
- Answers must include at least one SHA citation (except "silent" responses)
- Voice card generation is cached per author
- LLM calls go through a provider abstraction (Bedrock primary, direct API fallback)

## Voice Card Generation
Deterministic features (computed from commits):
- Average commit message length
- Vocabulary richness (unique words / total words)
- Common phrases (top 10 trigrams)
- Languages used (from file extensions)
- Active hours pattern
- Emoji usage frequency

LLM-generated features (from a sample of 20 commit messages):
- Communication style summary (terse/verbose, formal/casual)
- Technical depth level
- Personality quirks

## Tasks
- [ ] Implement evidence gathering (commits + blame for target file)
- [ ] Implement voice card generator (deterministic + LLM)
- [ ] Implement prompt construction with voice card and evidence
- [ ] Implement answer generation with citation extraction
- [ ] Implement confidence scoring
- [ ] Add "silent" fallback
- [ ] Write tests for evidence gathering and citation extraction
