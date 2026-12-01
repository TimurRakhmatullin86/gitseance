# Hook: PostToolUse - Quality Gates

## Trigger
After any code generation or file modification.

## Behavior
1. Run `npm test` for affected packages
2. Run `npm run lint` for affected files
3. Report failures back to the agent for correction

## Purpose
Ensures that all code changes pass tests and linting before the agent moves on.
