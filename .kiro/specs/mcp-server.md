# Spec: MCP Server

## Goal
Expose GitSeance capabilities as an MCP (Model Context Protocol) server that Kiro and other AI agents can use.

## Requirements

### Tools

1. **list_ghosts** - List all departed contributors with their stats
   - Input: `{ min_commits?: number }`
   - Output: `{ ghosts: { name, email, commit_count, last_active, top_files }[] }`

2. **haunted_files** - List files where all authors have departed (bus factor = 0 for active contributors)
   - Input: `{ min_lines?: number }`
   - Output: `{ files: { path, ghost_authors: string[], last_touched: string, line_count: number }[] }`

3. **ask_ghost** - Ask a specific ghost a question
   - Input: `{ ghost_email: string, question: string, file_path?: string }`
   - Output: `{ answer: string, citations: { sha, message }[], confidence: string }`

4. **why_is_this_here** - Ask why specific lines of code exist
   - Input: `{ file_path: string, start_line: number, end_line: number }`
   - Output: `{ ghost: string, answer: string, citations: { sha, message }[], confidence: string }`

5. **ghost_review** - Have relevant ghosts review a diff
   - Input: `{ diff: string }`
   - Output: `{ reviews: { ghost: string, verdict: string, concerns: string[], citations: { sha, message }[] }[] }`

### Non-Functional
- Transport: stdio (standard for MCP)
- Must validate inputs against JSON Schema
- Errors returned as MCP error responses, never crashes
- Each tool call completes in under 30 seconds

## Tasks
- [ ] Implement MCP server skeleton with stdio transport
- [ ] Implement list_ghosts tool
- [ ] Implement haunted_files tool
- [ ] Implement ask_ghost tool
- [ ] Implement why_is_this_here tool
- [ ] Implement ghost_review tool
- [ ] Add input validation
- [ ] Write integration tests
