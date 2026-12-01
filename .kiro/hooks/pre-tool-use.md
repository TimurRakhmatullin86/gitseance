# Hook: PreToolUse - Ghost Possession Guard

## Trigger
Before any file edit or delete operation on a "cursed" file (a file where all original authors have departed).

## Behavior
1. Check if the target file is in the cursed files list
2. If cursed, invoke `why_is_this_here` via the MCP server for the lines being changed
3. Present the ghost's response to the agent before proceeding
4. If the ghost cites a specific reason (e.g., "added after incident #212"), include that context in the agent's decision

## Purpose
Prevents AI agents from blindly refactoring or deleting code that exists for non-obvious reasons only the original author understood. This is the "possession" mechanic: the ghost takes temporary control to explain their intent before the agent acts.

## Implementation
```
When: PreToolUse
Condition: tool is file_edit or file_delete AND target file is in haunted_files list
Action: Call ask_ghost with question "Why does this code exist and what breaks if it changes?" for the affected lines
```
