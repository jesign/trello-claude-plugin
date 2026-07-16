---
name: trello-analyze
description: Analyze a Trello card and produce a structured summary — its type (bug/feature/task/discussion), key details, missing information or risks, and suggested next steps. Use when the user wants an assessment or breakdown of a card rather than just its raw contents. Trigger on phrases like "analyze this card", "what do you think of this ticket", "is this card ready to work on", "summarize and flag issues with this card". Do NOT use this for codebase root-cause investigation of a bug — that is a project-specific workflow, not a generic capability of this plugin.
allowed-tools: Bash(node ${CLAUDE_SKILL_DIR}/../../scripts/*)
argument-hint: <card-url-or-id>
---

# Trello Analyze

Fetch a Trello card and reason over it to produce a structured assessment.

## Usage

```
/trello-analyze <card-url-or-id>
```

## Instructions

1. Parse input the same way as `/trello-card`.
2. Run:
   ```bash
   node ${CLAUDE_SKILL_DIR}/../../scripts/trello-cli.js card <raw-arg>
   ```
3. Do not make any further API calls. Reason over the returned Markdown and produce exactly this structure:

   ```
   ## <card title>
   **Type:** Bug / Feature / Task / Discussion / Unclear
   **Summary:** 2-3 sentences on what this card is about.
   **Key Details:** labels, due date, assignees, checklist completion (e.g. "3/5 items checked").
   **Missing Info / Risks:** unclear scope, no assignee, no due date, empty description,
   no recent activity, conflicting comments, etc. Write "None noted" if genuinely complete.
   **Suggested Next Steps:** 2-4 concrete, actionable bullets.
   ```

4. This skill is intentionally project-agnostic — it never reads the codebase. If the card looks like a bug in a project you have codebase access to, mention that a deeper root-cause investigation may be available via that project's own `investigate-card`-style skill (if one exists in `.claude/skills/`), but do not attempt codebase investigation yourself here.
