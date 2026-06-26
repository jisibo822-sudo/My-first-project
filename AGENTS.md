# AGENTS.md

## Code Quality Workflow

When changing code in this project, follow a CodeFactor-style quality pass before finishing:

- Keep changes small, behavior-preserving, and focused on the user request.
- Check for unnecessary complexity, duplicated logic, dead code, vague names, and fragile error handling.
- Prefer clear module boundaries and readable control flow over clever shortcuts.
- Add or update tests when behavior changes, especially for customer-service reply generation, matching logic, and configuration flows.
- Run the relevant local verification command when available, such as tests, lint, typecheck, or build.
- If a CodeFactor report, GitHub PR check, screenshot, or issue list is provided, triage it before editing:
  - group findings by severity and file
  - verify each finding against the actual code
  - fix actionable issues first
  - explain any false positives or deferred items
- Do not blindly apply CodeFactor suggestions when they would change behavior, reduce readability, or touch generated/vendor/build output.

## GitHub And CodeFactor

If the user asks to use CodeFactor for this project:

- Use the GitHub plugin when available to inspect repository or PR context.
- Treat CodeFactor as an external quality signal, not the only source of truth.
- After fixes, tell the user what changed, what checks were run, and whether they should re-run CodeFactor on GitHub.

## Project Behavior Guardrails

This project is an AI customer-service reply system. Preserve these priorities when editing:

- Replies should stay configurable for each merchant.
- Tone imitation should be based on merchant examples and settings, not hard-coded generic replies.
- Do not remove safety checks around user data, credentials, account access, or message sending.
- Avoid changing startup scripts or user-facing setup flow unless the task is specifically about setup.
